"use strict"

const fs = require('fs')
const path = require('path')
const { spawnSync } = require('child_process')

const roots = ['lib', 'test', 'WAProto', 'scripts']
const extensions = new Set(['.js', '.mjs', '.cjs'])
const files = []

const walk = directory => {
  if (!fs.existsSync(directory)) return
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name)
    if (entry.isDirectory()) walk(fullPath)
    else if (entry.isFile() && extensions.has(path.extname(entry.name))) files.push(fullPath)
  }
}

for (const root of roots) walk(path.resolve(root))
for (const file of ['index.js', 'build-index.js', 'fix-paths.js']) {
  if (fs.existsSync(file)) files.push(path.resolve(file))
}

let failed = false
for (const file of files) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' })
  if (result.status !== 0) {
    failed = true
    process.stderr.write(`Syntax check failed: ${path.relative(process.cwd(), file)}\n`)
    process.stderr.write(result.stderr || result.stdout || '')
  }
}

if (failed) process.exitCode = 1
else process.stdout.write(`Syntax check passed for ${files.length} JavaScript files.\n`)
