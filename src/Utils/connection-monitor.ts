/**
 * Connection health monitor for FreeZeeHost sockets.
 *
 * Tracks connection state transitions, disconnect reasons and how long the
 * socket has stayed open, and turns them into a compact status object plus a
 * human-readable explanation of the last disconnect. It only listens to
 * existing Baileys events; it never adds its own reconnect logic.
 */
import type { BaileysEventEmitter, BaileysEventMap, ConnectionState, DisconnectInitiator } from '../Types'
import { DisconnectReason } from '../Types'
import { getReconnectDiagnostics, type ReconnectDiagnostics } from './reconnect'

export type ConnectionHealth = {
	status: 'closed' | 'connecting' | 'open'
	connectedAt?: number
	uptimeMs?: number
	lastDisconnectAt?: number
	lastStatusCode?: number
	lastStatusName?: string
	lastReason?: string
	lastInitiatedBy?: DisconnectInitiator
	reconnects: number
	qrCodes: number
}

export type ConnectionMonitorOptions = {
	/** How many disconnects to keep for inspection. Defaults to 10. */
	historyLimit?: number
	/** Called after every connection transition with the fresh health snapshot. */
	onChange?: (health: ConnectionHealth) => void
}

const describeDisconnect = (statusCode: number | undefined): string => {
	switch (statusCode) {
		case DisconnectReason.loggedOut:
			return 'Logged out: the session is gone, pairing is required again.'
		case DisconnectReason.forbidden:
			return 'Forbidden: WhatsApp refused this session (banned or compromised account).'
		case DisconnectReason.connectionReplaced:
			return 'Connection replaced: another client opened the same session.'
		case DisconnectReason.multideviceMismatch:
			return 'Multi-device mismatch: the companion registration is invalid.'
		case DisconnectReason.restartRequired:
			return 'Restart required: reconnect immediately (normal after pairing).'
		case DisconnectReason.connectionClosed:
			return 'Connection closed by the server or network.'
		case DisconnectReason.connectionLost:
			return 'Connection lost: network dropped the socket.'
		case DisconnectReason.timedOut:
			return 'Timed out: the server stopped answering.'
		case DisconnectReason.badSession:
			return 'Bad session: stored credentials are corrupt.'
		case undefined:
			return 'Disconnected without a status code.'
		default:
			return `Disconnected with status code ${statusCode}.`
	}
}

export const installConnectionMonitor = (
	ev: BaileysEventEmitter<BaileysEventMap>,
	options: ConnectionMonitorOptions = {}
) => {
	const historyLimit = Math.max(1, Math.floor(options.historyLimit ?? 10))
	const health: ConnectionHealth = { status: 'closed', reconnects: 0, qrCodes: 0 }
	const history: ConnectionHealth[] = []

	const snapshot = (): ConnectionHealth => ({
		...health,
		uptimeMs: health.connectedAt ? Date.now() - health.connectedAt : undefined
	})

	const update = (patch: Partial<ConnectionHealth>) => {
		Object.assign(health, patch)
		const current = snapshot()
		options.onChange?.(current)
	}

	const listener = (updateState: Partial<ConnectionState>) => {
		if (updateState.qr) {
			update({ qrCodes: health.qrCodes + 1 })
			return
		}
		switch (updateState.connection) {
			case 'connecting':
				update({ status: 'connecting' })
				break
			case 'open':
				if (health.status !== 'open') update({ reconnects: health.reconnects + 1 })
				update({ status: 'open', connectedAt: Date.now() })
				break
			case 'close': {
				const error = updateState.lastDisconnect?.error as { output?: { statusCode?: number } } | undefined
				const statusCode = error?.output?.statusCode
				const initiatedBy = updateState.lastDisconnect?.initiatedBy ?? 'server'
				update({
					status: 'closed',
					connectedAt: undefined,
					lastDisconnectAt: Date.now(),
					lastStatusCode: statusCode,
					lastStatusName: statusCode === undefined ? undefined : DisconnectReason[statusCode] || 'unknown',
					lastReason: describeDisconnect(statusCode),
					lastInitiatedBy: initiatedBy
				})
				history.push(snapshot())
				if (history.length > historyLimit) history.shift()
				break
			}
		}
	}

	ev.on('connection.update', listener)

	return {
		getHealth: snapshot,
		getHistory: (): ConnectionHealth[] => [...history],
		/** Explains what the reconnect policy would do for the last disconnect. */
		explainLastDisconnect: (isLoggedIn: boolean): ReconnectDiagnostics | undefined => {
			if (health.lastStatusCode === undefined && !health.lastDisconnectAt) return undefined
			return getReconnectDiagnostics({
				statusCode: health.lastStatusCode,
				initiatedBy: health.lastInitiatedBy ?? 'server',
				attempt: 1,
				isLoggedIn,
				error: undefined
			})
		},
		dispose: () => ev.off('connection.update', listener)
	}
}

export type ConnectionMonitor = ReturnType<typeof installConnectionMonitor>
