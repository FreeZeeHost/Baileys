import makeWASocket from '../Socket'
import type { AuthenticationState, SocketConfig } from '../Types'
import { initAuthCreds } from './auth-utils'
import { useMongoFileAuthState, type MongoAuthOptions } from './use-mongo-file-auth-state'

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

  const requestPairing = () => {
    if (!usePairingCode || !phoneNumber || auth.creds.registered) return
    setTimeout(async () => {
      try {
        const code = await sock.requestPairingCode(phoneNumber.replace(/\D/g, ''))
        sock.ev.emit('pairing-code' as never, code as never)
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
      sock.ev.on('connection.update', ({ connection }) => {
        if (connection === 'close') void result.close()
      })
      await sock.connect()
      requestPairing()
    }).catch(error => {
      if (socketConfig.logger) socketConfig.logger.error({ err: error }, 'MongoDB auth initialization failed')
      else console.error('MongoDB auth initialization failed:', error)
    })
  } else {
    requestPairing()
  }

  return sock
}
