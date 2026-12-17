"use strict"

Object.defineProperty(exports, "__esModule", { value: true })

const lru_cache_1 = require("lru-cache")
const WABinary_1 = require("../WABinary")

class LIDMappingStore {
	constructor(keys, onWhatsAppFunc, logger) {
		this.mappingCache = new lru_cache_1.LRUCache({
            ttl: 7 * 24 * 60 * 60 * 1000, // 7 days
            ttlAutopurge: true,
            updateAgeOnGet: true
        })
		this.keys = keys
		this.logger = logger
		this.onWhatsAppFunc = onWhatsAppFunc // needed to get LID from PN if not found
	}
	/**
     * Store LID-PN mapping - USER LEVEL
     */
    async storeLIDPNMappings(pairs) {
        // Validate inputs
        const pairMap = {}
        const logger = this.logger
        
        for (const { lid, pn } of pairs) {
            if (!(((WABinary_1.isLidUser(lid) || WABinary_1.isHostedLidUser(lid)) && (WABinary_1.isJidUser(pn) || WABinary_1.isHostedPnUser(pn))) || ((WABinary_1.isJidUser(lid) || WABinary_1.isHostedPnUser(lid)) && (WABinary_1.isLidUser(pn) || WABinary_1.isHostedLidUser(pn))))) {
                logger.warn(`Invalid LID-PN mapping: ${lid}, ${pn}`)
                continue
            }
            
            const [lidJid, pnJid] = (WABinary_1.isLidUser(lid) || WABinary_1.isHostedLidUser(lid)) ? [lid, pn] : [pn, lid]
            const lidDecoded = WABinary_1.jidDecode(lidJid)
            const pnDecoded = WABinary_1.jidDecode(pnJid)
            
            if (!lidDecoded || !pnDecoded) continue
            
            const pnUser = pnDecoded.user
            const lidUser = lidDecoded.user
            
            // Check if mapping already exists (cache first, then database)
            let existingLidUser = this.mappingCache.get(`pn:${pnUser}`)
            
            if (!existingLidUser) {
                // Cache miss - check database
                const stored = await this.keys.get('lid-mapping', [pnUser])
                
                existingLidUser = stored[pnUser]
                
                if (existingLidUser) {
                    // Update cache with database value
                    this.mappingCache.set(`pn:${pnUser}`, existingLidUser)
                    this.mappingCache.set(`lid:${existingLidUser}`, pnUser)
                }
            }
            
            if (existingLidUser === lidUser) {
                logger.debug({ pnUser, lidUser }, 'LID mapping already exists, skipping')
                continue
            }
            
            pairMap[pnUser] = lidUser
        }
        
        const batchData = {}
        for (const [pnUser, lidUser] of Object.entries(pairMap)) {
            batchData[pnUser] = lidUser
            batchData[`${lidUser}_reverse`] = pnUser
        }

        logger.trace({ pairMap }, `Storing ${Object.keys(pairMap).length} pn mappings`)

        if (Object.keys(batchData).length === 0) return

        // Commit all forward and reverse mappings together. Cache only after
        // the durable key-store write succeeds, so a failed write cannot make
        // the in-memory identity mapping disagree with persistent auth state.
        await this.keys.transaction(async () => {
            await this.keys.set({ 'lid-mapping': batchData })
        }, 'lid-mapping')

        for (const [pnUser, lidUser] of Object.entries(pairMap)) {
            this.mappingCache.set(`pn:${pnUser}`, lidUser)
            this.mappingCache.set(`lid:${lidUser}`, pnUser)
        }
    }
    async storeLIDPNMapping(pair) {
        return this.storeLIDPNMappings([pair])
    }

    async getLIDsForPNs(pns, options = {}) {
        const resolved = await Promise.all(pns.map(async pn => {
            const lid = await this.getLIDForPN(pn, options)
            return lid ? { lid, pn } : null
        }))
        const pairs = resolved.filter(Boolean)
        return pairs.length ? pairs : null
    }

