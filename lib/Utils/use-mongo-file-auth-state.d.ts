import { AuthenticationState } from '../Types'

interface MongoAuthCollection {
    findOne(filter: { _id: string }): Promise<Record<string, any> | null>
    updateOne(filter: { _id: string }, update: { $set: Record<string, any> }, options: { upsert: true }): Promise<unknown>
    deleteOne(filter: { _id: string }): Promise<unknown>
}

export declare const useMongoFileAuthState: (collection?: MongoAuthCollection) => Promise<{
    collection: MongoAuthCollection
    state: AuthenticationState
    saveCreds: () => Promise<void>
    close: () => Promise<void>
}>
