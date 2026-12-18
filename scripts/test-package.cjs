const assert = require('node:assert/strict')

async function main() {
  const cjs = require('@freezeehost/baileys')
  assert.equal(typeof cjs.default, 'function', 'CJS default export')
  assert.equal(typeof cjs.makeFreeZeeSocket, 'function', 'CJS named socket export')
  assert.equal(typeof cjs.makeWASocket, 'function', 'CJS upstream socket export')
  assert.equal(cjs.makeConn, cjs.makeFreeZeeSocket, 'CJS compatibility alias')

  const esm = await import('@freezeehost/baileys')
  assert.equal(typeof esm.default, 'function', 'ESM default export')
  assert.equal(typeof esm.makeFreeZeeSocket, 'function', 'ESM named socket export')
  assert.equal(typeof esm.makeWASocket, 'function', 'ESM upstream socket export')
  assert.equal(esm.makeClient, esm.makeFreeZeeSocket, 'ESM compatibility alias')
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
