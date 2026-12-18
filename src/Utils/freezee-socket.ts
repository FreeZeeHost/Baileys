import makeWASocket from '../Socket'
import type { AuthenticationState, SocketConfig } from '../Types'
import { initAuthCreds } from './auth-utils'
import { useMongoFileAuthState, type MongoAuthOptions } from './use-mongo-file-auth-state'
import { ActivityLogger } from './activity-logger'
import { TaskQueue } from './task-queue'
import { installFreeZeeCompatibility } from './freezee-compat'

export type FreeZeeSocketConfig = Partial<SocketConfig> & {
  auth?: AuthenticationState
  phoneNumber?: string
  usePairingCode?: boolean
  mongoAuth?: MongoAuthOptions
}

export const makeFreeZeeSocket = (config: FreeZeeSocketConfig = {}) => {
  let delegate: AuthenticationState['keys'] | undefined
  const auth: AuthenticationState = config.auth || {
    creds: initAuthCreds(),
    keys: {
      get: async (type, ids) => delegate ? delegate.get(type, ids) : {},
      set: async data => { await delegate?.set(data) },
      clear: async () => { await delegate?.clear?.() }
    }
  }

  const { phoneNumber, usePairingCode = Boolean(phoneNumber), mongoAuth, ...socketConfig } = config
  const useMongo = !config.auth && Boolean(mongoAuth?.mongoUrl || process.env.MONGO_URL)
  const sock = makeWASocket({
    ...socketConfig,
    auth,
    autoConnect: useMongo ? false : socketConfig.autoConnect
  })

  const activityLogger = new ActivityLogger()
  const taskQueue = new TaskQueue(socketConfig.logger)
  sock.ev.on('messages.upsert', ({ messages }) => {
    for (const message of messages) {
      void activityLogger.log(message.key.fromMe ? 'sent' : 'recv', {
        id: message.key.id,
        jid: message.key.remoteJid,
        messageTimestamp: message.messageTimestamp
      })
    }
  })
  sock.ev.on('connection.update', update => {
    if (update.lastDisconnect?.error) {
      void activityLogger.log('error', { message: update.lastDisconnect.error.message })
    }
  })
  const sendQueuedMessage = (...args: Parameters<typeof sock.sendMessage>) =>
    taskQueue.push(args[0], () => sock.sendMessage(...args))

  const requestPairing = () => {
    if (!usePairingCode || !phoneNumber || auth.creds.registered) return
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(phoneNumber.replace(/\D/g, ''))
        sock.ev.emit('pairing-code', code)
        if (socketConfig.logger) socketConfig.logger.info({ pairingCode: code }, 'FreeZeeHost pairing code generated')
        else console.info('FreeZeeHost pairing code generated:', code)
      } catch (error) {
        if (socketConfig.logger) socketConfig.logger.warn({ err: error }, 'FreeZeeHost pairing code request failed')
        else console.warn('FreeZeeHost pairing code request failed:', error)
      }
    }, 5000)
  }

  if (useMongo) {
    void useMongoFileAuthState(undefined, mongoAuth).then(async result => {
      Object.assign(auth.creds, result.state.creds)
      delegate = result.state.keys
      sock.ev.on('creds.update', result.saveCreds)
      sock.registerSocketEndHandler(() => result.close())
      await sock.connect()
      requestPairing()
    }).catch(error => {
      if (socketConfig.logger) socketConfig.logger.error({ err: error }, 'MongoDB auth initialization failed')
      else console.error('MongoDB auth initialization failed:', error)
    })
  } else {
    requestPairing()
  }

  const compatibleSocket = installFreeZeeCompatibility(sock)

  return Object.assign(compatibleSocket, {
    activityLogger,
    taskQueue,
    getActivityMetrics: () => activityLogger.getMetrics(),
    sendQueuedMessage
  })
}
