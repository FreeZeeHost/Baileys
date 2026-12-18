import type { ILogger } from './logger'

export type TaskQueueOptions = {
  maxRetries?: number
  retryDelayMs?: number
  taskDelayMs?: number
}

type QueueTask<T> = {
  task: () => Promise<T>
  resolve: (value: T) => void
  reject: (error: unknown) => void
}

export class TaskQueue {
  private readonly queues = new Map<string, { items: QueueTask<unknown>[]; processing: boolean }>()
  private readonly maxRetries: number
  private readonly retryDelayMs: number
  private readonly taskDelayMs: number

  constructor(private readonly logger?: ILogger, options: TaskQueueOptions = {}) {
    this.maxRetries = Math.max(1, options.maxRetries ?? 3)
    this.retryDelayMs = Math.max(0, options.retryDelayMs ?? 1500)
    this.taskDelayMs = Math.max(0, options.taskDelayMs ?? 300)
  }

  push<T>(key: string, task: () => Promise<T>): Promise<T>
  push<T>(task: () => Promise<T>): Promise<T>
  push<T>(keyOrTask: string | (() => Promise<T>), maybeTask?: () => Promise<T>): Promise<T> {
    const key = typeof keyOrTask === 'string' ? keyOrTask : 'default'
    const task = typeof keyOrTask === 'function' ? keyOrTask : maybeTask
    if (!task) return Promise.reject(new TypeError('TaskQueue requires a task function'))

    let state = this.queues.get(key)
    if (!state) {
      state = { items: [], processing: false }
      this.queues.set(key, state)
    }

    return new Promise<T>((resolve, reject) => {
      state!.items.push({ task, resolve: resolve as (value: unknown) => void, reject })
      void this.process(key)
    })
  }

  private async process(key: string) {
    const state = this.queues.get(key)
    if (!state || state.processing) return
    state.processing = true

    try {
      while (state.items.length) {
        const item = state.items.shift()!
        let attempt = 0
        for (;;) {
          try {
            item.resolve(await item.task())
            break
          } catch (error) {
            attempt++
            if (attempt >= this.maxRetries) {
              this.logger?.error({ err: error, key, attempt }, 'TaskQueue task failed')
              item.reject(error)
              break
            }
            const wait = this.retryDelayMs * attempt
            this.logger?.warn({ err: error, key, attempt, wait }, 'TaskQueue retrying task')
            await new Promise(resolve => setTimeout(resolve, wait))
          }
        }
        if (this.taskDelayMs) await new Promise(resolve => setTimeout(resolve, this.taskDelayMs))
      }
    } finally {
      state.processing = false
      if (state.items.length === 0) this.queues.delete(key)
      else void this.process(key)
    }
  }
}
