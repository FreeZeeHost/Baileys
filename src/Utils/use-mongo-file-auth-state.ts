import { MongoClient, type Collection, type Document } from 'mongodb'
import { proto } from 'protococktail'
import type { AuthenticationState, SignalDataSet, SignalDataType, SignalDataTypeMap } from '../Types'
import { initAuthCreds } from './auth-utils'
import { BufferJSON } from './generics'

export type MongoAuthOptions = {
  mongoUrl?: string
  dbName?: string
  collectionName?: string
}

type AuthDocument = Document & { _id: string; value: unknown }

const encode = (value: unknown) => JSON.parse(JSON.stringify(value, BufferJSON.replacer))
const decode = <T>(value: unknown): T => JSON.parse(JSON.stringify(value), BufferJSON.reviver) as T

/**
 * MongoDB-backed Baileys v7 auth state.
 * The caller owns a supplied collection; connections created here are closed with close().
 */
export const useMongoFileAuthState = async (
  suppliedCollection?: Collection<AuthDocument>,
  options: MongoAuthOptions = {}
) => {
  let client: MongoClient | undefined
  let collection = suppliedCollection

  if (!collection) {
    const mongoUrl = options.mongoUrl || process.env.MONGO_URL
    if (!mongoUrl) throw new Error('MongoDB collection or MONGO_URL must be provided.')

    client = new MongoClient(mongoUrl)
    await client.connect()
    const db = client.db(options.dbName || process.env.MONGO_DB || 'freezee-baileys')
    collection = db.collection<AuthDocument>(options.collectionName || process.env.SESSION_NAME || 'freezee-session')
  }

  const store = collection
  const creds = (await store.findOne({ _id: 'creds' }))?.value
    ? decode<AuthenticationState['creds']>((await store.findOne({ _id: 'creds' }))!.value)
    : initAuthCreds()

  const state: AuthenticationState = {
    creds,
    keys: {
      get: async <T extends SignalDataType>(type: T, ids: string[]) => {
        const docs = await store.find({ _id: { $in: ids.map(id => `${type}-${id}`) } }).toArray()
        const values: { [id: string]: SignalDataTypeMap[T] } = {}
        for (const doc of docs) {
          const id = doc._id.slice(type.length + 1)
          let value = decode<SignalDataTypeMap[T]>(doc.value)
          if (type === 'app-state-sync-key' && value) {
            value = proto.Message.AppStateSyncKeyData.fromObject(value as never) as SignalDataTypeMap[T]
          }
          values[id] = value
        }
        return values
      },
      set: async (data: SignalDataSet) => {
        const operations = []
        for (const type of Object.keys(data) as SignalDataType[]) {
          const entries = data[type]
          if (!entries) continue
          for (const [id, value] of Object.entries(entries)) {
            const _id = `${type}-${id}`
            if (value == null) {
              operations.push(store.deleteOne({ _id }))
            } else {
              operations.push(store.updateOne({ _id }, { $set: { value: encode(value) } }, { upsert: true }))
            }
          }
        }
        await Promise.all(operations)
      },
      clear: async () => { await store.deleteMany({ _id: { $ne: 'creds' } }) }
    }
  }

  return {
    state,
    collection: store,
    saveCreds: async () => {
      await store.updateOne({ _id: 'creds' }, { $set: { value: encode(state.creds) } }, { upsert: true })
    },
    close: async () => { await client?.close() }
  }
}
