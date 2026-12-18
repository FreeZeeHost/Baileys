const assert = require('node:assert/strict')
const baileys = require('@freezeehost/baileys')

const tick = () => new Promise(resolve => setImmediate(resolve))

async function main() {
  const sock = baileys.makeFreeZeeSocket({
    autoConnect: false,
    autoRead: false,
    autoReadStatus: true,
    autoReactStatus: true,
    autoReactStatusEmoji: '🔥'
  })
  const reads = []
  const sent = []
  sock.readMessages = async keys => { reads.push(...keys) }
  sock.sendMessage = async (...args) => { sent.push(args); return {} }

  try {
    assert.equal(sock.autoReadStatus, true)
    assert.equal(sock.autoReactStatus, true)
    assert.equal(sock.autoReactStatusEmoji, '🔥')

    const status = {
      key: {
        remoteJid: 'status@broadcast',
        participant: '123@s.whatsapp.net',
        id: 'status-1',
        fromMe: false
      },
      message: { conversation: 'status update' },
      messageTimestamp: 1
    }
    sock.ev.emit('messages.upsert', { type: 'notify', messages: [status] })
    await tick()

    assert.deepEqual(reads, [status.key], 'status auto-read marks the status key as read')
    assert.equal(sent.length, 1, 'status auto-react sends one reaction')
    assert.equal(sent[0][0], 'status@broadcast')
    assert.deepEqual(sent[0][1], { react: { text: '🔥', key: status.key } })
    assert.deepEqual(sent[0][2], { statusJidList: ['123@s.whatsapp.net'] })

    const chat = {
      key: { remoteJid: '456@s.whatsapp.net', id: 'chat-1', fromMe: false },
      message: { conversation: 'ordinary chat' },
      messageTimestamp: 2
    }
    sock.ev.emit('messages.upsert', { type: 'notify', messages: [chat] })
    await tick()
    assert.equal(reads.length, 1, 'status auto-read does not mark ordinary chats as read')
    assert.equal(sent.length, 1, 'status auto-react does not react to ordinary chats')

    sock.autoReadStatus = false
    sock.autoReactStatus = false
    const nextStatus = {
      ...status,
      key: { ...status.key, id: 'status-2' }
    }
    sock.ev.emit('messages.upsert', { type: 'notify', messages: [nextStatus] })
    await tick()
    assert.equal(reads.length, 1, 'runtime status auto-read toggle disables viewing')
    assert.equal(sent.length, 1, 'runtime status auto-react toggle disables reactions')
  } finally {
    await sock.destroy()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
