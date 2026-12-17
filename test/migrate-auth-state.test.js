const { migrateAuthState } = require('../lib/Utils/migrate-auth-state')

const TYPES = [
  'pre-key', 'session', 'sender-key', 'sender-key-memory',
  'app-state-sync-key', 'app-state-sync-version', 'lid-mapping',
  'device-list', 'tctoken', 'identity-key', 'message-secret'
]

const makeState = (initial = {}) => {
  const records = new Map(TYPES.map(type => [type, new Map(Object.entries(initial[type] || {}))]))
  const state = {
    creds: { registered: false },
    keys: {
      get: async () => ({}),
      set: jest.fn(async data => {
        for (const [type, values] of Object.entries(data)) {
          for (const [id, value] of Object.entries(values)) {
            if (value === null) records.get(type).delete(id)
            else records.get(type).set(id, value)
          }
        }
      }),
      list: async function* (type) {
        for (const entry of records.get(type)) yield entry
      },
      listIds: async function* (type) {
        for (const id of records.get(type).keys()) yield id
      }
    }
  }
  return { state, records }
}

describe('migrateAuthState', () => {
  test('copies credentials and records in batches, then verifies IDs', async () => {
    const from = makeState({
      session: { 'jid.1': { key: 1 }, 'jid.2': { key: 2 } },
      'message-secret': { 'chat|message': { secret: new Uint8Array(32) } }
    })
    const to = makeState({ session: { 'jid.1': { key: 1 } } })
    from.state.creds = { registered: true, marker: 'source' }

    const result = await migrateAuthState({
      from: from.state,
      to: to.state,
      batchSize: 1,
      skipExisting: true
    })

    expect(to.state.creds).toEqual({ registered: true, marker: 'source' })
    expect(to.records.get('session').size).toBe(2)
    expect(to.records.get('message-secret').has('chat|message')).toBe(true)
    expect(result.creds.copied).toBe(true)
    expect(result.counts.session).toBe(1)
    expect(result.counts['message-secret']).toBe(1)
    expect(result.verified).toBe(true)
    expect(result.warnings).toEqual([])
  })

  test('rejects destination write failures instead of reporting success', async () => {
    const from = makeState({ session: { 'jid.1': { key: 1 } } })
    const to = makeState()
    to.state.keys.set.mockRejectedValueOnce(new Error('destination unavailable'))

    await expect(migrateAuthState({ from: from.state, to: to.state, verify: false }))
      .rejects.toThrow('destination unavailable')
  })

  test('validates batch size', async () => {
    const from = makeState()
    const to = makeState()

    await expect(migrateAuthState({ from: from.state, to: to.state, batchSize: 0 }))
      .rejects.toThrow('batchSize must be a positive integer')
  })
})
