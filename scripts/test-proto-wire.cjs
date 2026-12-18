const assert = require('node:assert/strict')
const {
  boolField,
  bytesField,
  decodeVarint,
  encodeVarint,
  fixed32Field,
  fixed64Field,
  readFields,
  readProtoFields,
  stringField,
  varintField,
  zigZagDecode,
  zigZagEncode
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

const group = Buffer.from([0x0b, 0x10, 0x01, 0x0c]) // field 1 start-group, field 2 varint, field 1 end-group
assert.equal([...readProtoFields(group)][0].wireType, 3)
assert.throws(() => [...readProtoFields(Buffer.from([0x0c]))], /end-group/)
assert.throws(() => [...readProtoFields(Buffer.from([0x0b, 0x10, 0x01]))], /unterminated/)
assert.throws(() => [...readProtoFields(Buffer.from([0x0b, 0x13, 0x14, 0x0c, 0x0c]))], /mismatched/)

console.log('protobuf wire helpers: ok')
