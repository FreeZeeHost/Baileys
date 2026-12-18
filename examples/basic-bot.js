const { default: makeWASocket, useMultiFileAuthState } = require('@freezeehost/baileys')
const pino = require('pino')

async function startBot() {
  const { state, saveCreds } = await useMultiFileAuthState('./auth_info')

  const conn = makeWASocket({
    auth: state,
    logger: pino({ level: 'info' })
  })

  conn.ev.on('creds.update', saveCreds)

  conn.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
    if (qr) {
      console.log('Scan this QR with WhatsApp to link the device:')
      console.log(qr)
    }

    if (connection === 'open') console.log('WhatsApp connected')
    if (connection === 'close') {
      console.log('WhatsApp connection closed:', lastDisconnect?.error?.message || 'unknown reason')
    }
  })

  conn.ev.on('messages.upsert', async ({ messages, type }) => {
    if (type !== 'notify') return

    for (const message of messages) {
      if (!message.message || message.key.fromMe) continue

      const m = conn.smsg(message)
      if (!m.isCommand) continue

      if (m.command === 'ping') {
        await m.reply('Pong!')
      } else if (m.command === 'echo') {
        await m.reply(m.query || 'Tulis teks setelah perintah .echo')
      }
    }
  })
}

startBot().catch(error => {
  console.error('Failed to start bot:', error)
  process.exitCode = 1
})
