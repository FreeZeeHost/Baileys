const { LIDMappingStore } = require('../lib/Signal/lid-mapping')

const makeLogger = () => ({
  warn: jest.fn(),
  debug: jest.fn(),
  trace: jest.fn()
})

const makeKeys = () => ({
  get: jest.fn(async () => ({})),
  set: jest.fn().mockResolvedValue(undefined),
  transaction: jest.fn(async work => work())
})

describe('LID mapping persistence', () => {
  test('writes forward and reverse mappings in one durable batch', async () => {
    const keys = makeKeys()
    const store = new LIDMappingStore(keys, undefined, makeLogger())

    await store.storeLIDPNMappings([
      { lid: '111@lid', pn: '222@s.whatsapp.net' },
      { lid: '333@lid', pn: '444@s.whatsapp.net' }
    ])

    expect(keys.set).toHaveBeenCalledTimes(1)
    expect(keys.set).toHaveBeenCalledWith({
      'lid-mapping': {
        '222': '111',
        '111_reverse': '222',
        '444': '333',
        '333_reverse': '444'
      }
    })
  })


  test('supports hosted PN/LID mappings and v7 batch lookup methods', async () => {
    const keys = makeKeys()
    const store = new LIDMappingStore(keys, undefined, makeLogger())

    await store.storeLIDPNMapping({ lid: '111@hosted.lid', pn: '222@hosted' })

    expect(await store.getLIDForPN('222@hosted', { useUSync: false })).toBe('111@hosted.lid')
    expect(await store.getPNForLID('111@hosted.lid')).toBe('222@hosted')
    expect(await store.getLIDsForPNs(['222@hosted'], { useUSync: false }))
      .toEqual([{ lid: '111@hosted.lid', pn: '222@hosted' }])
    expect(await store.getPNsForLIDs(['111@hosted.lid']))
      .toEqual([{ lid: '111@hosted.lid', pn: '222@hosted' }])

    store.close()
  })

  test('does not publish an uncommitted mapping to the in-memory cache', async () => {
    const keys = makeKeys()
    keys.set.mockRejectedValueOnce(new Error('auth store unavailable'))
    const store = new LIDMappingStore(keys, undefined, makeLogger())

    await expect(store.storeLIDPNMappings([
      { lid: '111@lid', pn: '222@s.whatsapp.net' }
    ])).rejects.toThrow('auth store unavailable')

    expect(await store.getPNForLID('111@lid')).toBeNull()
  })
})
