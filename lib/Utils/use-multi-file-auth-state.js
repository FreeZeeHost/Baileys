"use strict"

var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod }
}

Object.defineProperty(exports, "__esModule", { value: true })

const async_mutex_1 = __importDefault(require("async-mutex"))
const promises_1 = require("fs/promises")
const path_1 = require("path")
const WAProto_1 = require("../../WAProto")
const auth_utils_1 = require("./auth-utils")
const generics_1 = require("./generics")
// We need to lock files due to the fact that we are using async functions to read and write files
// https://github.com/WhiskeySockets/Baileys/issues/794
// https://github.com/nodejs/node/issues/26338
// Use a Map to store mutexes for each file path
const fileLocks = new Map()

// Get or create a mutex for a specific file path
const getFileLock = (path) => {
	let mutex = fileLocks.get(path)
	if (!mutex) {
		mutex = new async_mutex_1.Mutex() 
		fileLocks.set(path, mutex)
	}

	return mutex
}

/**
 * stores the full authentication state in a single folder.
 * Far more efficient than singlefileauthstate
 *
 * Again, I wouldn't endorse this for any production level use other than perhaps a bot.
 * Would recommend writing an auth state for use with a proper SQL or No-SQL DB
 * */
const useMultiFileAuthState = async (folder) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const writeData = async (data, file) => {
        const filePath = path_1.join(folder, fixFileName(file))
        const tmpPath = `${filePath}.tmp`
        const bakPath = `${filePath}.bak`
        const mutex = getFileLock(filePath)
        return mutex.acquire().then(async (release) => {
            try {
                await promises_1.writeFile(tmpPath, JSON.stringify(data, generics_1.BufferJSON.replacer))
                try {
                    await promises_1.rename(filePath, bakPath)
                } catch (error) {
                    if (!error || error.code !== 'ENOENT') throw error
                }
                await promises_1.rename(tmpPath, filePath)
            } catch (err) {
                try {
                    await promises_1.unlink(tmpPath)
                } catch (_) {}
                throw err
            } finally {
                release()
            }
        })
    }
    const readData = async (file) => {
        const filePath = path_1.join(folder, fixFileName(file))
        const bakPath = `${filePath}.bak`
        const mutex = getFileLock(filePath)
        const readCandidate = async (candidate) => {
            let raw
            try {
                raw = await promises_1.readFile(candidate, { encoding: 'utf-8' })
            } catch (error) {
                if (error && error.code === 'ENOENT') return { kind: 'missing' }
                throw error
            }
            try {
                return { kind: 'ok', value: JSON.parse(raw, generics_1.BufferJSON.reviver) }
            } catch (error) {
                return { kind: 'corrupt', cause: error }
            }
        }

        return mutex.acquire().then(async (release) => {
            try {
                const primary = await readCandidate(filePath)
                if (primary.kind === 'ok') return primary.value

                const backup = await readCandidate(bakPath)
                if (backup.kind === 'ok') return backup.value
                if (primary.kind === 'missing' && backup.kind === 'missing') return null

                const cause = primary.kind === 'corrupt' ? primary.cause : backup.cause
                const corruption = new Error(`Auth file is corrupt or unreadable: ${primary.kind === 'corrupt' ? filePath : bakPath}`)
                corruption.cause = cause
                throw corruption
            } finally {
                release()
            }
        })
    }
    const removeData = async (file) => {
        const filePath = path_1.join(folder, fixFileName(file))
        const paths = [filePath, `${filePath}.tmp`, `${filePath}.bak`]
        const mutex = getFileLock(filePath)
        return mutex.acquire().then(async (release) => {
            try {
                await Promise.all(paths.map(async candidate => {
                    try {
                        await promises_1.unlink(candidate)
                    } catch (error) {
                        if (!error || error.code !== 'ENOENT') throw error
                    }
                }))
            } finally {
                release()
            }
        })
    }
    const folderInfo = await promises_1.stat(folder).catch(() => { })
    if (folderInfo) {
        if (!folderInfo.isDirectory()) {
            throw new Error(`found something that is not a directory at ${folder}, either delete it or specify a different location`)
        }
    }
    else {
        await promises_1.mkdir(folder, { recursive: true })
    }
    const fixFileName = (file) => { 
        return file?.replace(/\//g, '__')?.replace(/:/g, '-') 
    }
    const creds = await readData('creds.json') || auth_utils_1.initAuthCreds()
    const decodeIdForType = (type, encodedId) => {
        if (type === 'sender-key') return encodedId.replace(/--/g, '::')
        if (type === 'app-state-sync-key') return encodedId.replace(/__/g, '/')
        return encodedId
    }
    const iterateType = async function* (type) {
        const entries = await promises_1.readdir(folder)
        const prefix = `${fixFileName(type)}-`
        for (const filename of entries) {
            if (!filename.startsWith(prefix) || !filename.endsWith('.json')) continue
            if (type === 'sender-key' && filename.startsWith('sender-key-memory-')) continue
            yield {
                id: decodeIdForType(type, filename.slice(prefix.length, -5)),
                filename
            }
        }
    }
    return {
        state: {
            creds,
            keys: {
                get: async (type, ids) => {
                    const data = {}
                    await Promise.all(ids.map(async (id) => {
                        let value = await readData(`${type}-${id}.json`)
                        if (type === 'app-state-sync-key' && value) {
                            const codec = WAProto_1.proto.Message.AppStateSyncKeyData
                            value = typeof codec.create === 'function' ? codec.create(value) : codec.fromObject(value)
                        }
                        data[id] = value
                    }))
                    return data
                },
                set: async (data) => {
                    const tasks = []
                    for (const category in data) {
                        for (const id in data[category]) {
                            const value = data[category][id]
                            const file = `${category}-${id}.json`
                            tasks.push(value ? writeData(value, file) : removeData(file))
                        }
                    }
                    await Promise.all(tasks)
                },
                list: async function* (type) {
                    for await (const entry of iterateType(type)) {
                        let value = await readData(entry.filename)
                        if (type === 'app-state-sync-key' && value) {
                            const codec = WAProto_1.proto.Message.AppStateSyncKeyData
                            value = typeof codec.create === 'function' ? codec.create(value) : codec.fromObject(value)
                        }
                        if (value !== null && value !== undefined) yield [entry.id, value]
                    }
                },
                listIds: async function* (type) {
                    for await (const entry of iterateType(type)) yield entry.id
                }
            }
        },
        saveCreds: async () => {
            return writeData(creds, 'creds.json')
        }
    }
}

module.exports = {
  useMultiFileAuthState
}