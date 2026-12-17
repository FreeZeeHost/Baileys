const {
  WAJIDDomains,
  getServerFromDomainType,
  jidDecode,
  isPnUser,
  isHostedPnUser,
  isLidUser,
  isHostedLidUser
} = require('../lib/WABinary/jid-utils')

describe('v7 JID domain compatibility', () => {
  test('decodes hosted PN and hosted LID domains', () => {
    expect(jidDecode('12345:2@hosted')).toMatchObject({
      user: '12345',
      device: 2,
      server: 'hosted',
      domainType: WAJIDDomains.HOSTED
    })
    expect(jidDecode('67890:3@hosted.lid')).toMatchObject({
      user: '67890',
      device: 3,
      server: 'hosted.lid',
      domainType: WAJIDDomains.HOSTED_LID
    })
  })

  test('exposes v7 PN and LID domain predicates', () => {
    expect(isPnUser('123@s.whatsapp.net')).toBe(true)
    expect(isHostedPnUser('123@hosted')).toBe(true)
    expect(isLidUser('456@lid')).toBe(true)
    expect(isHostedLidUser('456@hosted.lid')).toBe(true)
  })

  test('maps numeric domain types back to server names', () => {
    expect(getServerFromDomainType('s.whatsapp.net', WAJIDDomains.HOSTED)).toBe('hosted')
    expect(getServerFromDomainType('lid', WAJIDDomains.HOSTED_LID)).toBe('hosted.lid')
  })
})
