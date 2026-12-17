"use strict"

const libsignal = require('libsignal')
const WABinary = require('../WABinary')

/**
 * Convert a WhatsApp JID into the corresponding libsignal address.
 * The domain type suffix distinguishes PN, LID, hosted PN and hosted LID
 * address spaces while preserving the device identifier.
 */
const jidToSignalProtocolAddress = (jid) => {
    const decoded = WABinary.jidDecode(jid)
    if (!decoded) {
        throw new Error(`Invalid JID for Signal address conversion: "${jid}"`)
    }

    const { user, device, domainType } = decoded
    if (!user) {
        throw new Error(`JID decoded but user is empty: "${jid}" -> domainType: ${domainType}, device: ${device}`)
    }

    const signalUser = domainType ? `${user}_${domainType}` : user
    return new libsignal.ProtocolAddress(signalUser, device || 0)
}

module.exports = { jidToSignalProtocolAddress }
