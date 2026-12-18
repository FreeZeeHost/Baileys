const assert = require('node:assert/strict')
const { getJidType, isJid, isJidUser } = require('@freezeehost/baileys')

for (const jid of [
  '123@s.whatsapp.net',
  '123:4@s.whatsapp.net',
  '123_1:4@lid',
  '123@hosted',
  '123@hosted.lid',
  '123-456@g.us',
  'status@broadcast',
  'channel-id@newsletter',
  '123@call',
  '16505361212@c.us'
]) assert.equal(isJid(jid), true, jid)

for (const jid of ['', 'missing-domain', '@s.whatsapp.net', 'a@@s.whatsapp.net', 'a b@s.whatsapp.net', 'a:x@s.whatsapp.net', 'a:NaN@s.whatsapp.net', 'a@unknown']) {
  assert.equal(isJid(jid), false, jid)
}

assert.equal(isJidUser('123@s.whatsapp.net'), true)
assert.equal(isJidUser('123@hosted.lid'), true)
assert.equal(isJidUser('123@g.us'), false)
assert.equal(getJidType('123@s.whatsapp.net'), 'user')
assert.equal(getJidType('123@g.us'), 'group')
assert.equal(getJidType('status@broadcast'), 'broadcast')
assert.equal(getJidType('123@newsletter'), 'newsletter')
assert.equal(getJidType('13135550002@c.us'), 'bot')
assert.equal(getJidType('123@call'), 'call')
assert.equal(getJidType('bad'), undefined)

console.log('JID helpers: ok')