    async getPNsForLIDs(lids) {
        const resolved = await Promise.all(lids.map(async lid => {
            const pn = await this.getPNForLID(lid)
            return pn ? { lid, pn } : null
        }))
        const pairs = resolved.filter(Boolean)
        return pairs.length ? pairs : null
    }

    close() {
        this.mappingCache.clear()
    }

    /**
     * Get LID for PN - Returns device-specific LID based on user mapping
     */
    async getLIDForPN(pn, options = {}) {
        if (!WABinary_1.isJidUser(pn) && !WABinary_1.isHostedPnUser(pn)) return null
        
        const logger = this.logger
        const decoded = WABinary_1.jidDecode(pn)
        
        if (!decoded) return null
        
        // Check cache first for PN → LID mapping
        const pnUser = decoded.user
        
        let lidUser = this.mappingCache.get(`pn:${pnUser}`)
        
        if (!lidUser) {
            // Cache miss - check database
            const stored = await this.keys.get('lid-mapping', [pnUser])
            
            lidUser = stored[pnUser]
            
            if (lidUser) {
                // Cache the database result
                this.mappingCache.set(`pn:${pnUser}`, lidUser)
            }
            
            else {
                // Not in database - try USync
                if (options.useUSync === false) return null
                logger.trace(`No LID mapping found for PN user ${pnUser}; getting from USync`)
                
                const { exists, lid } = (await this.onWhatsAppFunc?.(pn))?.[0] // this function already adds LIDs to mapping
                
                if (exists && lid) {
                    lidUser = WABinary_1.jidDecode(lid)?.user
                    
                    if (lidUser) {
                        // Cache the USync result
                        this.mappingCache.set(`pn:${pnUser}`, lidUser)
                    }
                }
                
                else {
                    return null
                }
            }
        }
        
        if (typeof lidUser !== 'string' || !lidUser) {
            logger.warn(`Invalid or empty LID user for PN ${pn}: lidUser = "${lidUser}"`)
            return null
        }
        
        // Push the PN device ID to the LID to maintain device separation
        const pnDevice = decoded.device !== undefined ? decoded.device : 0
        const lidServer = WABinary_1.isHostedPnUser(pn) ? 'hosted.lid' : 'lid'
        const deviceSpecificLid = `${lidUser}${pnDevice ? `:${pnDevice}` : ''}@${lidServer}`
        
        logger.trace(`getLIDForPN: ${pn} → ${deviceSpecificLid} (user mapping with device ${pnDevice})`)
        
        return deviceSpecificLid
    }
    /**
     * Get PN for LID - USER LEVEL with device construction
     */
     async getPNForLID(lid) {
        if (!WABinary_1.isLidUser(lid) && !WABinary_1.isHostedLidUser(lid)) return null
        
        const logger = this.logger
        const decoded = WABinary_1.jidDecode(lid)
        
        if (!decoded) return null
        
        // Check cache first for LID → PN mapping
        const lidUser = decoded.user
        
        let pnUser = this.mappingCache.get(`lid:${lidUser}`)
        
        if (!pnUser || typeof pnUser !== 'string') {
            // Cache miss - check database
            const stored = await this.keys.get('lid-mapping', [`${lidUser}_reverse`]);
            pnUser = stored[`${lidUser}_reverse`]
            
            if (!pnUser || typeof pnUser !== 'string') {
                logger.trace(`No reverse mapping found for LID user: ${lidUser}`)
                return null
            }
            
            this.mappingCache.set(`lid:${lidUser}`, pnUser)
        }
        
        // Construct device-specific PN JID
        const lidDevice = decoded.device !== undefined ? decoded.device : 0
        const pnServer = WABinary_1.isHostedLidUser(lid) ? 'hosted' : 's.whatsapp.net'
        const pnJid = `${pnUser}${lidDevice ? `:${lidDevice}` : ''}@${pnServer}`
        logger.trace(`Found reverse mapping: ${lid} → ${pnJid}`)
        
        return pnJid
    }
}

module.exports = {
  LIDMappingStore
}