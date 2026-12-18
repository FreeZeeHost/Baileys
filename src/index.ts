import makeWASocket from './Socket'
import { makeFreeZeeSocket } from './Utils/freezee-socket'

export { proto } from 'protococktail'
export * from './Utils/index'
export * from './Types/index'
export * from './Defaults/index'
export * from './WABinary/index'
export * from './WAM/index'
export * from './WAUSync/index'
export type { FreeZeeSocket, FreeZeeSocketConfig } from './Utils/freezee-socket'

export type WASocket = ReturnType<typeof makeWASocket>
export { makeWASocket, makeFreeZeeSocket, makeFreeZeeSocket as makeConn, makeFreeZeeSocket as makeClient, makeFreeZeeSocket as makeWA }
export default makeFreeZeeSocket
