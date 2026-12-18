import makeWASocket from '../Socket'
import type { AuthenticationState, SocketConfig } from '../Types'
import { initAuthCreds } from './auth-utils'
import { installFreeZeeCompatibility } from './freezee-compat'

export type FreeZeeSocketConfig = Partial<SocketConfig> & {
  auth?: AuthenticationState
  phoneNumber?: string
  usePairingCode?: boolean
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

  const { phoneNumber, usePairingCode = Boolean(phoneNumber), ...socketConfig } = config
  const sock = makeWASocket({ ...socketConfig, auth })
  const compatibleSocket = installFreeZeeCompatibility(sock)

  if (usePairingCode && phoneNumber && !auth.creds.registered) {
    const requestPairing = async () => {
      try {
        const code = await sock.requestPairingCode(phoneNumber.replace(/\\D/g, ''))
        sock.ev.emit('pairing-code', code)
        socketConfig.logger?.info({ pairingCode: code }, 'FreeZeeHost pairing code generated')
      } catch (error) {
        socketConfig.logger?.warn({ err: error }, 'FreeZeeHost pairing code request failed')
      }
    }
    setTimeout(() => { void requestPairing() }, 5000)
  }

  return compatibleSocket
}
