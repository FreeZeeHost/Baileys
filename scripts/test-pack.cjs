const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const root = path.resolve(__dirname, '..')
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'baileys-pack-smoke-'))
const fixture = fs.mkdtempSync(path.join(root, 'node_modules', '.baileys-pack-smoke-'))

function run(command, args, options = {}) {
  return execFileSync(command, args, {
    cwd: fixture,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'inherit'],
    ...options
  })
}

try {
  const packed = JSON.parse(run('npm', [
    'pack', '--json', '--ignore-scripts', '--pack-destination', tempRoot
  ], { cwd: root }))
  const tarball = path.join(tempRoot, packed[0].filename)
  const packageDir = path.join(fixture, 'node_modules', '@freezeehost', 'baileys')
  fs.mkdirSync(packageDir, { recursive: true })
  run('tar', ['-xzf', tarball, '-C', packageDir, '--strip-components=1'])

  const requiredFiles = [
    'package.json',
    'lib/esm/index.js',
    'lib/esm/index.d.ts',
    'lib/esm/package.json',
    'lib/cjs/index.js',
    'lib/cjs/index.d.ts',
    'lib/cjs/package.json',
    'lib/esm/WAProto.js',
    'lib/esm/WAProto.d.ts',
    'lib/cjs/WAProto.js',
    'lib/cjs/WAProto.d.ts'
  ]
  for (const file of requiredFiles) {
    assert.ok(fs.existsSync(path.join(packageDir, file)), `Packed package is missing ${file}`)
  }

  fs.writeFileSync(path.join(fixture, 'consumer.cjs'), `
    const assert = require('node:assert/strict')
    const baileys = require('@freezeehost/baileys')
    assert.equal(typeof baileys.default, 'function')
    assert.equal(typeof baileys.makeFreeZeeSocket, 'function')
    assert.equal(typeof baileys.makeWASocket, 'function')
    assert.equal(baileys.makeConn, baileys.makeFreeZeeSocket)
    assert.ok(require('@freezeehost/baileys/WAProto'))
  `)
  fs.writeFileSync(path.join(fixture, 'consumer.mjs'), `
    import assert from 'node:assert/strict'
    import makeSocket, { makeFreeZeeSocket, makeWASocket, makeClient } from '@freezeehost/baileys'
    import * as WAProto from '@freezeehost/baileys/WAProto'
    assert.equal(typeof makeSocket, 'function')
    assert.equal(typeof makeFreeZeeSocket, 'function')
    assert.equal(typeof makeWASocket, 'function')
    assert.equal(makeClient, makeFreeZeeSocket)
    assert.ok(WAProto)
  `)
  fs.writeFileSync(path.join(fixture, 'consumer.cts'), `
    import baileys = require('@freezeehost/baileys')
    const factory: typeof baileys.makeFreeZeeSocket = baileys.default
    const alias: typeof baileys.makeFreeZeeSocket = baileys.makeConn
    const upstream: typeof baileys.makeWASocket = baileys.makeWASocket
    void [factory, alias, upstream]
  `)
  fs.writeFileSync(path.join(fixture, 'consumer.mts'), `
    import makeSocket, { makeFreeZeeSocket, makeWASocket, makeClient, type WASocket } from '@freezeehost/baileys'
    const factory: typeof makeFreeZeeSocket = makeSocket
    const alias: typeof makeFreeZeeSocket = makeClient
    const upstream: typeof makeWASocket = makeWASocket
    const socketType: WASocket | undefined = undefined
    void [factory, alias, upstream, socketType]
  `)
  fs.writeFileSync(path.join(fixture, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2022',
      module: 'NodeNext',
      moduleResolution: 'NodeNext',
      strict: true,
      noEmit: true,
      skipLibCheck: true,
      types: ['node']
    },
    files: ['consumer.cts', 'consumer.mts']
  }, null, 2))

  run(process.execPath, ['consumer.cjs'])
  run(process.execPath, ['consumer.mjs'])
  run(path.join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.json'])

  console.log(`Packed install verified: ${requiredFiles.length} files; CJS, ESM, and TypeScript consumers passed`)
} finally {
  fs.rmSync(fixture, { recursive: true, force: true })
  fs.rmSync(tempRoot, { recursive: true, force: true })
}
