import makeFreeZeeSocket, {
  makeWASocket,
  makeConn,
  type WASocket,
  type FreeZeeSocket,
} from '@freezeehost/baileys'

const factory: typeof makeFreeZeeSocket = makeConn
const upstreamFactory: typeof makeWASocket = makeWASocket
type Socket = WASocket

void factory
void upstreamFactory
type _SocketDeclarationCheck = Socket

declare const freeZeeSocket: FreeZeeSocket
freeZeeSocket.ev.on('pairing-code', code => code.toUpperCase())
freeZeeSocket.ev.on('message.delete', event => event.message.key.id)
freeZeeSocket.ghostMode = true
freeZeeSocket.autoRead = true
void freeZeeSocket.autoTyping('123@s.whatsapp.net', async () => 'done', 8_000)
