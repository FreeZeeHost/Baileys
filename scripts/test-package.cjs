const assert = require('node:assert/strict')

async function main() {
  const cjs = require('@freezeehost/baileys')
  assert.equal(typeof cjs.default, 'function', 'CJS default export')
  assert.equal(typeof cjs.makeFreeZeeSocket, 'function', 'CJS named socket export')
  assert.equal(typeof cjs.makeWASocket, 'function', 'CJS upstream socket export')
  assert.equal(cjs.makeConn, cjs.makeFreeZeeSocket, 'CJS compatibility alias')
  assert.ok(cjs.proto, 'CJS protobuf export')
  assert.equal(typeof cjs.validateUsername, 'function', 'CJS username helper')
  assert.equal(typeof cjs.parseScheduledMessageMeta, 'function', 'CJS scheduled-message helper')

  const esm = await import('@freezeehost/baileys')
  assert.equal(typeof esm.default, 'function', 'ESM default export')
  assert.equal(typeof esm.makeFreeZeeSocket, 'function', 'ESM named socket export')
  assert.equal(typeof esm.makeWASocket, 'function', 'ESM upstream socket export')
  assert.equal(esm.makeClient, esm.makeFreeZeeSocket, 'ESM compatibility alias')
  assert.ok(esm.proto, 'ESM protobuf export')
  assert.equal(typeof esm.validateUsername, 'function', 'ESM username helper')
  assert.equal(typeof esm.parseScheduledMessageMeta, 'function', 'ESM scheduled-message helper')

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

  // Exercise the FreeZeeHost wrapper at runtime without opening a network connection.
  const socket = cjs.makeFreeZeeSocket({ autoConnect: false })
  const presenceUpdates = []
  socket.sendPresenceUpdate = async (state, jid) => {
    presenceUpdates.push({ state, jid })
  }
  try {
    assert.equal(typeof socket.autoTyping, 'function', 'runtime autoTyping helper')
    const result = await socket.autoTyping('123@s.whatsapp.net', () => 'typing-test')
    assert.equal(result, 'typing-test', 'autoTyping returns the task result')
    assert.deepEqual(presenceUpdates, [
      { state: 'composing', jid: '123@s.whatsapp.net' },
      { state: 'paused', jid: '123@s.whatsapp.net' }
    ], 'autoTyping starts and stops composing presence')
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
