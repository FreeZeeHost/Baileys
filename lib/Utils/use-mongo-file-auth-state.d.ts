import { AuthenticationState } from '../Types'
import { Collection } from 'mongodb'

export declare const useMongoFileAuthState: (collection?: Collection) => Promise<{
    collection: Collection
    state: AuthenticationState
    saveCreds: () => Promise<void>
    close: () => Promise<void>
}>
