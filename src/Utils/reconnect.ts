import type { ReconnectContext } from '../Types'
import { DisconnectReason } from '../Types'

/** Status codes after which reconnecting cannot help: the session is gone or another client took over. */
const FATAL_STATUS_CODES = new Set<number>([
	DisconnectReason.loggedOut,
	DisconnectReason.forbidden,
	DisconnectReason.connectionReplaced,
	DisconnectReason.multideviceMismatch
])

const MAX_BACKOFF_MS = 30_000

/**
 * The reconnect policy sockets created with `autoConnect: false` use by default.
 * - restart required (515, sent after pairing): reconnect at once
 * - logged out, forbidden, replaced by another client, multi-device mismatch: stop
 * - closed by `disconnect()` or `logout()`: stop
 * - not paired yet (for example the QR codes ran out): stop, so a QR loop does not run forever
 * - anything else: back off 1 s, 2 s, 4 s ... up to 30 s, plus up to 250 ms of jitter
 */
export const defaultReconnectPolicy = ({ statusCode, initiatedBy, attempt, isLoggedIn }: ReconnectContext) => {
	// An explicit local disconnect always wins, even if the caller supplied a
	// restart-required error. Only a server/transport restart request is retryable.
	if (initiatedBy === 'local') {
		return false
	}

	if (statusCode === DisconnectReason.restartRequired) {
		return 0
	}

	if (statusCode !== undefined && FATAL_STATUS_CODES.has(statusCode)) {
		return false
	}

	if (!isLoggedIn) {
		return false
	}

	const backoff = Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(Math.max(attempt - 1, 0), 5))
	return backoff + Math.floor(Math.random() * 250)
}

/** A human-readable explanation of the reconnect policy decision for logs and dashboards. */
export type ReconnectDiagnostics = {
	statusCode?: number
	statusName?: string
	initiatedBy: ReconnectContext['initiatedBy']
	isLoggedIn: boolean
	shouldReconnect: boolean
	delayMs?: number
	reason: 'restart-required' | 'local-disconnect' | 'fatal-status' | 'not-logged-in' | 'recoverable-disconnect'
}

/**
 * Evaluates the same policy as `defaultReconnectPolicy` and explains the result.
 * The returned delay is the actual selected delay, including jitter; use it rather
 * than calling the policy a second time when scheduling a retry.
 */
export const getReconnectDiagnostics = (context: ReconnectContext): ReconnectDiagnostics => {
	const delayMs = defaultReconnectPolicy(context)
	const statusCode = context.statusCode
	const reason: ReconnectDiagnostics['reason'] =
		context.initiatedBy === 'local'
			? 'local-disconnect'
			: statusCode === DisconnectReason.restartRequired
				? 'restart-required'
				: statusCode !== undefined && FATAL_STATUS_CODES.has(statusCode)
					? 'fatal-status'
					: !context.isLoggedIn
						? 'not-logged-in'
						: 'recoverable-disconnect'

	return {
		statusCode,
		statusName: statusCode === undefined ? undefined : DisconnectReason[statusCode] || 'unknown',
		initiatedBy: context.initiatedBy,
		isLoggedIn: context.isLoggedIn,
		shouldReconnect: delayMs !== false,
		...(delayMs === false ? {} : { delayMs }),
		reason
	}
}
