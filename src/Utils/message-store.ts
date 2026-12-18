/**
 * Bounded in-memory store with LRU eviction, optional TTL and an approximate
 * memory cap. It backs the FreeZeeHost message/chat/contact caches and can be
 * used standalone. No timers are kept while the store is idle.
 */

export type MemoryStoreOptions = {
	/** Maximum number of entries. Defaults to 1000. */
	max?: number
	/** Entry lifetime in milliseconds; 0 or undefined means no expiry. */
	ttlMs?: number
	/** Approximate byte budget for stored values. Defaults to 64 MiB. */
	maxBytes?: number
	/** Estimates the size of a value; defaults to a rough JSON/buffer estimate. */
	sizeOf?: (value: unknown, key: string) => number
	/** Called when an entry is evicted (capacity, TTL or explicit delete). */
	onEvict?: (key: string, value: unknown, reason: 'capacity' | 'ttl' | 'bytes' | 'delete') => void
}

type Entry = { value: unknown; expiresAt: number; bytes: number }

const defaultSizeOf = (value: unknown): number => {
	if (value === null || value === undefined) return 0
	if (typeof value === 'string') return value.length * 2
	if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') return 8
	if (typeof Buffer !== 'undefined' && Buffer.isBuffer(value)) return value.length
	if (value instanceof Uint8Array) return value.byteLength
	if (Array.isArray(value)) return value.reduce<number>((total, item) => total + defaultSizeOf(item), 16)
	if (typeof value === 'object') {
		return Object.values(value as Record<string, unknown>).reduce<number>((total, item) => total + defaultSizeOf(item), 16)
	}
	return 16
}

export const createMemoryStore = (options: MemoryStoreOptions = {}) => {
	const max = Math.max(1, Math.floor(options.max ?? 1000))
	const ttlMs = Math.max(0, Math.floor(options.ttlMs ?? 0))
	const maxBytes = Math.max(0, Math.floor(options.maxBytes ?? 64 * 1024 * 1024))
	const sizeOf = options.sizeOf ?? defaultSizeOf

	// Map iteration order is insertion order; re-setting a key refreshes it,
	// which gives exact LRU order when every read re-inserts the entry.
	const entries = new Map<string, Entry>()
	let totalBytes = 0

	const evict = (key: string, entry: Entry, reason: 'capacity' | 'ttl' | 'bytes' | 'delete') => {
		entries.delete(key)
		totalBytes -= entry.bytes
		options.onEvict?.(key, entry.value, reason)
	}

	const expire = (key: string, entry: Entry, now = Date.now()): boolean => {
		if (entry.expiresAt && entry.expiresAt <= now) {
			evict(key, entry, 'ttl')
			return true
		}
		return false
	}

	const enforceLimits = () => {
		while (entries.size > max || (maxBytes > 0 && totalBytes > maxBytes)) {
			const oldest = entries.entries().next().value as [string, Entry] | undefined
			if (!oldest) break
			evict(oldest[0], oldest[1], entries.size > max ? 'capacity' : 'bytes')
		}
	}

	return {
		get<T = unknown>(key: string): T | undefined {
			const entry = entries.get(key)
			if (!entry) return undefined
			if (expire(key, entry)) return undefined
			// Refresh LRU position.
			entries.delete(key)
			entries.set(key, entry)
			return entry.value as T
		},
		has(key: string): boolean {
			const entry = entries.get(key)
			return Boolean(entry) && !expire(key, entry!)
		},
		set(key: string, value: unknown, entryTtlMs = ttlMs): void {
			const previous = entries.get(key)
			if (previous) {
				entries.delete(key)
				totalBytes -= previous.bytes
			}
			const bytes = Math.max(0, Math.floor(sizeOf(value, key)))
			const expiresAt = entryTtlMs > 0 ? Date.now() + entryTtlMs : 0
			entries.set(key, { value, expiresAt, bytes })
			totalBytes += bytes
			enforceLimits()
		},
		delete(key: string): boolean {
			const entry = entries.get(key)
			if (!entry) return false
			evict(key, entry, 'delete')
			return true
		},
		clear(): void {
			for (const [key, entry] of entries) evict(key, entry, 'delete')
			totalBytes = 0
		},
		/** Removes expired entries; call it periodically or before reading `size`. */
		prune(): number {
			let removed = 0
			const now = Date.now()
			for (const [key, entry] of entries) if (expire(key, entry, now)) removed++
			return removed
		},
		keys(): string[] {
			return [...entries.keys()]
		},
		get size(): number {
			return entries.size
		},
		get bytes(): number {
			return totalBytes
		}
	}
}

export type MemoryStore = ReturnType<typeof createMemoryStore>
