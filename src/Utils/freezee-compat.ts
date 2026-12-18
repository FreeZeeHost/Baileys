import { jidNormalizedUser } from '../WABinary'
import { getInteractiveResponse } from './interactive-messages'
import type { BaileysEventEmitter, BaileysEventMap, FreeZeeHostEventMap, WAMessage } from '../Types'
import type makeWASocket from '../Socket'

type Socket = ReturnType<typeof makeWASocket>
type MessageContent = NonNullable<WAMessage['message']>
type MessageRecord = WAMessage & {
  id?: string
  isMe?: boolean
  chat?: string
  isGroup?: boolean
  sender?: string
  mtype?: string
  msg?: unknown
  text?: string
  prefix?: string
  isCommand?: boolean
  command?: string
  args?: string[]
  query?: string
  reply: (text: string, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
  react: (emoji: string) => ReturnType<Socket['sendMessage']>
  forward: (jid: string, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
  replyImage: (image: string | Buffer, caption?: string, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
  replyVideo: (video: string | Buffer, caption?: string, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
  replyAudio: (audio: string | Buffer, ptt?: boolean, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
  replyDocument: (document: string | Buffer, fileName: string, options?: Record<string, unknown>) => ReturnType<Socket['sendMessage']>
}

const CACHE_LIMIT = 2000

const messageCacheKey = (jid: string, id: string) => `${jidNormalizedUser(jid)}:${id}`

const unwrapMessage = (input: MessageContent): Record<string, any> => {
  let message = input as Record<string, any>
  for (let depth = 0; depth < 6; depth++) {
    const wrapper = [
      'ephemeralMessage',
      'viewOnceMessage',
      'viewOnceMessageV2',
      'viewOnceMessageV2Extension',
      'documentWithCaptionMessage',
      'deviceSentMessage'
    ].find(key => message[key]?.message)
    if (!wrapper) break
    message = message[wrapper].message
  }
  return message
}

/** Restores FreeZeeHost's message convenience helpers without replacing Baileys internals. */
export const installFreeZeeCompatibility = (sock: Socket) => {
  const freeZeeEvents = sock.ev as unknown as BaileysEventEmitter<BaileysEventMap & FreeZeeHostEventMap>
  // Keep active and revoked messages in one bounded cache. A revoke changes
  // the entry state instead of retaining the same full message in two maps.
  const messageCache = new Map<string, { message: WAMessage; deleted: boolean }>()
  const vipList = new Set<string>()
  let ghostMode = false
  let autoRead = false

  const smsg = (source: WAMessage): MessageRecord => {
    const message = source as MessageRecord
    const jid = source.key.remoteJid || ''
    const sender = jidNormalizedUser(
      source.key.fromMe ? (sock.user?.id || jid) : (source.key.participant || jid)
    )
    const content = source.message ? unwrapMessage(source.message) : undefined
    const mtype = content ? Object.keys(content)[0] : undefined
    const interactiveResponse = content ? getInteractiveResponse(content as MessageContent) : undefined
    const text = content
      ? String(
          content.conversation ||
          content.extendedTextMessage?.text ||
          content.imageMessage?.caption ||
          content.videoMessage?.caption ||
          content.documentMessage?.caption ||
          interactiveResponse?.id ||
          (interactiveResponse && 'text' in interactiveResponse ? interactiveResponse.text : '') ||
          ''
        )
      : ''
    const prefix = /^[./!#]/.test(text) ? text.charAt(0) : ''
    const body = prefix ? text.slice(1).trim() : text.trim()
    const args = body ? body.split(/\s+/) : []
    const command = args.shift()?.toLowerCase()

    Object.assign(message, {
      id: source.key.id,
      isMe: Boolean(source.key.fromMe),
      chat: jid,
      isGroup: jid.endsWith('@g.us'),
      sender,
      mtype,
      msg: mtype ? content?.[mtype] : undefined,
      text,
      prefix,
      isCommand: Boolean(prefix),
      command,
      args,
      query: args.join(' '),
      reply: (value: string, options = {}) =>
        sock.sendMessage(jid, { text: value }, { quoted: source, ...options }),
      react: (emoji: string) =>
        sock.sendMessage(jid, { react: { text: emoji, key: source.key } }),
      forward: (target: string, options = {}) =>
        sock.sendMessage(target, { forward: source }, options),
      replyImage: (image: string | Buffer, caption = '', options = {}) =>
        sock.sendMessage(jid, { image: typeof image === 'string' ? { url: image } : image, caption }, { quoted: source, ...options }),
      replyVideo: (video: string | Buffer, caption = '', options = {}) =>
        sock.sendMessage(jid, { video: typeof video === 'string' ? { url: video } : video, caption }, { quoted: source, ...options }),
      replyAudio: (audio: string | Buffer, ptt = false, options = {}) =>
        sock.sendMessage(jid, { audio: typeof audio === 'string' ? { url: audio } : audio, ptt }, { quoted: source, ...options }),
      replyDocument: (document: string | Buffer, fileName: string, options = {}) =>
        sock.sendMessage(jid, { document: typeof document === 'string' ? { url: document } : document, fileName, mimetype: 'application/octet-stream' }, { quoted: source, ...options })
    })
    return message
  }

  /**
   * Runs an async task while showing the recipient that the account is typing.
   * Presence refresh failures never interrupt the task.
   */
  const autoTyping = async <T>(jid: string, task: () => Promise<T> | T, intervalMs = 10_000): Promise<T> => {
    const refreshInterval = Number.isFinite(intervalMs) ? Math.max(1_000, Math.floor(intervalMs)) : 10_000
    const sendPresence = (state: 'composing' | 'paused') =>
      sock.sendPresenceUpdate(state, jid).catch(() => undefined)

    await sendPresence('composing')
    let refreshInFlight: Promise<void | undefined> | undefined
    const timer = setInterval(() => {
      if (!refreshInFlight) {
        refreshInFlight = sendPresence('composing').finally(() => {
          refreshInFlight = undefined
        })
      }
    }, refreshInterval)

    try {
      return await task()
    } finally {
      clearInterval(timer)
      if (refreshInFlight) await refreshInFlight
      await sendPresence('paused')
    }
  }

  const originalReadMessages = sock.readMessages.bind(sock)
  sock.readMessages = async keys => {
    if (!ghostMode) return originalReadMessages(keys)
    const allowed = keys.filter(key => vipList.has(jidNormalizedUser(key.remoteJid || '')))
    if (allowed.length) return originalReadMessages(allowed)
  }

  sock.ev.on('messages.upsert', ({ messages, type }) => {
    for (const message of messages) {
      if (message.message && message.key.remoteJid && message.key.id) {
        const key = messageCacheKey(message.key.remoteJid, message.key.id)
        // Refresh insertion order when the same message key is seen again.
        messageCache.delete(key)
        messageCache.set(key, { message, deleted: false })
        if (messageCache.size > CACHE_LIMIT) {
          const oldest = messageCache.keys().next().value
          if (oldest) messageCache.delete(oldest)
        }
      }
      if (type === 'notify' && autoRead) void sock.readMessages([message.key]).catch(() => {})
    }
  })

  sock.ev.on('messages.update', updates => {
    for (const item of updates) {
      const update = item.update as Record<string, any>
      const protocolType = update.protocolMessage?.type ?? update.message?.protocolMessage?.type
      if (update.messageStubType !== 1 && protocolType !== 0) continue
      const jid = item.key.remoteJid
      const id = item.key.id
      if (!jid || !id) continue
      const key = messageCacheKey(jid, id)
      const cached = messageCache.get(key)
      if (!cached || cached.deleted) continue
      cached.deleted = true
      freeZeeEvents.emit('message.delete', { jid, id, message: cached.message })
    }
  })

  const compatibleSocket = Object.assign(sock, {
    smsg,
    autoTyping,
    setVIP: (jid: string, enabled = true) => {
      const normalized = jidNormalizedUser(jid)
      if (enabled) vipList.add(normalized)
      else vipList.delete(normalized)
      return enabled
    },
    getDeletedMessage: (jid: string, id: string) => {
      const cached = messageCache.get(messageCacheKey(jid, id))
      return cached?.deleted ? cached.message : undefined
    }
  })

  Object.defineProperties(compatibleSocket, {
    ghostMode: {
      configurable: true,
      get: () => ghostMode,
      set: (value: boolean) => { ghostMode = Boolean(value) }
    },
    autoRead: {
      configurable: true,
      get: () => autoRead,
      set: (value: boolean) => { autoRead = Boolean(value) }
    }
  })

  return compatibleSocket
}
