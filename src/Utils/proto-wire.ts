import { Boom } from '@hapi/boom'

/**
 * Protobuf wire-format primitives for fields not yet represented by protococktail.
 * These helpers deliberately operate on raw wire data; use `proto.*.encode/decode`
 * for message schemas already shipped by the generated protobuf package.
 */

const MAX_FIELD_NUMBER = 0x1fffffff
const MAX_VARINT_BYTES = 10

const assertFieldNumber = (field: number) => {
	if (!Number.isInteger(field) || field < 1 || field > MAX_FIELD_NUMBER) {
		throw new Boom(`invalid protobuf field number: ${field}`, { statusCode: 400 })
	}
}

const asBigInt = (value: number | bigint) => {
	if (typeof value === 'bigint') return value
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new Boom(`cannot encode ${value} as an unsigned protobuf varint`, { statusCode: 400 })
	}
	return BigInt(value)
}

export const encodeVarint = (value: number | bigint) => {
	let remaining = asBigInt(value)
	if (remaining > 0xffffffffffffffffn) throw new Boom('protobuf varint exceeds 64 bits', { statusCode: 400 })
	const bytes: number[] = []
	while (remaining > 0x7fn) {
		bytes.push(Number(remaining & 0x7fn) | 0x80)
		remaining >>= 7n
	}
	bytes.push(Number(remaining))
	return Buffer.from(bytes)
}

export const decodeVarint = (data: Uint8Array, offset = 0) => {
	if (!Number.isInteger(offset) || offset < 0 || offset > data.length) {
		throw new Boom('invalid protobuf varint offset', { statusCode: 400 })
	}

	let value = 0n
	let shift = 0n
	let position = offset
	for (let count = 0; count < MAX_VARINT_BYTES; count++) {
		if (position >= data.length) {
			throw new Boom('truncated varint in protobuf data', { statusCode: 400 })
		}
		const byte = data[position++]!
		if (count === MAX_VARINT_BYTES - 1 && (byte & 0xfe) !== 0) {
			throw new Boom('protobuf varint exceeds 64 bits', { statusCode: 400 })
		}
		value |= BigInt(byte & 0x7f) << shift
		if (!(byte & 0x80)) {
			return {
				value: value <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(value) : value,
				bytesRead: position - offset,
				offset: position
			}
		}
		shift += 7n
	}
	throw new Boom('invalid varint in protobuf data', { statusCode: 400 })
}

export const stringField = (field: number, value: string) => bytesField(field, Buffer.from(value, 'utf8'))

export const bytesField = (field: number, data: Uint8Array) => {
	assertFieldNumber(field)
	return Buffer.concat([encodeVarint((BigInt(field) << 3n) | 2n), encodeVarint(data.length), Buffer.from(data)])
}

export const varintField = (field: number, value: number | bigint) => {
	assertFieldNumber(field)
	return Buffer.concat([encodeVarint(BigInt(field) << 3n), encodeVarint(value)])
}

export const boolField = (field: number, value: boolean) => varintField(field, value ? 1 : 0)

export const fixed32Field = (field: number, value: number) => {
	assertFieldNumber(field)
	if (!Number.isInteger(value) || value < 0 || value > 0xffffffff) {
		throw new Boom(`invalid protobuf fixed32 value: ${value}`, { statusCode: 400 })
	}
	const data = Buffer.allocUnsafe(4)
	data.writeUInt32LE(value)
	return Buffer.concat([encodeVarint((BigInt(field) << 3n) | 5n), data])
}

export const fixed64Field = (field: number, value: bigint) => {
	assertFieldNumber(field)
	if (value < 0n || value > 0xffffffffffffffffn) {
		throw new Boom('invalid protobuf fixed64 value', { statusCode: 400 })
	}
	const data = Buffer.allocUnsafe(8)
	data.writeBigUInt64LE(value)
	return Buffer.concat([encodeVarint((BigInt(field) << 3n) | 1n), data])
}

export const zigZagEncode = (value: number | bigint) => {
	if (typeof value === 'number' && !Number.isSafeInteger(value)) {
		throw new Boom('zig-zag input must be a safe integer', { statusCode: 400 })
	}
	const n = typeof value === 'bigint' ? value : BigInt(value)
	return n >= 0n ? n << 1n : ((-n) << 1n) - 1n
}

export const zigZagDecode = (value: number | bigint) => {
	if ((typeof value === 'number' && (!Number.isSafeInteger(value) || value < 0)) || (typeof value === 'bigint' && value < 0n)) {
		throw new Boom('zig-zag encoded value must be a non-negative integer', { statusCode: 400 })
	}
	const n = typeof value === 'bigint' ? value : BigInt(value)
	const decoded = (n >> 1n) ^ -(n & 1n)
	return decoded >= BigInt(Number.MIN_SAFE_INTEGER) && decoded <= BigInt(Number.MAX_SAFE_INTEGER)
		? Number(decoded)
		: decoded
}

const assertInt32 = (value: number) => {
	if (!Number.isInteger(value) || value < -0x80000000 || value > 0x7fffffff) {
		throw new Boom(`invalid protobuf int32 value: ${value}`, { statusCode: 400 })
	}
}

const asInt64 = (value: number | bigint) => {
	if (typeof value === 'number' && !Number.isSafeInteger(value)) {
		throw new Boom('protobuf int64 number must be a safe integer; use bigint for larger values', { statusCode: 400 })
	}
	const result = typeof value === 'bigint' ? value : BigInt(value)
	if (result < -0x8000000000000000n || result > 0x7fffffffffffffffn) {
		throw new Boom('protobuf int64 value is out of range', { statusCode: 400 })
	}
	return result
}

