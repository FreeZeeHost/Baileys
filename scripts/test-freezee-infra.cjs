const assert = require('node:assert/strict')
const { EventEmitter } = require('node:events')
const baileys = require('@freezeehost/baileys')

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms))

async function testSendQueue() {
  // Serial execution: never two tasks running at once.
  let running = 0
  let peak = 0
  const order = []
  const queue = baileys.createSendQueue({ maxPerWindow: 100, windowMs: 0, maxRetries: 0 })
  await Promise.all(
    [1, 2, 3].map(n =>
      queue.enqueue(async () => {
        running++
        peak = Math.max(peak, running)
        await tick(5)
        order.push(n)
        running--
      })
    )
  )
  assert.equal(peak, 1, 'send queue runs one task at a time')
  assert.deepEqual(order, [1, 2, 3], 'send queue preserves FIFO order')

  // Retry: fails twice, succeeds on the third attempt.
  let attempts = 0
  const retryQueue = baileys.createSendQueue({ maxRetries: 2, retryDelayMs: 1 })
  const value = await retryQueue.enqueue(() => {
    attempts++
    if (attempts < 3) throw new Error('transient')
    return 'ok'
  })
  assert.equal(value, 'ok')
  assert.equal(attempts, 3, 'send queue retries failed tasks')
  assert.equal(retryQueue.getStats().failed, 0)

  // Exhausted retries reject the caller.
  const failQueue = baileys.createSendQueue({ maxRetries: 1, retryDelayMs: 1 })
  await assert.rejects(failQueue.enqueue(() => Promise.reject(new Error('boom'))), /boom/)
  assert.equal(failQueue.getStats().failed, 1)

  // Rate limit: at most 2 starts per 50 ms window.
  const starts = []
  const limited = baileys.createSendQueue({ maxPerWindow: 2, windowMs: 50, maxRetries: 0 })
  const started = Date.now()
  await Promise.all(
    [1, 2, 3].map(() => limited.enqueue(() => { starts.push(Date.now() - started) }))
  )
  assert.equal(starts.length, 3)
  assert.ok(starts[2] >= 45, `third task waited for the window (${starts[2]}ms)`)

  // clear() rejects pending work, close() stops new work.
  const clearable = baileys.createSendQueue({ windowMs: 0, maxPerWindow: 100, maxRetries: 0 })
  const pending = clearable.enqueue(async () => { await tick(10) })
  const queued = clearable.enqueue(() => 'never')
  const queuedRejection = assert.rejects(queued, /cleared/)
  clearable.clear()
  await pending
  await queuedRejection
  clearable.close()
  await assert.rejects(clearable.enqueue(() => 1), /closed/)
  console.log('send-queue: ok')
}

function testMemoryStore() {
  const store = baileys.createMemoryStore({ max: 2 })
  store.set('a', 1)
  store.set('b', 2)
  store.get('a') // refresh a
  store.set('c', 3) // evicts b (least recently used)
  assert.equal(store.get('a'), 1)
  assert.equal(store.get('b'), undefined)
  assert.equal(store.get('c'), 3)

  const ttlStore = baileys.createMemoryStore({ ttlMs: 5 })
  ttlStore.set('x', 'y')
  assert.equal(ttlStore.get('x'), 'y')
  const waits = new Promise(resolve => setTimeout(resolve, 15))
  return waits.then(() => {
    assert.equal(ttlStore.get('x'), undefined, 'ttl expires entries')

    const byteStore = baileys.createMemoryStore({ maxBytes: 100, max: 100 })
    byteStore.set('big', 'x'.repeat(60)) // 120 bytes
    byteStore.set('small', 'y') // 2 bytes: pushes over budget, evicts oldest
    assert.equal(byteStore.bytes <= 102, true)
    assert.equal(byteStore.get('big'), undefined)

    const evicted = []
    const capped = baileys.createMemoryStore({ max: 1, onEvict: (key, _value, reason) => evicted.push(`${key}:${reason}`) })
    capped.set('one', 1)
    capped.set('two', 2)
    assert.deepEqual(evicted, ['one:capacity'])
    console.log('memory-store: ok')
  })
}

function testConnectionMonitor() {
  const ev = new EventEmitter()
  const seen = []
  const monitor = baileys.installConnectionMonitor(ev, { onChange: health => seen.push(health.status) })
  ev.emit('connection.update', { connection: 'connecting' })
  ev.emit('connection.update', { qr: '2@abc' })
  ev.emit('connection.update', { connection: 'open' })
  const open = monitor.getHealth()
  assert.equal(open.status, 'open')
  assert.equal(open.qrCodes, 1)
  assert.ok(open.connectedAt)

  const error = new Error('closed')
  error.output = { statusCode: 401 }
  ev.emit('connection.update', { connection: 'close', lastDisconnect: { error, date: new Date(), initiatedBy: 'server' } })
  const closed = monitor.getHealth()
  assert.equal(closed.status, 'closed')
  assert.equal(closed.lastStatusCode, 401)
  assert.equal(closed.lastStatusName, 'loggedOut')
  assert.match(closed.lastReason, /Logged out/)
  assert.equal(monitor.explainLastDisconnect(false).shouldReconnect, false)
  assert.equal(monitor.getHistory().length, 1)
  const transitions = seen.filter((status, i) => status !== seen[i - 1])
  assert.deepEqual(transitions, ['connecting', 'open', 'closed'])

  monitor.dispose()
  ev.emit('connection.update', { connection: 'connecting' })
  assert.equal(monitor.getHealth().status, 'closed', 'dispose removes the listener')
  console.log('connection-monitor: ok')
}

function testMessageCounter() {
  let state = baileys.incrementCounter(undefined, 'upserted', 'notify')
  state = baileys.incrementCounter(state, 'upserted', 'notify')
  state = baileys.incrementCounter(state, 'sent')
  assert.equal(state.upserted, 2)
  assert.equal(state.sent, 1)
  assert.deepEqual(state.byType, { notify: 2 })
  assert.equal(baileys.messageKeyToString({ remoteJid: 'a@s.whatsapp.net', id: '1', fromMe: true }), 'a@s.whatsapp.net:1:me:')
  console.log('message-counter: ok')
}

async function main() {
  await testSendQueue()
  await testMemoryStore()
  testConnectionMonitor()
  testMessageCounter()
}

main().catch(error => {
  console.error(error)
  process.exit(1)
})
