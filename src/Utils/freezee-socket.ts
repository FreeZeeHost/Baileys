import makeWASocket from '../Socket'
import type { AuthenticationState, BaileysEventEmitter, BaileysEventMap, FreeZeeHostEventMap, SocketConfig } from '../Types'
import { initAuthCreds } from './auth-utils'
import { installFreeZeeCompatibility } from './freezee-compat'
import { installConnectionMonitor } from './connection-monitor'
import { createSendQueue, type SendQueue, type SendQueueOptions } from './send-queue'

export type FreeZeeSocketConfig = Partial<SocketConfig> & {
  auth?: AuthenticationState
  phoneNumber?: string
  usePairingCode?: boolean
  /** Automatically show composing presence for incoming messages until the bot replies. */
  autoTyping?: boolean
  /** Automatically send read receipts for incoming notify messages. */
  autoRead?: boolean
  /** Automatically mark incoming WhatsApp status updates as viewed. */
  autoReadStatus?: boolean
  /** Automatically react to incoming WhatsApp status updates. */
  autoReactStatus?: boolean
  /** Emoji used by automatic status reactions (defaults to ❤️). */
  autoReactStatusEmoji?: string
  /**
   * Serialise outgoing messages through a rate-limited queue with retry.
   * `true` uses the defaults; an object customises them; omitted keeps the
   * socket's own send path untouched.
   */
  sendQueue?: boolean | SendQueueOptions
}

type CompatibleSocket = ReturnType<typeof installFreeZeeCompatibility>

/** Socket type including the typed FreeZeeHost compatibility events and helpers. */
export type FreeZeeSocket = Omit<CompatibleSocket, 'ev'> & {
  ev: BaileysEventEmitter<BaileysEventMap & FreeZeeHostEventMap>
  ghostMode: boolean
  autoRead: boolean
  autoReadStatus: boolean
  autoReactStatus: boolean
  autoReactStatusEmoji: string
  /** Run an async task while automatically sending composing/paused presence updates. */
  autoTyping<T>(jid: string, task: () => Promise<T> | T, intervalMs?: number): Promise<T>
  /** Run an async task while automatically sending recording/paused presence updates. */
  autoRecording<T>(jid: string, task: () => Promise<T> | T, intervalMs?: number): Promise<T>
  /** Outgoing-message queue with rate limiting and retry, when `sendQueue` was enabled. */
  sendQueue?: SendQueue
  /** Live connection health plus an explanation of the last disconnect. */
  connectionMonitor: ReturnType<typeof installConnectionMonitor>
}

/**
 * Small convenience wrapper around the official Baileys v7 socket.
 * Session persistence remains caller-controlled through AuthenticationState.
 */
export const makeFreeZeeSocket = (config: FreeZeeSocketConfig = {}) => {
  const auth: AuthenticationState = config.auth || {
    creds: initAuthCreds(),
    keys: {
      get: async () => ({}),
      set: async () => {},
      clear: async () => {}
    }
  }

  const { phoneNumber, usePairingCode = Boolean(phoneNumber), autoTyping = false, autoRead = false, autoReadStatus = false, autoReactStatus = false, autoReactStatusEmoji = '❤️', sendQueue, ...socketConfig } = config
  const sock = makeWASocket({ ...socketConfig, auth })
  const compatibleSocket = installFreeZeeCompatibility(sock, { autoTyping, autoRead, autoReadStatus, autoReactStatus, autoReactStatusEmoji })
  const freeZeeEvents = sock.ev as unknown as BaileysEventEmitter<BaileysEventMap & FreeZeeHostEventMap>

  // Connection health only observes existing events; it does not reconnect on its own.
  const connectionMonitor = installConnectionMonitor(sock.ev)

  if (sendQueue) {
    // Wrap the already-patched sendMessage so automation hooks keep working,
    // and route every outgoing message through one queue instead of adding
    // a second, competing send path.
    const queue = createSendQueue(typeof sendQueue === 'object' ? sendQueue : {})
    const originalSendMessage = sock.sendMessage.bind(sock)
    sock.sendMessage = ((jid: string, content: unknown, options?: unknown) =>
      queue.enqueue(() => originalSendMessage(jid, content as never, options as never), { label: jid })) as typeof sock.sendMessage
    Object.assign(compatibleSocket, { sendQueue: queue })
  }

  Object.assign(compatibleSocket, { connectionMonitor })

  if (usePairingCode && phoneNumber && !auth.creds.registered) {
    const requestPairing = async () => {
      try {
        // Wait for the WebSocket instead of relying on a fixed delay. Slow networks
        // can take longer than five seconds, while fast connections need no delay.
        await sock.waitForSocketOpen()
        const code = await sock.requestPairingCode(phoneNumber.replace(/\D/g, ''))
        freeZeeEvents.emit('pairing-code', code)
        socketConfig.logger?.info('FreeZeeHost pairing code generated; deliver it through the pairing-code event')
      } catch (error) {
        socketConfig.logger?.warn({ err: error }, 'FreeZeeHost pairing code request failed')
      }
    }
    void requestPairing()
  }

  return compatibleSocket as unknown as FreeZeeSocket
}
