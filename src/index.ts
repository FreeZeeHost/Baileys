import makeWASocket from './Socket'
import { makeFreeZeeSocket } from './Utils/freezee-socket'

export * from './Utils/index'
export * from './Types/index'
export * from './Defaults/index'
export * from './WABinary/index'
export * from './WAM/index'
export * from './WAUSync/index'

export type WASocket = ReturnType<typeof makeWASocket>
export { makeWASocket, makeFreeZeeSocket, makeFreeZeeSocket as makeConn, makeFreeZeeSocket as makeClient, makeFreeZeeSocket as makeWA }
export { useMongoFileAuthState } from './Utils/use-mongo-file-auth-state'
export default makeFreeZeeSocket

export * from './Utils/activity-logger'
export * from './Utils/task-queue'
export * from './Utils/api-bridge'
