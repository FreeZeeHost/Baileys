"use strict"

const ALL_TYPES = [
  'pre-key',
  'session',
  'sender-key',
  'sender-key-memory',
  'app-state-sync-key',
  'app-state-sync-version',
  'lid-mapping',
  'device-list',
  'tctoken',
  'identity-key',
  'message-secret'
]

const collectIds = async (state, type) => {
  const ids = new Set()
  if (state.keys.listIds) {
    for await (const id of state.keys.listIds(type)) ids.add(id)
    return ids
  }
  if (state.keys.list) {
    for await (const [id] of state.keys.list(type)) ids.add(id)
    return ids
  }
  throw new Error(`Auth key store cannot enumerate IDs for ${type}`)
}

/**
 * Copy a legacy auth state into a destination store that supports the Baileys
 * v7 key model. The source is never mutated. Persist destination credentials
 * with its saveCreds() callback before opening a socket with that destination.
 */
async function migrateAuthState({
  from,
  to,
  batchSize = 100,
  skipExisting = true,
  verify = true,
  logger
}) {
  if (!from?.keys?.list) {
    throw new Error('migrateAuthState: source store must implement list(type)')
  }
  if (!to?.keys?.set) {
    throw new Error('migrateAuthState: destination store must implement set(data)')
  }
  if (!Number.isInteger(batchSize) || batchSize < 1) {
    throw new RangeError('migrateAuthState: batchSize must be a positive integer')
  }

  const result = {
    creds: { copied: false },
    counts: {},
    verified: false,
    warnings: []
  }

  Object.assign(to.creds, from.creds)
  result.creds.copied = true

  for (const type of ALL_TYPES) {
    let existingIds = null
    if (skipExisting && to.keys.listIds) {
      try {
        existingIds = await collectIds(to, type)
      } catch (error) {
        result.warnings.push(`could not enumerate destination ${type} IDs: ${String(error)}`)
      }
    }

    let batch = {}
    let batchCount = 0
    let copied = 0
    const flush = async () => {
      if (!batchCount) return
      await to.keys.set({ [type]: batch })
      copied += batchCount
      batch = {}
      batchCount = 0
    }

    const iterator = from.keys.list(type)[Symbol.asyncIterator]()
    while (true) {
      let next
      try {
        next = await iterator.next()
      } catch (error) {
        result.warnings.push(`failed to enumerate source ${type}: ${String(error)}`)
        break
      }
      if (next.done) break
      const [id, value] = next.value
      if (existingIds?.has(id)) continue
      batch[id] = value
      batchCount += 1
      if (batchCount >= batchSize) await flush()
    }

    // Destination write failures deliberately propagate to the caller.
    await flush()
    result.counts[type] = copied
    logger?.info?.({ type, count: copied }, 'migrateAuthState: copied key type')
  }

  if (verify) {
    let verified = true
    for (const type of ALL_TYPES) {
      let sourceIds
      let destinationIds
      try {
        sourceIds = await collectIds(from, type)
        destinationIds = await collectIds(to, type)
      } catch (error) {
        result.warnings.push(`verification unavailable for ${type}: ${String(error)}`)
        verified = false
        continue
      }

      for (const id of sourceIds) {
        if (!destinationIds.has(id)) {
          result.warnings.push(`destination missing ${type}:${id}`)
          verified = false
        }
      }
      for (const id of destinationIds) {
        if (!sourceIds.has(id)) {
          result.warnings.push(`destination has unexpected ${type}:${id}`)
          verified = false
        }
      }
    }
    result.verified = verified
  }

  logger?.info?.(
    { counts: result.counts, verified: result.verified, warnings: result.warnings.length },
    'migrateAuthState: complete'
  )
  return result
}

module.exports = { migrateAuthState }
