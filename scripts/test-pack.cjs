const assert = require('node:assert/strict')
const { execFileSync } = require('node:child_process')

const output = execFileSync('npm', ['pack', '--dry-run', '--json', '--ignore-scripts'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit']
})
const [pack] = JSON.parse(output)
const files = new Set(pack.files.map((file) => file.path))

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
  assert.ok(files.has(file), `Packed package is missing ${file}`)
}

console.log(`Package contents verified: ${requiredFiles.length} required files, ${files.size} total files`)
