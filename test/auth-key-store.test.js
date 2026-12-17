jest.mock('../lib/Defaults', () => ({
  DEFAULT_CACHE_TTLS: { SIGNAL_STORE: 300 }
}))
jest.mock('../lib/Utils/crypto', () => ({
  Curve: { generateKeyPair: jest.fn() },
  signedKeyPair: jest.fn()
}))
jest.mock('../lib/Utils/generics', () => ({
  generateRegistrationId: jest.fn(() => 1),
  delay: jest.fn()
}))

const { makeCacheableSignalKeyStore } = require('../lib/Utils/auth-utils')

const makeCache = () => ({
  values: new Map(),
  get(key) { return this.values.get(key) },
  set: jest.fn(async function (key, value) { this.values.set(key, value) }),
  del: jest.fn(async function (key) { this.values.delete(key) }),
  flushAll: jest.fn(async function () { this.values.clear() })
})

describe('cacheable Signal key store', () => {
  test('does not expose values in cache when durable storage fails', async () => {
    const cache = makeCache()
    const store = {
      get: jest.fn(async () => ({})),
      set: jest.fn().mockRejectedValue(new Error('disk unavailable'))
    }
    const keys = makeCacheableSignalKeyStore(store, undefined, cache)

    await expect(keys.set({ session: { device: Uint8Array.from([1, 2]) } }))
      .rejects.toThrow('disk unavailable')

    expect(cache.set).not.toHaveBeenCalled()
    expect(await keys.get('session', ['device'])).toEqual({})
  })

  test('evicts deleted keys and forwards v7 list/listIds methods', async () => {
    const cache = makeCache()
    const store = {
      get: jest.fn(async () => ({})),
      set: jest.fn().mockResolvedValue(undefined),
      list: async function* (type) { if (type === 'message-secret') yield ['chat|msg', { secret: new Uint8Array(32) }] },
      listIds: async function* (type) { if (type === 'message-secret') yield 'chat|msg' }
    }
    const keys = makeCacheableSignalKeyStore(store, undefined, cache)

    await keys.set({ session: { device: { value: 1 } } })
    expect(cache.get('session.device')).toEqual({ value: 1 })
    await keys.set({ session: { device: null } })
    expect(cache.get('session.device')).toBeUndefined()

    const ids = []
    for await (const id of keys.listIds('message-secret')) ids.push(id)
    expect(ids).toEqual(['chat|msg'])

    const records = []
    for await (const record of keys.list('message-secret')) records.push(record)
    expect(records).toHaveLength(1)
    expect(records[0][0]).toBe('chat|msg')
  })
})
