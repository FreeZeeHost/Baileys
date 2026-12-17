jest.mock('libsignal', () => ({
  ProtocolAddress: class ProtocolAddress {
    constructor(name, deviceId) {
      this.name = name
      this.deviceId = deviceId
    }
  }
}))

const { jidToSignalProtocolAddress } = require('../lib/Signal/jid-to-signal')

describe('JID to Signal address domains', () => {
  test.each([
    ['123@s.whatsapp.net', '123', 0],
    ['123:4@lid', '123_1', 4],
    ['123:4@hosted', '123_128', 4],
    ['123:4@hosted.lid', '123_129', 4],
    ['123_128@s.whatsapp.net', '123_128', 0]
  ])('maps %s into the correct Signal domain', (jid, name, deviceId) => {
    expect(jidToSignalProtocolAddress(jid)).toMatchObject({ name, deviceId })
  })
})
