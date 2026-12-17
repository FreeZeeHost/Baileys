import type { AuthenticationState, SignalDataTypeMap } from '../Types'

export type MigrateAuthStateResult = {
    creds: { copied: boolean }
    counts: Partial<Record<keyof SignalDataTypeMap, number>>
    verified: boolean
    warnings: string[]
}

export type MigrateAuthStateOptions = {
    from: AuthenticationState
    to: AuthenticationState
    batchSize?: number
    skipExisting?: boolean
    verify?: boolean
    logger?: {
        info?: (obj: unknown, message: string) => void
        warn?: (message: string) => void
    }
}

/**
 * Copy key records and credentials into a destination auth store.
 * Call the destination adapter's saveCreds() before using it for a socket.
 */
export declare const migrateAuthState: (options: MigrateAuthStateOptions) => Promise<MigrateAuthStateResult>
