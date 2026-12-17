"use strict"

const OFFICIAL_PACKAGE = '@whiskeysockets/baileys'

/** Load the official WhiskeySockets Baileys runtime on demand. */
async function loadOfficialBaileys() {
    try {
        return await import(OFFICIAL_PACKAGE)
    } catch (error) {
        if (error && (error.code === 'ERR_MODULE_NOT_FOUND' || error.code === 'MODULE_NOT_FOUND')) {
            const installError = new Error('The official Baileys runtime is optional. Install it with: npm install @whiskeysockets/baileys@^7.2.3')
            installError.cause = error
            throw installError
        }
        throw error
    }
}

/** Create a socket using the unmodified official Baileys v7 runtime. */
async function makeOfficialWASocket(config) {
    const official = await loadOfficialBaileys()
    const factory = official.default || official.makeWASocket
    if (typeof factory !== 'function') {
        throw new TypeError('The installed official Baileys package does not expose a socket factory')
    }
    return factory(config)
}

module.exports = { loadOfficialBaileys, makeOfficialWASocket, default: makeOfficialWASocket }
