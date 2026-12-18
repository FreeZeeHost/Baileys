import { isJidStatusBroadcast, jidNormalizedUser } from '../WABinary'
import { getContentType, getMessageText, normalizeMessageContent } from './messages'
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
  let message = normalizeMessageContent(input) as Record<string, any> | undefined
  for (let depth = 0; depth < 6 && message?.deviceSentMessage?.message; depth++) {
    message = normalizeMessageContent(message.deviceSentMessage.message) as Record<string, any> | undefined
  }
  return message || {}
}

/** Restores FreeZeeHost's message convenience helpers without replacing Baileys internals. */
export const installFreeZeeCompatibility = (
  sock: Socket,
  options: { autoTyping?: boolean; autoRead?: boolean; autoReadStatus?: boolean; autoReactStatus?: boolean; autoReactStatusEmoji?: string } = {}
) => {
  const freeZeeEvents = sock.ev as unknown as BaileysEventEmitter<BaileysEventMap & FreeZeeHostEventMap>
  // Keep active and revoked messages in one bounded cache. A revoke changes
  // the entry state instead of retaining the same full message in two maps.
  const messageCache = new Map<string, { message: WAMessage; deleted: boolean }>()
  const vipList = new Set<string>()
  let ghostMode = false
  let autoRead = Boolean(options.autoRead)
  let autoReadStatus = Boolean(options.autoReadStatus)
  let autoReactStatus = Boolean(options.autoReactStatus)
  let autoReactStatusEmoji = typeof options.autoReactStatusEmoji === 'string' && options.autoReactStatusEmoji.trim()
    ? options.autoReactStatusEmoji.trim()
    : '❤️'
  const typingTimers = new Map<string, { refresh: ReturnType<typeof setInterval>; timeout: ReturnType<typeof setTimeout> }>()

  const stopAutoTyping = (jid: string) => {
    const timers = typingTimers.get(jid)
    if (!timers) return
    clearInterval(timers.refresh)
    clearTimeout(timers.timeout)
    typingTimers.delete(jid)
    void sock.sendPresenceUpdate('paused', jid).catch(() => undefined)
  }

  const startAutoTyping = (jid: string) => {
    if (!options.autoTyping || typingTimers.has(jid)) return
    void sock.sendPresenceUpdate('composing', jid).catch(() => undefined)
    const refresh = setInterval(() => {
      void sock.sendPresenceUpdate('composing', jid).catch(() => undefined)
    }, 8_000)
    const timeout = setTimeout(() => stopAutoTyping(jid), 60_000)
    // Presence timers must not keep a process alive during shutdown.
    refresh.unref?.()
    timeout.unref?.()
    typingTimers.set(jid, { refresh, timeout })
  }

  const smsg = (source: WAMessage): MessageRecord => {
    const message = source as MessageRecord
    const jid = source.key.remoteJid || ''
    const sender = jidNormalizedUser(
      source.key.fromMe ? (sock.user?.id || jid) : (source.key.participant || jid)
    )
    const content = source.message ? unwrapMessage(source.message) : undefined
    const mtype = content ? Object.keys(content)[0] : undefined
    const text = content ? getMessageText(content as MessageContent) || '' : ''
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
   * Runs an async task while periodically refreshing composing/recording presence.
   * Presence refresh failures never interrupt the task.
   */
  const withPresence = async <T>(
    jid: string,
    state: 'composing' | 'recording',
    task: () => Promise<T> | T,
    intervalMs = 10_000
  ): Promise<T> => {
    const refreshInterval = Number.isFinite(intervalMs) ? Math.max(1_000, Math.floor(intervalMs)) : 10_000
    const sendPresence = (presence: 'composing' | 'recording' | 'paused') =>
      sock.sendPresenceUpdate(presence, jid).catch(() => undefined)

    await sendPresence(state)
    let refreshInFlight: Promise<void | undefined> | undefined
    const timer = setInterval(() => {
      if (!refreshInFlight) {
        refreshInFlight = sendPresence(state).finally(() => {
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

  const autoTyping = <T>(jid: string, task: () => Promise<T> | T, intervalMs = 10_000) =>
    withPresence(jid, 'composing', task, intervalMs)

  const autoRecording = <T>(jid: string, task: () => Promise<T> | T, intervalMs = 10_000) =>
    withPresence(jid, 'recording', task, intervalMs)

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
      const remoteJid = message.key.remoteJid
      if (type !== 'notify' || message.key.fromMe || !remoteJid) continue

      if (isJidStatusBroadcast(remoteJid)) {
        // Status updates are broadcast messages, not ordinary chats: never send
        // typing presence for them and keep their read/reaction switches separate.
        if (autoReadStatus) void sock.readMessages([message.key]).catch(() => {})
        if (autoReactStatus && message.key.participant) {
          void sock.sendMessage(remoteJid, {
            react: { text: autoReactStatusEmoji, key: message.key }
          }, {
            statusJidList: [message.key.participant]
          }).catch(() => undefined)
        }
        continue
      }

      startAutoTyping(remoteJid)
      if (autoRead) void sock.readMessages([message.key]).catch(() => {})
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

  if (options.autoTyping) {
    const originalSendMessage = sock.sendMessage.bind(sock)
    sock.sendMessage = (async (jid: string, content: any, sendOptions?: any) => {
      const result = await originalSendMessage(jid, content, sendOptions)
      stopAutoTyping(jid)
      return result
    }) as typeof sock.sendMessage
  }

  const compatibleSocket = Object.assign(sock, {
    smsg,
    autoTyping,
    autoRecording,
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
    },
    autoReadStatus: {
      configurable: true,
      get: () => autoReadStatus,
      set: (value: boolean) => { autoReadStatus = Boolean(value) }
    },
    autoReactStatus: {
      configurable: true,
      get: () => autoReactStatus,
      set: (value: boolean) => { autoReactStatus = Boolean(value) }
    },
    autoReactStatusEmoji: {
      configurable: true,
      get: () => autoReactStatusEmoji,
      set: (value: string) => {
        if (typeof value === 'string' && value.trim()) autoReactStatusEmoji = value.trim()
      }
    }
  })

  return compatibleSocket
}
