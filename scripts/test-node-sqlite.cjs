const assert = require('node:assert/strict')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

async function main() {
  let DatabaseSync
  try {
    ;({ DatabaseSync } = require('node:sqlite'))
  } catch (error) {
    if (error && (error.code === 'ERR_UNKNOWN_BUILTIN_MODULE' || error.code === 'MODULE_NOT_FOUND')) {
      console.log('node:sqlite smoke test skipped: this Node.js version does not provide node:sqlite')
      return
    }
    throw error
  }

  assert.equal(typeof DatabaseSync, 'function', 'node:sqlite DatabaseSync export')

  const baileys = require('@freezeehost/baileys')
  const sqliteDir = fs.mkdtempSync(path.join(os.tmpdir(), 'baileys-node-sqlite-auth-'))
  const sqlitePath = path.join(sqliteDir, 'auth.sqlite')
  if (process.platform !== 'win32') fs.chmodSync(sqliteDir, 0o755)
  let authState

  try {
    authState = await baileys.useSqliteAuthState({ dbPath: sqlitePath, driver: 'node:sqlite' })
    authState.state.creds.registered = true
    await authState.saveCreds()
    await authState.state.keys.set({
      session: {
        'node-sqlite-roundtrip': {
          registrationId: 7,
          currentRatchet: { ephemeralKeyPair: { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) } }
        }
      }
    })

    assert.deepEqual(
      await authState.state.keys.get('session', ['node-sqlite-roundtrip']),
      {
        'node-sqlite-roundtrip': {
          registrationId: 7,
          currentRatchet: { ephemeralKeyPair: { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) } }
        }
      },
      'node:sqlite auth keys round-trip buffers'
    )

    if (process.platform !== 'win32') {
      assert.equal(fs.statSync(sqlitePath).mode & 0o777, 0o600, 'SQLite auth database is private on POSIX')
      for (const sidecar of [`${sqlitePath}-wal`, `${sqlitePath}-shm`]) {
        if (fs.existsSync(sidecar)) {
          assert.equal(fs.statSync(sidecar).mode & 0o777, 0o600, `SQLite auth sidecar ${path.basename(sidecar)} is private on POSIX`)
        }
      }
    }

    const ids = []
    for await (const id of authState.state.keys.listIds('session')) ids.push(id)
    assert.deepEqual(ids, ['node-sqlite-roundtrip'], 'node:sqlite key IDs can be listed')

    await assert.rejects(
      () => authState.state.keys.set({
        session: {
          'must-rollback': { registrationId: 8 },
          'serialization-error': { value: 1n }
        }
      }),
      /BigInt/,
      'node:sqlite transaction propagates serialization errors'
    )
    assert.deepEqual(
      await authState.state.keys.get('session', ['must-rollback']),
      {},
      'node:sqlite transaction rolls back writes after a later failure'
    )

    authState.close()
    authState = undefined

    authState = await baileys.useSqliteAuthState({ dbPath: sqlitePath, driver: 'node:sqlite' })
    assert.equal(authState.state.creds.registered, true, 'node:sqlite credentials persist after reopen')
    assert.deepEqual(
      await authState.state.keys.get('session', ['node-sqlite-roundtrip']),
      {
        'node-sqlite-roundtrip': {
          registrationId: 7,
          currentRatchet: { ephemeralKeyPair: { private: Buffer.from([1, 2]), public: Buffer.from([3, 4]) } }
        }
      },
      'node:sqlite keys persist after reopen'
    )

    console.log('node:sqlite auth smoke test passed')
  } finally {
    authState?.close()
    fs.rmSync(sqliteDir, { recursive: true, force: true })
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
