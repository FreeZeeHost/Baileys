import baileys = require('@freezeehost/baileys')

const factory: typeof baileys.makeFreeZeeSocket = baileys.default
const alias: typeof baileys.makeFreeZeeSocket = baileys.makeConn
const upstreamFactory: typeof baileys.makeWASocket = baileys.makeWASocket

void factory
void alias
void upstreamFactory
