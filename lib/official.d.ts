/** The official WhiskeySockets Baileys v7 module, loaded on demand. */
export type OfficialBaileysModule = {
    default?: (config: Record<string, unknown>) => unknown
    makeWASocket?: (config: Record<string, unknown>) => unknown
    [key: string]: unknown
}

/** Dynamically load @whiskeysockets/baileys. */
export function loadOfficialBaileys(): Promise<OfficialBaileysModule>

/** Create a socket with the unmodified official Baileys v7 runtime. */
export function makeOfficialWASocket(config: Record<string, unknown>): Promise<unknown>

export default makeOfficialWASocket