export const int32Field = (field: number, value: number) => {
	assertInt32(value)
	assertFieldNumber(field)
	return Buffer.concat([encodeVarint(BigInt(field) << 3n), encodeVarint(BigInt.asUintN(64, BigInt(value)))])
}

export const int64Field = (field: number, value: number | bigint) => {
	assertFieldNumber(field)
	return Buffer.concat([encodeVarint(BigInt(field) << 3n), encodeVarint(BigInt.asUintN(64, asInt64(value)))])
}

export const sint32Field = (field: number, value: number) => {
	assertInt32(value)
	return varintField(field, zigZagEncode(value))
}

export const sint64Field = (field: number, value: number | bigint) => {
	return varintField(field, zigZagEncode(asInt64(value)))
}

export const decodeBool = (value: number | bigint) => value !== 0 && value !== 0n

export const decodeInt32 = (value: number | bigint) => {
	const decoded = BigInt.asIntN(32, typeof value === 'bigint' ? value : BigInt(value))
	return Number(decoded)
}

export const decodeInt64 = (value: number | bigint) => {
	const decoded = BigInt.asIntN(64, typeof value === 'bigint' ? value : BigInt(value))
	return decoded >= BigInt(Number.MIN_SAFE_INTEGER) && decoded <= BigInt(Number.MAX_SAFE_INTEGER)
		? Number(decoded)
		: decoded
}

export const decodeString = (value: Uint8Array) => Buffer.from(value).toString('utf8')

export const decodeFixed32 = (value: Uint8Array) => {
	if (value.byteLength !== 4) throw new Boom('protobuf fixed32 value must contain 4 bytes', { statusCode: 400 })
	return Buffer.from(value.buffer, value.byteOffset, value.byteLength).readUInt32LE(0)
}

export const decodeFixed64 = (value: Uint8Array) => {
	if (value.byteLength !== 8) throw new Boom('protobuf fixed64 value must contain 8 bytes', { statusCode: 400 })
	return Buffer.from(value.buffer, value.byteOffset, value.byteLength).readBigUInt64LE(0)
}

export type ProtoWireValue = number | bigint | Uint8Array
export type ProtoWireField = { field: number; wireType: 0 | 1 | 2 | 3 | 5; value: ProtoWireValue }

/** Reads all protobuf wire types, preserving fixed-width and group payload bytes. */
export function* readProtoFields(data: Uint8Array): Generator<ProtoWireField> {
	let position = 0
	const read = () => {
		const result = decodeVarint(data, position)
		position = result.offset
		return result.value
	}
	const skip = (length: number) => {
		if (!Number.isSafeInteger(length) || length < 0 || position + length > data.length) {
			throw new Boom('truncated field in protobuf data', { statusCode: 400 })
		}
		const start = position
		position += length
		return data.subarray(start, position)
	}
	const skipGroup = (groupField: number) => {
		const start = position
		const groupStack = [groupField]
		while (position < data.length && groupStack.length > 0) {
			const key = read()
			const keyBig = typeof key === 'bigint' ? key : BigInt(key)
			const field = Number(keyBig >> 3n)
			const wireType = Number(keyBig & 7n)
			if (field < 1 || field > MAX_FIELD_NUMBER) throw new Boom('invalid protobuf field number', { statusCode: 400 })
			if (wireType === 3) groupStack.push(field)
			else if (wireType === 4) {
				if (groupStack.pop() !== field) throw new Boom('mismatched protobuf end-group field', { statusCode: 400 })
			} else if (wireType === 0) read()
			else if (wireType === 1) skip(8)
			else if (wireType === 2) {
				const length = read()
				if (typeof length === 'bigint' || length > Number.MAX_SAFE_INTEGER) throw new Boom('protobuf field is too large', { statusCode: 400 })
				skip(length)
			} else if (wireType === 5) skip(4)
			else throw new Boom(`unsupported protobuf wire type ${wireType}`, { statusCode: 400 })
		}
		if (groupStack.length !== 0) throw new Boom('unterminated protobuf group', { statusCode: 400 })
		return data.subarray(start, position)
	}

	while (position < data.length) {
		const key = read()
		const keyBig = typeof key === 'bigint' ? key : BigInt(key)
		const field = Number(keyBig >> 3n)
		const wireType = Number(keyBig & 7n)
		if (field < 1 || field > MAX_FIELD_NUMBER) throw new Boom('invalid protobuf field number', { statusCode: 400 })
		switch (wireType) {
			case 0:
				yield { field, wireType, value: read() }
				break
			case 1:
				yield { field, wireType, value: skip(8) }
				break
			case 2: {
				const length = read()
				if (typeof length === 'bigint' || length > Number.MAX_SAFE_INTEGER) throw new Boom('protobuf field is too large', { statusCode: 400 })
				yield { field, wireType, value: skip(length) }
				break
			}
			case 3:
				yield { field, wireType, value: skipGroup(field) }
				break
			case 4:
				throw new Boom('unexpected protobuf end-group field', { statusCode: 400 })
			case 5:
				yield { field, wireType, value: skip(4) }
				break
			default:
				throw new Boom(`unsupported protobuf wire type ${wireType}`, { statusCode: 400 })
		}
	}
}

/**
 * Backwards-compatible reader used by existing group-history helpers.
 * It returns only varint and length-delimited fields, as the original API did.
 */
export type WireField = { field: number; wireType: 0 | 2; value: number | bigint | Uint8Array }

export function* readFields(data: Uint8Array): Generator<WireField> {
	for (const item of readProtoFields(data)) {
		if (item.wireType === 0 || item.wireType === 2) {
			yield item as WireField
		}
	}
}
