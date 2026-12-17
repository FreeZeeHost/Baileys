import { AuthenticationState } from '../Types'

interface MongoAuthCursor {
    toArray(): Promise<Array<Record<string, any> & { _id: string }>>
}

interface MongoAuthCollection {
    findOne(filter: { _id: string }): Promise<Record<string, any> | null>
    find(filter: { _id: { $gte: string; $lt: string } }): MongoAuthCursor
    updateOne(filter: { _id: string }, update: { $set: Record<string, any> }, options: { upsert: true }): Promise<unknown>
    deleteOne(filter: { _id: string }): Promise<unknown>
}

export declare const useMongoFileAuthState: (collection?: MongoAuthCollection) => Promise<{
    collection: MongoAuthCollection
    state: AuthenticationState
    saveCreds: () => Promise<void>
    close: () => Promise<void>
}>
