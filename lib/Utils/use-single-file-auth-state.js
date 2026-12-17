"use strict"

Object.defineProperty(exports, "__esModule", { value: true })

const WAProto_1 = require("../../WAProto")
const auth_utils_1 = require("./auth-utils")
const generics_1 = require("./generics")

// useless key map only there to maintain backwards compatibility
// do not use in your own systems please
const KEY_MAP = {
    'pre-key': 'preKeys',
    'session': 'sessions',
    'sender-key': 'senderKeys',
    'app-state-sync-key': 'appStateSyncKeys',
    'app-state-sync-version': 'appStateVersions',
    'sender-key-memory': 'senderKeyMemory',
    'lid-mapping': 'lidMappings',
    'device-list': 'deviceLists',
    'tctoken': 'tcTokens',
    'identity-key': 'identityKeys',
    'message-secret': 'messageSecrets'
}

/**
 * @deprecated use multi file auth state instead please
 * stores the full authentication state in a single JSON file
 *
 * DO NOT USE IN A PROD ENVIRONMENT, only meant to serve as an example
 * */
const useSingleFileAuthState = (filename, logger) => {
    // require fs here so that in case "fs" is not available -- the app does not crash
    const { readFileSync, writeFileSync, existsSync } = require('fs')
    let creds
    let keys = {}
    // save the authentication state to a file
    const saveState = () => {
        logger && logger.trace('saving auth state')
        writeFileSync(filename, 
        // BufferJSON replacer utility saves buffers nicely
        JSON.stringify({ creds, keys }, generics_1.BufferJSON.replacer, 2))
    }
    if (existsSync(filename)) {
        const result = JSON.parse(readFileSync(filename, { encoding: 'utf-8' }), generics_1.BufferJSON.reviver)
        creds = result.creds
        keys = result.keys
    }
    else {
        creds = auth_utils_1.initAuthCreds()
        keys = {}
    }
    return {
        state: {
            creds,
            keys: {
                get: (type, ids) => {
                    const key = KEY_MAP[type]
                    return ids.reduce((dict, id) => {
                        let value = keys[key]?.[id]
                        if (value) {
                            if (type === 'app-state-sync-key') {
                                const codec = WAProto_1.proto.Message.AppStateSyncKeyData
                                value = typeof codec.create === 'function' ? codec.create(value) : codec.fromObject(value)
                            }
                            dict[id] = value
                        }
                        return dict
                    }, {})
                },
                set: (data) => {
                    for (const _key in data) {
                        const key = KEY_MAP[_key]
                        if (!key) continue
                        keys[key] = keys[key] || {}
                        for (const id in data[_key]) {
                            const value = data[_key][id]
                            if (value === null || typeof value === 'undefined') delete keys[key][id]
                            else keys[key][id] = value
                        }
                    }
                    saveState()
                },
                list: async function* (type) {
                    const key = KEY_MAP[type]
                    if (!key) return
                    for (const [id, stored] of Object.entries(keys[key] || {})) {
                        let value = stored
                        if (type === 'app-state-sync-key' && value) {
                            const codec = WAProto_1.proto.Message.AppStateSyncKeyData
                            value = typeof codec.create === 'function' ? codec.create(value) : codec.fromObject(value)
                        }
                        if (value !== null && typeof value !== 'undefined') yield [id, value]
                    }
                },
                listIds: async function* (type) {
                    const key = KEY_MAP[type]
                    if (!key) return
                    for (const id of Object.keys(keys[key] || {})) yield id
                }
            }
        },
        saveState
    }
}

module.exports = {
  useSingleFileAuthState
}