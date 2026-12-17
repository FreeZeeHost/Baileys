jest.mock('../WAProto', () => ({
  proto: {
    Message: {
      AppStateSyncKeyData: {
        create: value => ({ ...value, hydratedBy: 'create' }),
        fromObject: value => ({ ...value, hydratedBy: 'fromObject' })
      }
    }
  }
}))
jest.mock('../lib/Utils/auth-utils', () => ({
  initAuthCreds: () => ({ registered: false })
}))
jest.mock('../lib/Utils/generics', () => ({
  BufferJSON: { replacer: (_key, value) => value, reviver: (_key, value) => value }
}))

const fs = require('fs')
const os = require('os')
const path = require('path')
const { useSingleFileAuthState } = require('../lib/Utils/use-single-file-auth-state')

describe('single-file auth state compatibility', () => {
  let filename

  beforeEach(() => {
    filename = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'baileys-single-auth-')), 'auth.json')
  })

  afterEach(() => {
    fs.rmSync(path.dirname(filename), { recursive: true, force: true })
  })

  test('persists and enumerates v7 key types', async () => {
    const auth = useSingleFileAuthState(filename)
    auth.state.keys.set({
      'message-secret': { 'chat|message': { secret: [1, 2, 3] } },
      'device-list': { 'user@s.whatsapp.net': ['device-1'] }
    })

    const restored = useSingleFileAuthState(filename)
    const ids = []
    for await (const id of restored.state.keys.listIds('message-secret')) ids.push(id)
    expect(ids).toEqual(['chat|message'])

    const records = []
    for await (const [id, value] of restored.state.keys.list('device-list')) records.push([id, value])
    expect(records).toEqual([['user@s.whatsapp.net', ['device-1']]])
  })

  test('uses the v7 protobuf create API for app-state keys', () => {
    const auth = useSingleFileAuthState(filename)
    auth.state.keys.set({ 'app-state-sync-key': { 'key-1': { fingerprint: 5 } } })

    const restored = useSingleFileAuthState(filename)
    expect(restored.state.keys.get('app-state-sync-key', ['key-1'])['key-1'])
      .toEqual({ fingerprint: 5, hydratedBy: 'create' })
  })
})
