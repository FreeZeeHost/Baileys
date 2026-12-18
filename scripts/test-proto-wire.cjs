const assert = require('node:assert/strict')
const {
  proto,
  boolField,
  decodeBool,
  decodeFixed32,
  decodeFixed64,
  decodeInt32,
  decodeInt64,
  decodeString,
  bytesField,
  decodeVarint,
  encodeVarint,
  fixed32Field,
  fixed64Field,
  int32Field,
  int64Field,
  readFields,
  readProtoFields,
  stringField,
  sint32Field,
  sint64Field,
  varintField,
  zigZagDecode,
  zigZagEncode
} = require('@freezeehost/baileys')

const {
  assertProtoMessage,
  decodeProtoMessage,
  encodeProtoMessage,
  fromProtoObject,
  roundTripProtoMessage,
  toProtoObject,
  verifyProtoMessage
} = require('@freezeehost/baileys')

const varintCases = [0, 1, 127, 128, 300, Number.MAX_SAFE_INTEGER, 0n, 1n, 0xffffffffffffffffn]
for (const value of varintCases) {
  const encoded = encodeVarint(value)
  const decoded = decodeVarint(encoded)
  const expected = typeof value === 'bigint' && value <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(value)
    : value
  assert.equal(decoded.value, expected)
  assert.equal(decoded.bytesRead, encoded.length)
}
assert.throws(() => encodeVarint(-1), /varint/)
assert.throws(() => encodeVarint(0x10000000000000000n), /64 bits/)
assert.throws(() => zigZagDecode(-1), /non-negative/)
assert.throws(() => decodeVarint(Buffer.from([0x80])), /truncated/)
assert.throws(() => decodeVarint(Buffer.from([0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0x02])), /64 bits/)
assert.throws(() => decodeVarint(Buffer.from([0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x80, 0x00])), /64 bits|invalid/)

const encoded = Buffer.concat([
  varintField(1, 150),
  stringField(2, 'hello'),
  bytesField(3, Buffer.from([1, 2, 3])),
  boolField(4, true),
  fixed32Field(5, 0x12345678),
  fixed64Field(6, 0x0102030405060708n)
])
const fields = [...readProtoFields(encoded)]
assert.deepEqual(fields.map(field => [field.field, field.wireType]), [
  [1, 0], [2, 2], [3, 2], [4, 0], [5, 5], [6, 1]
])
assert.equal(fields[0].value, 150)
assert.equal(Buffer.from(fields[1].value).toString(), 'hello')
assert.equal(fields[3].value, 1)
assert.equal(Buffer.from(fields[4].value).readUInt32LE(), 0x12345678)
assert.equal(Buffer.from(fields[5].value).readBigUInt64LE(), 0x0102030405060708n)
assert.equal([...readFields(encoded)].length, 4, 'legacy reader retains its varint/length-delimited contract')

for (const value of [-1000, -1, 0, 1, 1000, -9007199254740991, 9007199254740991]) {
  assert.equal(zigZagDecode(zigZagEncode(value)), value)
}
assert.throws(() => bytesField(0, Buffer.alloc(0)), /field number/)

assert.throws(() => varintField(1, Number.MAX_SAFE_INTEGER + 1), /varint/)
for (const value of [-0x80000000, -1, 0, 1, 0x7fffffff]) {
  const field = [...readProtoFields(int32Field(10, value))][0]
  assert.equal(decodeInt32(field.value), value)
  const signedField = [...readProtoFields(sint32Field(11, value))][0]
  assert.equal(zigZagDecode(signedField.value), value)
}
for (const value of [-0x8000000000000000n, -1n, 0n, 1n, 0x7fffffffffffffffn]) {
  const field = [...readProtoFields(int64Field(12, value))][0]
  assert.equal(BigInt(decodeInt64(field.value)), value)
  const signedField = [...readProtoFields(sint64Field(13, value))][0]
  assert.equal(BigInt(zigZagDecode(signedField.value)), value)
}
assert.equal(decodeBool(1), true)
assert.equal(decodeBool(0n), false)
assert.equal(decodeString(Buffer.from('utf8')), 'utf8')
assert.equal(decodeFixed32(Buffer.from([0x78, 0x56, 0x34, 0x12])), 0x12345678)
assert.equal(decodeFixed64(Buffer.from([8, 7, 6, 5, 4, 3, 2, 1])), 0x0102030405060708n)
assert.throws(() => int32Field(1, 0x80000000), /int32/)
assert.throws(() => int64Field(1, 0x8000000000000000n), /int64/)


const group = Buffer.from([0x0b, 0x10, 0x01, 0x0c]) // field 1 start-group, field 2 varint, field 1 end-group
assert.equal([...readProtoFields(group)][0].wireType, 3)
assert.throws(() => [...readProtoFields(Buffer.from([0x0c]))], /end-group/)
assert.throws(() => [...readProtoFields(Buffer.from([0x0b, 0x10, 0x01]))], /unterminated/)
assert.throws(() => [...readProtoFields(Buffer.from([0x0b, 0x13, 0x1c, 0x0c]))], /mismatched/)

const protoMessage = { conversation: 'generated schema helper test' }
const protoBytes = encodeProtoMessage(proto.Message, protoMessage)
assert.equal(decodeProtoMessage(proto.Message, protoBytes).conversation, protoMessage.conversation)
assert.equal(roundTripProtoMessage(proto.Message, protoMessage).conversation, protoMessage.conversation)
assert.equal(fromProtoObject(proto.Message, protoMessage).conversation, protoMessage.conversation)
assert.equal(toProtoObject(proto.Message, protoMessage).conversation, protoMessage.conversation)
const invalidProtoMessage = { conversation: 123 }
const validateConversation = message => typeof message.conversation === 'string' ? null : 'conversation: string expected'
assert.equal(verifyProtoMessage(proto.Message, invalidProtoMessage), null, 'the bundled generated codec has no runtime verify() method')
assert.match(verifyProtoMessage(proto.Message, invalidProtoMessage, validateConversation), /conversation/)
assert.throws(() => assertProtoMessage(proto.Message, invalidProtoMessage, validateConversation), /invalid protobuf message/)
assert.throws(() => encodeProtoMessage(proto.Message, invalidProtoMessage, validateConversation), /invalid protobuf message/)
assert.throws(() => decodeProtoMessage(proto.Message, Buffer.from([0xff])), /decode|protobuf/i)

console.log('protobuf wire helpers: ok')
