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

const fs = require('fs/promises')
const os = require('os')
const path = require('path')
const { useMultiFileAuthState } = require('../lib/Utils/use-multi-file-auth-state')

describe('multi-file auth state enumeration', () => {
  let folder

  beforeEach(async () => {
    folder = await fs.mkdtemp(path.join(os.tmpdir(), 'baileys-auth-'))
  })

  afterEach(async () => {
    await fs.rm(folder, { recursive: true, force: true })
  })

  test('lists v7 auth key types and keeps sender-key namespaces separate', async () => {
    const { state } = await useMultiFileAuthState(folder)
    await state.keys.set({
      'sender-key': { 'group::device': { value: 1 } },
      'sender-key-memory': { 'group@g.us': { remembered: true } },
      'message-secret': { 'chat|message': { secret: Buffer.from('secret') } }
    })

    const senderIds = []
    for await (const id of state.keys.listIds('sender-key')) senderIds.push(id)
    expect(senderIds).toEqual(['group::device'])

    const memoryIds = []
    for await (const id of state.keys.listIds('sender-key-memory')) memoryIds.push(id)
    expect(memoryIds).toEqual(['group@g.us'])

    const messages = []
    for await (const [id, value] of state.keys.list('message-secret')) messages.push([id, value])
    expect(messages).toHaveLength(1)
    expect(messages[0][0]).toBe('chat|message')
    expect(messages[0][1].secret).toBeDefined()
  })

  test('recovers credentials from a backup after an interrupted write', async () => {
    await fs.writeFile(path.join(folder, 'creds.json.bak'), JSON.stringify({ registered: true, recovered: true }))
    const { state } = await useMultiFileAuthState(folder)
    expect(state.creds).toEqual({ registered: true, recovered: true })
  })

  test('falls back to a valid backup when the primary auth file is corrupt', async () => {
    await fs.writeFile(path.join(folder, 'creds.json'), '{broken')
    await fs.writeFile(path.join(folder, 'creds.json.bak'), JSON.stringify({ registered: true, recovered: true }))
    const { state } = await useMultiFileAuthState(folder)
    expect(state.creds).toEqual({ registered: true, recovered: true })
  })

  test('removes backup and temporary files when deleting a key', async () => {
    const { state } = await useMultiFileAuthState(folder)
    const base = path.join(folder, 'pre-key-1.json')
    await fs.writeFile(base + '.bak', '{}')
    await fs.writeFile(base + '.tmp', '{}')
    await state.keys.set({ 'pre-key': { '1': null } })
    await expect(fs.stat(base + '.bak')).rejects.toMatchObject({ code: 'ENOENT' })
    await expect(fs.stat(base + '.tmp')).rejects.toMatchObject({ code: 'ENOENT' })
  })

  test('does not treat corrupt credential JSON as a fresh installation', async () => {
    await fs.writeFile(path.join(folder, 'creds.json'), '{not-json')
    await expect(useMultiFileAuthState(folder)).rejects.toThrow('Auth file is corrupt or unreadable')
  })

  test('propagates real file deletion failures', async () => {
    const { state } = await useMultiFileAuthState(folder)
    await fs.mkdir(path.join(folder, 'pre-key-1.json'))
    await expect(state.keys.set({ 'pre-key': { '1': null } })).rejects.toBeDefined()
  })

  test('hydrates app-state sync keys through the v7 protobuf create API', async () => {
    const { state } = await useMultiFileAuthState(folder)
    await state.keys.set({ 'app-state-sync-key': { 'key/with/slash': { fingerprint: 9 } } })

    const records = []
    for await (const [id, value] of state.keys.list('app-state-sync-key')) records.push([id, value])

    expect(records).toEqual([['key/with/slash', { fingerprint: 9, hydratedBy: 'create' }]])
  })
})
