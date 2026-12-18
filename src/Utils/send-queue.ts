/**
 * Serialised send queue with rate limiting and retry.
 *
 * Every task runs after the previous one settles, so a burst of `sendMessage`
 * calls is delivered one at a time instead of flooding the socket. A sliding
 * window caps how many tasks may start within `windowMs`, and failed tasks are
 * retried with backoff before the error is rethrown to the caller.
 *
 * The queue is dependency-free and holds no timers once it is idle, so it can
 * be used by the socket as well as standalone.
 */

export type SendQueueOptions = {
	/** Maximum number of tasks that may start inside one window. Defaults to 10. */
	maxPerWindow?: number
	/** Length of the rate-limit window in milliseconds. Defaults to 1000. */
	windowMs?: number
	/** How many times a failed task is retried. Defaults to 2. */
	maxRetries?: number
	/** Base delay for the retry backoff in milliseconds. Defaults to 500. */
	retryDelayMs?: number
	/** Called after every failed attempt; the returned value is clamped to the retry delay. */
	onRetry?: (error: unknown, attempt: number, task: SendQueueTask) => number | void
}

export type SendQueueTask = { label?: string }

export type SendQueueStats = {
	/** Tasks waiting or running right now. */
	pending: number
	/** Tasks that finished successfully. */
	completed: number
	/** Tasks that failed after all retries. */
	failed: number
	/** Total attempts, including retries. */
	attempts: number
	/** Tasks dropped because `clear()` was called. */
	dropped: number
}

type QueueEntry<T> = {
	run: () => Promise<T> | T
	resolve: (value: T) => void
	reject: (error: unknown) => void
	task: SendQueueTask
	attempt: number
}

const sleep = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms))

export const createSendQueue = (options: SendQueueOptions = {}) => {
	const maxPerWindow = Math.max(1, Math.floor(options.maxPerWindow ?? 10))
	const windowMs = Math.max(0, Math.floor(options.windowMs ?? 1000))
	const maxRetries = Math.max(0, Math.floor(options.maxRetries ?? 2))
	const retryDelayMs = Math.max(0, Math.floor(options.retryDelayMs ?? 500))

	const queue: QueueEntry<unknown>[] = []
	const windowStarts: number[] = []
	let draining: Promise<void> | undefined
	let stats: SendQueueStats = { pending: 0, completed: 0, failed: 0, attempts: 0, dropped: 0 }
	let closed = false

	const waitForWindow = async () => {
		while (windowStarts.length >= maxPerWindow) {
			const oldest = windowStarts[0]!
			const elapsed = Date.now() - oldest
			if (elapsed >= windowMs) windowStarts.shift()
			else await sleep(windowMs - elapsed)
		}
		windowStarts.push(Date.now())
	}

	const runEntry = async (entry: QueueEntry<unknown>): Promise<void> => {
		try {
			await waitForWindow()
			entry.attempt++
			stats.attempts++
			const result = await entry.run()
			stats.completed++
			entry.resolve(result)
		} catch (error) {
			if (entry.attempt <= maxRetries && !closed) {
				const custom = options.onRetry?.(error, entry.attempt, entry.task)
				const backoff = Math.min(retryDelayMs * 2 ** (entry.attempt - 1), 30_000)
				await sleep(typeof custom === 'number' ? Math.max(0, Math.floor(custom)) : backoff)
				if (!closed) return runEntry(entry)
			}
			stats.failed++
			entry.reject(error)
		}
	}

	const drain = async () => {
		while (queue.length) {
			stats.pending = queue.length
			const entry = queue.shift()!
			await runEntry(entry)
		}
		stats.pending = 0
		draining = undefined
	}

	/** Adds a task to the queue and resolves with its result. */
	const enqueue = <T>(run: () => Promise<T> | T, task: SendQueueTask = {}): Promise<T> => {
		if (closed) return Promise.reject(new Error('send queue is closed'))
		return new Promise<T>((resolve, reject) => {
			queue.push({ run, resolve: resolve as (value: unknown) => void, reject, task, attempt: 0 })
			stats.pending = queue.length
			if (!draining) draining = drain()
		})
	}

	/** Resolves once every queued task has settled. */
	const flush = async () => {
		while (draining) await draining
	}

	/** Drops queued tasks (running ones finish) and rejects their promises. */
	const clear = () => {
		while (queue.length) {
			const entry = queue.shift()!
			stats.dropped++
			entry.reject(new Error('send queue cleared'))
		}
		stats.pending = 0
	}

	/** Stops accepting tasks; the current queue keeps draining. */
	const close = () => {
		closed = true
		clear()
	}

	return {
		enqueue,
		flush,
		clear,
		close,
		get size() {
			return queue.length
		},
		getStats: (): SendQueueStats => ({ ...stats })
	}
}

export type SendQueue = ReturnType<typeof createSendQueue>
