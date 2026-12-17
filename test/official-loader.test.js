const official = require('../lib/official')

describe('official Baileys v7 bridge', () => {
  test('exposes an explicit async upstream loader without changing the legacy factory', () => {
    expect(typeof official.loadOfficialBaileys).toBe('function')
    expect(typeof official.makeOfficialWASocket).toBe('function')
    expect(official.default).toBe(official.makeOfficialWASocket)
  })
})
