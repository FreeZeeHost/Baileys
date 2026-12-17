"use strict"

Object.defineProperty(exports, "__esModule", { value: true })

const WAProto_1 = require("../../WAProto")
const auth_utils_1 = require("./auth-utils")
const generics_1 = require("./generics")

/**
 * MongoDB-backed auth state.
 *
 * Storage failures are intentionally propagated: treating a database outage as
 * missing credentials can silently create a fresh session and overwrite state.
 */
const useMongoFileAuthState = async (collection) => {
  let finalCollection = collection
  let ownedClient

  if (!finalCollection) {
    const mongoUrl = process.env.MONGO_URL
    if (!mongoUrl) {
      throw new Error("MongoDB collection must be provided, or MONGO_URL must be set in environment variables.")
    }

    let MongoClient
    try {
      ;({ MongoClient } = require("mongodb"))
    } catch {
      throw new Error("Package 'mongodb' is required for MongoDB auth state but not installed. Please install it using 'npm install mongodb'.")
    }

    ownedClient = new MongoClient(mongoUrl)
    try {
      await ownedClient.connect()
      const sessionName = process.env.SESSION_NAME || "freezee-session"
      finalCollection = ownedClient.db("freezee-baileys").collection(sessionName)
    } catch (error) {
      await ownedClient.close().catch(() => {})
      throw error
    }
  }

  if (!finalCollection || typeof finalCollection.findOne !== "function" ||
      typeof finalCollection.updateOne !== "function" ||
      typeof finalCollection.deleteOne !== "function") {
    if (ownedClient) await ownedClient.close().catch(() => {})
    throw new TypeError("A valid MongoDB collection is required for auth state.")
  }

  const memoryCache = new Map()

  const writeData = async (data, id) => {
    const informationToStore = JSON.parse(
      JSON.stringify(data, generics_1.BufferJSON.replacer)
    )
    await finalCollection.updateOne(
      { _id: id },
      { $set: informationToStore },
      { upsert: true }
    )
    // Update the cache only after durable storage succeeds.
    memoryCache.set(id, data)
  }

  const readData = async (id) => {
    if (memoryCache.has(id)) return memoryCache.get(id)

    const doc = await finalCollection.findOne({ _id: id })
    if (!doc) return null

    const { _id, ...storedData } = doc
    const decoded = JSON.parse(
      JSON.stringify(storedData),
      generics_1.BufferJSON.reviver
    )
    memoryCache.set(id, decoded)
    return decoded
  }

  const removeData = async (id) => {
    await finalCollection.deleteOne({ _id: id })
    memoryCache.delete(id)
  }

  const creds = (await readData("creds")) || auth_utils_1.initAuthCreds()

  const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\  const creds = (await readData("creds")) || auth_utils_1.initAuthCreds()

  return {')
  const listDocuments = async (type) => {
    if (typeof finalCollection.find !== "function") {
      throw new Error("MongoDB collection must implement find() to enumerate auth records for Baileys v7 migrations.")
    }
    const prefix = `${type}-`
    const cursor = finalCollection.find({ _id: { $regex: `^${escapeRegex(prefix)}` } })
    const docs = typeof cursor.toArray === "function" ? await cursor.toArray() : await Array.fromAsync(cursor)
    // sender-key-memory shares the sender-key prefix; keep the namespaces distinct.
    return docs.filter(doc => typeof doc._id === "string" &&
      doc._id.startsWith(prefix) &&
      !(type === "sender-key" && doc._id.startsWith("sender-key-memory-")))
  }

  const decodeStoredValue = (doc) => {
    const { _id, ...storedData } = doc
    let value = JSON.parse(JSON.stringify(storedData), generics_1.BufferJSON.reviver)
    if (doc._id.startsWith("app-state-sync-key-") && value) {
      const codec = WAProto_1.proto.Message.AppStateSyncKeyData
      value = typeof codec.create === "function" ? codec.create(value) : codec.fromObject(value)
    }
    return value
  }

  return {
    collection: finalCollection,
    state: {
      creds,
      keys: {
        get: async (type, ids) => {
          const data = {}
          await Promise.all(ids.map(async (id) => {
            let value = await readData(`${type}-${id}`)
            if (type === "app-state-sync-key" && value) {
              const AppStateSyncKeyData = WAProto_1.proto.Message.AppStateSyncKeyData
              // Baileys v7 slim protobufs retain create(), not fromObject().
              value = typeof AppStateSyncKeyData.create === "function"
                ? AppStateSyncKeyData.create(value)
                : AppStateSyncKeyData.fromObject(value)
            }
            data[id] = value
          }))
          return data
        },
        set: async (data) => {
          const tasks = []
          for (const category of Object.keys(data)) {
            for (const id of Object.keys(data[category])) {
              const value = data[category][id]
              const key = `${category}-${id}`
              tasks.push(value ? writeData(value, key) : removeData(key))
            }
          }
          await Promise.all(tasks)
        },
        list: async function* (type) {
          const docs = await listDocuments(type)
          for (const doc of docs) {
            const id = doc._id.slice(`${type}-`.length)
            yield [id, decodeStoredValue(doc)]
          }
        },
        listIds: async function* (type) {
          const docs = await listDocuments(type)
          for (const doc of docs) {
            yield doc._id.slice(`${type}-`.length)
          }
        }
      }
    },
    saveCreds: () => writeData(creds, "creds"),
    // Only close clients created by this helper; caller-owned collections stay open.
    close: async () => {
      if (ownedClient) {
        const client = ownedClient
        ownedClient = undefined
        await client.close()
      }
    }
  }
}

module.exports = { useMongoFileAuthState }
