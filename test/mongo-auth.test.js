jest.mock('../WAProto', () => ({
  proto: {
    Message: {
      AppStateSyncKeyData: {
        create: jest.fn(value => ({ ...value, hydratedBy: 'create' })),
        fromObject: jest.fn(value => ({ ...value, hydratedBy: 'fromObject' }))
      }
    }
  }
}))
jest.mock('../lib/Utils/auth-utils', () => ({
  initAuthCreds: () => ({ registered: false, marker: 'fresh' })
}))
jest.mock('../lib/Utils/generics', () => ({
  BufferJSON: { replacer: (_key, value) => value, reviver: (_key, value) => value }
}))

const { useMongoFileAuthState } = require('../lib/Utils/use-mongo-file-auth-state')

const makeCollection = () => ({
  findOne: jest.fn().mockResolvedValue(null),
  updateOne: jest.fn().mockResolvedValue({ acknowledged: true }),
  deleteOne: jest.fn().mockResolvedValue({ acknowledged: true }),
  find: jest.fn(() => ({ toArray: async () => [] }))
})

describe('MongoDB auth state', () => {
  test('persists credentials and exposes a close method', async () => {
    const collection = makeCollection()
    const auth = await useMongoFileAuthState(collection)

    await auth.saveCreds()

    expect(collection.updateOne).toHaveBeenCalledWith(
      { _id: 'creds' },
      { $set: auth.state.creds },
      { upsert: true }
    )
    expect(typeof auth.close).toBe('function')
    await auth.close()
  })

  test('propagates database read failures instead of creating fresh credentials', async () => {
    const collection = makeCollection()
    collection.findOne.mockRejectedValueOnce(new Error('database unavailable'))

    await expect(useMongoFileAuthState(collection)).rejects.toThrow('database unavailable')
  })

  test('does not cache a key when its database write fails', async () => {
    const collection = makeCollection()
    const auth = await useMongoFileAuthState(collection)
    collection.updateOne.mockRejectedValueOnce(new Error('write failed'))

    await expect(auth.state.keys.set({ 'pre-key': { 'key-1': { value: 1 } } }))
      .rejects.toThrow('write failed')

    collection.findOne.mockResolvedValueOnce({ _id: 'pre-key-key-1', value: 2 })
    const result = await auth.state.keys.get('pre-key', ['key-1'])

    expect(collection.findOne).toHaveBeenCalledWith({ _id: 'pre-key-key-1' })
    expect(result['key-1']).toEqual({ value: 2 })
  })

  test('hydrates app-state sync keys with the v7 create() protobuf API', async () => {
    const collection = makeCollection()
    const auth = await useMongoFileAuthState(collection)
    collection.findOne.mockResolvedValueOnce({ _id: 'app-state-sync-key-key-1', fingerprint: 7 })

    const result = await auth.state.keys.get('app-state-sync-key', ['key-1'])

    expect(result['key-1']).toEqual({ fingerprint: 7, hydratedBy: 'create' })
  })


  test('enumerates v7 auth records and keeps sender-key namespaces separate', async () => {
    const collection = makeCollection()
    collection.find.mockImplementation(({ _id }) => ({
      toArray: async () => [
        { _id: 'sender-key-group::device', value: 1 },
        { _id: 'sender-key-memory-group::device', value: 2 }
      ].filter(doc => doc._id >= _id.$gte && doc._id < _id.$lt)
    }))
    const auth = await useMongoFileAuthState(collection)

    const ids = []
    for await (const id of auth.state.keys.listIds('sender-key')) ids.push(id)
    expect(ids).toEqual(['group::device'])

    const records = []
    for await (const [id, value] of auth.state.keys.list('sender-key')) records.push([id, value])
    expect(records).toEqual([['group::device', { value: 1 }]])
    expect(collection.find).toHaveBeenCalledWith({
      _id: { $gte: 'sender-key-', $lt: 'sender-key-' + String.fromCharCode(65535) }
    })
  })

  test('does not hide delete failures', async () => {
    const collection = makeCollection()
    const auth = await useMongoFileAuthState(collection)
    collection.deleteOne.mockRejectedValueOnce(new Error('delete failed'))

    await expect(auth.state.keys.set({ 'pre-key': { 'key-1': null } }))
      .rejects.toThrow('delete failed')
  })
})
