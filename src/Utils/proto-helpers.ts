import { Boom } from '@hapi/boom'

/**
 * Structural subset of the protobufjs runtime exposed by protococktail message types.
 * This keeps the helpers compatible with the bundled generated schemas without
 * introducing another protobuf runtime or maintaining duplicate schema definitions.
 */
export type ProtoMessageCodec<T extends object = Record<string, unknown>> = {
	encode(message: T): { finish(): Uint8Array }
	decode(data: Uint8Array): T
	verify(message: T): string | null
	fromObject(object: Record<string, unknown>): T
	toObject(message: T): Record<string, unknown>
}

/** Returns the generated protobuf validator's error, or null when the message is valid. */
export const verifyProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T
): string | null => codec.verify(message)

/** Throws a consistent client-input error when a generated protobuf validator rejects a message. */
export const assertProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T
): asserts message is T => {
	const error = verifyProtoMessage(codec, message)
	if (error) {
		throw new Boom(`invalid protobuf message: ${error}`, { statusCode: 400 })
	}
}

/** Validates and encodes a message using its existing protococktail-generated schema. */
export const encodeProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T
): Uint8Array => {
	assertProtoMessage(codec, message)
	return codec.encode(message).finish()
}

/** Decodes bytes with an existing generated schema and validates the decoded result. */
export const decodeProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	data: Uint8Array
): T => {
	if (!(data instanceof Uint8Array)) {
		throw new Boom('protobuf payload must be a Uint8Array', { statusCode: 400 })
	}

	let message: T
	try {
		message = codec.decode(data)
	} catch (error) {
		throw new Boom('failed to decode protobuf payload', { statusCode: 400, data: error })
	}

	assertProtoMessage(codec, message)
	return message
}

/** Converts a plain object through the generated schema's canonical field/enum conversion. */
export const fromProtoObject = <T extends object>(
	codec: ProtoMessageCodec<T>,
	object: Record<string, unknown>
): T => {
	if (!object || typeof object !== 'object' || Array.isArray(object)) {
		throw new Boom('protobuf input must be a plain object', { statusCode: 400 })
	}

	const message = codec.fromObject(object)
	assertProtoMessage(codec, message)
	return message
}

/** Converts a generated message to a plain object using protococktail's schema metadata. */
export const toProtoObject = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T
): Record<string, unknown> => {
	assertProtoMessage(codec, message)
	return codec.toObject(message)
}

/** Validates, encodes, decodes, and returns the canonical generated message. */
export const roundTripProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T
): T => decodeProtoMessage(codec, encodeProtoMessage(codec, message))
