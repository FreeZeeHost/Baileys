import baileys = require('@freezeehost/baileys')

const factory: typeof baileys.makeFreeZeeSocket = baileys.default
const alias: typeof baileys.makeFreeZeeSocket = baileys.makeConn
const upstreamFactory: typeof baileys.makeWASocket = baileys.makeWASocket

void factory
void alias
void upstreamFactory

declare const freeZeeSocket: baileys.FreeZeeSocket
freeZeeSocket.ev.on('pairing-code', code => code.toUpperCase())
freeZeeSocket.ev.on('message.delete', event => event.message.key.id)
freeZeeSocket.ghostMode = true
freeZeeSocket.autoRead = true
void freeZeeSocket.autoTyping('123@s.whatsapp.net', async () => 'done', 8_000)
