import type { ILogger } from '../Utils/logger'
import type { SignalKeyStoreWithTransaction } from '../Types'

export type LIDMapping = {
    lid: string
    pn: string
}

export declare class LIDMappingStore {
    private readonly mappingCache
    private readonly keys
    private onWhatsAppFunc?
    constructor(
        keys: SignalKeyStoreWithTransaction,
        onWhatsAppFunc?: (...jids: string[]) => Promise<{
            jid: string
            exists: boolean
            lid: string
        }[] | undefined>,
        logger?: ILogger
    )
    storeLIDPNMapping(pair: LIDMapping): Promise<void>
    storeLIDPNMappings(pairs: LIDMapping[]): Promise<void>
    getLIDForPN(pn: string, options?: { useUSync?: boolean }): Promise<string | null>
    getLIDsForPNs(pns: string[], options?: { useUSync?: boolean }): Promise<LIDMapping[] | null>
    getPNForLID(lid: string): Promise<string | null>
    getPNsForLIDs(lids: string[]): Promise<LIDMapping[] | null>
    close(): void
}
