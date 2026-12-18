import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'http'
import { timingSafeEqual } from 'crypto'
import type { ILogger } from './logger'

export type ApiBridgeSocket = {
  sendMessage(jid: string, content: { text: string }, options?: unknown): Promise<unknown>
  getActivityMetrics?: () => unknown
}

export type ApiBridgeOptions = {
  host?: string
  port?: number
  token?: string
  maxBodyBytes?: number
}

const sendJson = (res: ServerResponse, status: number, body: unknown) => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

const authorized = (req: IncomingMessage, token?: string) => {
  if (!token) return true
  const header = req.headers.authorization || ''
  const supplied = Buffer.from(header.startsWith('Bearer ') ? header.slice(7) : '')
  const expected = Buffer.from(token)
  return supplied.length === expected.length && timingSafeEqual(supplied, expected)
}

export class ApiBridge {
  private server?: Server
  private readonly host: string
  private readonly port: number
  private readonly maxBodyBytes: number

  constructor(private readonly sock: ApiBridgeSocket, private readonly logger?: ILogger, private readonly options: ApiBridgeOptions = {}) {
    this.host = options.host || '127.0.0.1'
    this.port = options.port ?? 3000
    this.maxBodyBytes = options.maxBodyBytes ?? 1024 * 1024
    if (!['127.0.0.1', '::1', 'localhost'].includes(this.host) && !options.token) {
      throw new Error('ApiBridge requires a bearer token when binding to a non-localhost interface')
    }
  }

  start() {
    if (this.server) return this.server
    this.server = createServer(async (req, res) => {
      if (!authorized(req, this.options.token)) return sendJson(res, 401, { success: false, error: 'Unauthorized' })

      const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)
      if (req.method === 'GET' && url.pathname === '/stats') {
        return sendJson(res, 200, { success: true, metrics: this.sock.getActivityMetrics?.() || {} })
      }
      if (req.method === 'POST' && url.pathname === '/send') {
        try {
          const chunks: Buffer[] = []
          let bytes = 0
          for await (const chunk of req) {
            const part = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
            bytes += part.length
            if (bytes > this.maxBodyBytes) return sendJson(res, 413, { success: false, error: 'Payload too large' })
            chunks.push(part)
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8')) as { jid?: string; text?: string; options?: unknown }
          if (!body.jid || typeof body.jid !== 'string' || typeof body.text !== 'string') {
            return sendJson(res, 400, { success: false, error: 'jid and text are required' })
          }
          const result = await this.sock.sendMessage(body.jid, { text: body.text }, body.options)
          const messageId = (result as { key?: { id?: string } })?.key?.id
          return sendJson(res, 200, { success: true, messageId })
        } catch (error) {
          return sendJson(res, 400, { success: false, error: error instanceof Error ? error.message : String(error) })
        }
      }
      return sendJson(res, 404, { success: false, error: 'Not Found' })
    })
    this.server.listen(this.port, this.host, () => this.logger?.info({ host: this.host, port: this.port }, 'FreeZeeHost API Bridge started'))
    return this.server
  }

  stop() {
    return new Promise<void>((resolve, reject) => {
      if (!this.server) return resolve()
      this.server.close(error => error ? reject(error) : resolve())
      this.server = undefined
    })
  }
}

export const forwardToWebhook = async (url: string | undefined, data: unknown, logger?: ILogger) => {
  if (!url) return
  const target = new URL(url)
  if (!['http:', 'https:'].includes(target.protocol)) throw new Error('Webhook URL must use HTTP or HTTPS')
  try {
    const response = await fetch(target, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10_000)
    })
    if (!response.ok) logger?.warn({ status: response.status, url: target.origin }, 'Webhook returned a non-success status')
  } catch (error) {
    logger?.error({ err: error, url: target.origin }, 'Webhook forwarding failed')
    throw error
  }
}
