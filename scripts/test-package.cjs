const assert = require('node:assert/strict')

async function main() {
  const cjs = require('@freezeehost/baileys')
  assert.equal(typeof cjs.default, 'function', 'CJS default export')
  assert.equal(typeof cjs.makeFreeZeeSocket, 'function', 'CJS named socket export')
  assert.equal(typeof cjs.makeWASocket, 'function', 'CJS upstream socket export')
  assert.equal(cjs.makeConn, cjs.makeFreeZeeSocket, 'CJS compatibility alias')
  assert.ok(cjs.proto, 'CJS protobuf export')
  assert.equal(typeof cjs.validateUsername, 'function', 'CJS username helper')
  assert.equal(cjs.MAX_STICKERS_PER_PACK, 60, 'CJS sticker pack limit')
  assert.equal(typeof cjs.parseScheduledMessageMeta, 'function', 'CJS scheduled-message helper')

  const esm = await import('@freezeehost/baileys')
  assert.equal(typeof esm.default, 'function', 'ESM default export')
  assert.equal(typeof esm.makeFreeZeeSocket, 'function', 'ESM named socket export')
  assert.equal(typeof esm.makeWASocket, 'function', 'ESM upstream socket export')
  assert.equal(esm.makeClient, esm.makeFreeZeeSocket, 'ESM compatibility alias')
  assert.ok(esm.proto, 'ESM protobuf export')
  assert.equal(typeof esm.validateUsername, 'function', 'ESM username helper')
  assert.equal(esm.MAX_STICKERS_PER_PACK, 60, 'ESM sticker pack limit')
  assert.equal(typeof esm.parseScheduledMessageMeta, 'function', 'ESM scheduled-message helper')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
