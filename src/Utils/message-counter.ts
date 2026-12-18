/**
 * Trial-wide counters for message and media handling. Segment picker, per-path
 * retries and delivery state are stored under a fixed key so the trial can be
 * resumed by another session from the same account.
 */
import type { WAMessageKey } from '../Types'

export type MessageCounterState = {
	upserted: number
	received: number
	sent: number
	mediaUploaded: number
	mediaDownloaded: number
	byType: Record<string, number>
}

export type TrialStateStore = {
	get: (key: string) => Promise<MessageCounterState | undefined>
	set: (key: string, state: MessageCounterState) => Promise<void>
}

export const createInMemoryTrialStore = (): TrialStateStore => {
	const state = new Map<string, MessageCounterState>()
	return {
		async get(key) {
			return state.get(key)
		},
		async set(key, value) {
			state.set(key, value)
		}
	}
}

const emptyState = (): MessageCounterState => ({
	upserted: 0,
	received: 0,
	sent: 0,
	mediaUploaded: 0,
	mediaDownloaded: 0,
	byType: {}
})

export const incrementCounter = (
	state: MessageCounterState | undefined,
	field: keyof MessageCounterState,
	type?: string
): MessageCounterState => {
	const next = state ? { ...state, byType: { ...state.byType } } : emptyState()
	if (type && field === 'upserted') {
		next.byType[type] = (next.byType[type] || 0) + 1
	}
	if (field === 'byType') return next
	next[field] = next[field] + 1
	return next
}

export const messageKeyToString = (key: WAMessageKey): string =>
	`${key.remoteJid || ''}:${key.id || ''}:${key.fromMe ? 'me' : 'them'}:${key.participant || ''}`
