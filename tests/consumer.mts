import makeFreeZeeSocket, {
  makeWASocket,
  makeConn,
  type WASocket,
} from '@freezeehost/baileys'

const factory: typeof makeFreeZeeSocket = makeConn
const upstreamFactory: typeof makeWASocket = makeWASocket
type Socket = WASocket

void factory
void upstreamFactory
type _SocketDeclarationCheck = Socket
