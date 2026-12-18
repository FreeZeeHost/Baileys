const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

async function main() {
  const cjs = require('@freezeehost/baileys')
  assert.equal(typeof cjs.default, 'function', 'CJS default export')
  assert.equal(typeof cjs.makeFreeZeeSocket, 'function', 'CJS named socket export')
  assert.equal(typeof cjs.makeWASocket, 'function', 'CJS upstream socket export')
  assert.equal(cjs.makeConn, cjs.makeFreeZeeSocket, 'CJS compatibility alias')
  assert.ok(cjs.proto, 'CJS protobuf export')
  assert.equal(typeof cjs.validateUsername, 'function', 'CJS username helper')
  assert.equal(typeof cjs.parseScheduledMessageMeta, 'function', 'CJS scheduled-message helper')

  // Reconnect policy is intentionally limited to recoverable, already-paired sessions.
  assert.equal(typeof cjs.defaultReconnectPolicy, 'function', 'CJS default reconnect policy export')
  assert.equal(typeof cjs.getReconnectDiagnostics, 'function', 'CJS reconnect diagnostics export')
  const reconnectContext = {
    error: undefined,
    statusCode: undefined,
    initiatedBy: 'transport',
    attempt: 1,
    isLoggedIn: true
  }
  assert.equal(
    cjs.defaultReconnectPolicy({ ...reconnectContext, statusCode: cjs.DisconnectReason.restartRequired, isLoggedIn: false }),
    0,
    'restart-required reconnects immediately, including after initial pairing'
  )
  for (const statusCode of [
    cjs.DisconnectReason.loggedOut,
    cjs.DisconnectReason.forbidden,
    cjs.DisconnectReason.connectionReplaced,
    cjs.DisconnectReason.multideviceMismatch
  ]) {
    assert.equal(
      cjs.defaultReconnectPolicy({ ...reconnectContext, statusCode }),
      false,
      `fatal disconnect ${statusCode} never reconnects`
    )
  }
  assert.equal(
    cjs.defaultReconnectPolicy({ ...reconnectContext, initiatedBy: 'local' }),
    false,
    'locally initiated disconnect never reconnects'
  )
  assert.equal(
    cjs.defaultReconnectPolicy({
      ...reconnectContext,
      initiatedBy: 'local',
      statusCode: cjs.DisconnectReason.restartRequired
    }),
    false,
    'an explicit local disconnect must not be overridden by a restart-required status'
  )
  assert.equal(
    cjs.defaultReconnectPolicy({ ...reconnectContext, isLoggedIn: false }),
    false,
    'unpaired sessions do not enter an endless QR reconnect loop'
  )
  const reconnectDiagnostics = cjs.getReconnectDiagnostics(reconnectContext)
  assert.equal(reconnectDiagnostics.shouldReconnect, true, 'diagnostics use the reconnect policy')
  assert.equal(reconnectDiagnostics.reason, 'recoverable-disconnect')
  assert.ok(reconnectDiagnostics.delayMs >= 1000 && reconnectDiagnostics.delayMs < 1250)
  const fatalDiagnostics = cjs.getReconnectDiagnostics({
    ...reconnectContext,
    statusCode: cjs.DisconnectReason.loggedOut
  })
  assert.equal(fatalDiagnostics.shouldReconnect, false)
  assert.equal(fatalDiagnostics.reason, 'fatal-status')
  const localRestartDiagnostics = cjs.getReconnectDiagnostics({
    ...reconnectContext,
    initiatedBy: 'local',
    statusCode: cjs.DisconnectReason.restartRequired
  })
  assert.equal(localRestartDiagnostics.shouldReconnect, false)
  assert.equal(localRestartDiagnostics.reason, 'local-disconnect')

  const firstReconnectDelay = cjs.defaultReconnectPolicy(reconnectContext)
  assert.ok(firstReconnectDelay >= 1000 && firstReconnectDelay < 1250, 'first retry uses 1s backoff plus bounded jitter')
  const cappedReconnectDelay = cjs.defaultReconnectPolicy({ ...reconnectContext, attempt: 20 })
  assert.ok(cappedReconnectDelay >= 30000 && cappedReconnectDelay < 30250, 'retry backoff is capped at 30s plus bounded jitter')

  const esm = await import('@freezeehost/baileys')
  assert.equal(typeof esm.default, 'function', 'ESM default export')
  assert.equal(typeof esm.makeFreeZeeSocket, 'function', 'ESM named socket export')
  assert.equal(typeof esm.makeWASocket, 'function', 'ESM upstream socket export')
  assert.equal(esm.makeClient, esm.makeFreeZeeSocket, 'ESM compatibility alias')
  assert.ok(esm.proto, 'ESM protobuf export')
  assert.equal(typeof esm.validateUsername, 'function', 'ESM username helper')
  assert.equal(typeof esm.parseScheduledMessageMeta, 'function', 'ESM scheduled-message helper')
  assert.equal(typeof esm.defaultReconnectPolicy, 'function', 'ESM default reconnect policy export')
  assert.equal(typeof esm.getReconnectDiagnostics, 'function', 'ESM reconnect diagnostics export')

  // Invalid migration batch sizes must fail before iteration rather than buffering unbounded data.
  await assert.rejects(
    () => cjs.migrateAuthState({ from: { keys: {} }, to: { keys: {} }, batchSize: Number.NaN }),
    RangeError,
    'migrateAuthState rejects a non-finite batch size'
  )

  const destinationWriteError = new Error('destination write failed')
  await assert.rejects(
    () => cjs.migrateAuthState({
      from: {
        creds: {},
        keys: {
          async *list(type) {
            if (type === 'pre-key') yield ['migration-test', { private: Buffer.from([1]), public: Buffer.from([2]) }]
          }
        }
      },
      to: { creds: {}, keys: { set: async () => { throw destinationWriteError } } },
      batchSize: 1,
      skipExisting: false,
      verify: false
    }),
    error => error === destinationWriteError,
    'migrateAuthState propagates destination write failures instead of reporting them as source warnings'
  )

  // Verify SQLite auth persistence, key enumeration, and atomic rollback.
  const sqliteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'baileys-sqlite-auth-'))
  const sqlitePath = path.join(sqliteDir, 'auth.sqlite')
  let authState
  try {
    authState = await cjs.useSqliteAuthState({ dbPath: sqlitePath, driver: 'better-sqlite3' })
    authState.state.creds.registered = true
    await authState.saveCreds()
    await authState.state.keys.set({
      'pre-key': {
        'sqlite-roundtrip': { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) }
      }
    })
    assert.deepEqual(
      await authState.state.keys.get('pre-key', ['sqlite-roundtrip']),
      { 'sqlite-roundtrip': { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) } },
      'SQLite auth keys round-trip buffers'
    )
    const listedKeyIds = []
    for await (const id of authState.state.keys.listIds('pre-key')) listedKeyIds.push(id)
    assert.deepEqual(listedKeyIds, ['sqlite-roundtrip'], 'SQLite auth key IDs can be listed')

    await assert.rejects(
      () => authState.state.keys.set({
        'pre-key': {
          'must-rollback': { private: Buffer.from([5]), public: Buffer.from([6]) },
          'serialization-error': { private: 1n, public: Buffer.from([7]) }
        }
      }),
      /BigInt/,
      'SQLite auth transaction propagates serialization errors'
    )
    assert.deepEqual(
      await authState.state.keys.get('pre-key', ['must-rollback']),
      {},
      'SQLite auth transaction rolls back earlier writes after a later failure'
    )
    authState.close()
    authState = undefined

    authState = await cjs.useSqliteAuthState({ dbPath: sqlitePath, driver: 'better-sqlite3' })
    assert.equal(authState.state.creds.registered, true, 'SQLite auth credentials persist after reopen')
    assert.deepEqual(
      await authState.state.keys.get('pre-key', ['sqlite-roundtrip']),
      { 'sqlite-roundtrip': { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) } },
      'SQLite auth keys persist after reopen'
    )
  } finally {
    authState?.close()
    fs.rmSync(sqliteDir, { recursive: true, force: true })
  }

  // Constructor flags enable automatic typing/read behavior without manual property mutation.
  const automaticSocket = cjs.makeFreeZeeSocket({
    autoConnect: false,
    autoTyping: true,
    autoRead: true
  })
  const automaticPresence = []
  const automaticReads = []
  automaticSocket.sendPresenceUpdate = async (state, jid) => {
    automaticPresence.push({ state, jid })
  }
  automaticSocket.readMessages = async keys => {
    automaticReads.push(...keys)
  }
  try {
    assert.equal(automaticSocket.autoRead, true, 'autoRead config is applied at construction')
    automaticSocket.ev.emit('messages.upsert', {
      type: 'notify',
      messages: [{
        key: { remoteJid: '321@s.whatsapp.net', id: 'automatic-test', fromMe: false },
        message: { conversation: 'hello' },
        messageTimestamp: 1
      }]
    })
    assert.deepEqual(automaticPresence, [
      { state: 'composing', jid: '321@s.whatsapp.net' }
    ], 'autoTyping config starts composing for an incoming chat')
    assert.equal(automaticReads.length, 1, 'autoRead config marks incoming notify messages as read')
  } finally {
    await automaticSocket.destroy()
  }

  // Exercise the FreeZeeHost wrapper at runtime without opening a network connection.
  const socket = cjs.makeFreeZeeSocket({ autoConnect: false })
  const presenceUpdates = []
  socket.sendPresenceUpdate = async (state, jid) => {
    presenceUpdates.push({ state, jid })
  }
  try {
    assert.equal(typeof socket.autoTyping, 'function', 'runtime autoTyping helper')
    assert.equal(typeof socket.autoRecording, 'function', 'runtime autoRecording helper')
    const result = await socket.autoTyping('123@s.whatsapp.net', () => 'typing-test')
    assert.equal(result, 'typing-test', 'autoTyping returns the task result')
    assert.deepEqual(presenceUpdates, [
      { state: 'composing', jid: '123@s.whatsapp.net' },
      { state: 'paused', jid: '123@s.whatsapp.net' }
    ], 'autoTyping starts and stops composing presence')
    const recorded = await socket.autoRecording('123@s.whatsapp.net', () => 'recording-test')
    assert.equal(recorded, 'recording-test', 'autoRecording returns the task result')
    assert.deepEqual(presenceUpdates.slice(2), [
      { state: 'recording', jid: '123@s.whatsapp.net' },
      { state: 'paused', jid: '123@s.whatsapp.net' }
    ], 'autoRecording starts and stops recording presence')
    // Verify revoke handling keeps the original message retrievable and emits once.
    const revoked = {
      key: { remoteJid: '123@s.whatsapp.net', id: 'cache-test', fromMe: false },
      message: { conversation: 'cached before revoke' },
      messageTimestamp: 1
    }
    let deleteEvents = 0
    socket.ev.on('message.delete', event => {
      deleteEvents += 1
      assert.equal(event.message.key.id, 'cache-test')
    })
    socket.ev.emit('messages.upsert', { messages: [revoked], type: 'notify' })
    socket.ev.emit('messages.update', [{
      key: revoked.key,
      update: { messageStubType: 1 }
    }])
    assert.equal(socket.getDeletedMessage('123@s.whatsapp.net', 'cache-test'), revoked)
    socket.ev.emit('messages.update', [{
      key: revoked.key,
      update: { messageStubType: 1 }
    }])
    assert.equal(deleteEvents, 1, 'duplicate revoke updates emit only once')

    // The combined cache must evict the oldest entry at its documented 2,000-item limit.
    socket.ev.removeAllListeners('message.delete')
    const boundedMessages = Array.from({ length: 2001 }, (_, index) => ({
      key: { remoteJid: '123@s.whatsapp.net', id: `bounded-${index}`, fromMe: false },
      message: { conversation: `message-${index}` },
      messageTimestamp: index + 2
    }))
    socket.ev.emit('messages.upsert', { messages: boundedMessages, type: 'notify' })
    socket.ev.emit('messages.update', [{
      key: boundedMessages[0].key,
      update: { messageStubType: 1 }
    }])
    assert.equal(
      socket.getDeletedMessage('123@s.whatsapp.net', 'bounded-0'),
      undefined,
      'oldest message is evicted when the cache exceeds 2,000 entries'
    )
    socket.ev.emit('messages.update', [{
      key: boundedMessages[2000].key,
      update: { messageStubType: 1 }
    }])
    assert.equal(
      socket.getDeletedMessage('123@s.whatsapp.net', 'bounded-2000'),
      boundedMessages[2000],
      'newest message remains available for anti-delete'
    )
  } finally {
    await socket.destroy()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
