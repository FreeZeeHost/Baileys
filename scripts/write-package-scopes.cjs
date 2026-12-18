const fs = require('node:fs')
const path = require('node:path')

for (const [directory, type] of [['esm', 'module'], ['cjs', 'commonjs']]) {
  const target = path.join(__dirname, '..', 'lib', directory, 'package.json')
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(target, JSON.stringify({ type }, null, 2) + '\\n')
}
