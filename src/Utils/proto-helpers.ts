import { Boom } from '@hapi/boom'

/**
 * Structural subset of the protobufjs runtime exposed by protococktail message types.
 * Runtime verification is optional because the current generated package omits verify().
 */
export type ProtoMessageCodec<T extends object = Record<string, unknown>> = {
	encode(message: T): { finish(): Uint8Array }
	decode(data: Uint8Array): T
	verify?: (message: T) => string | null
	fromObject(object: object): T
	toObject(message: T): object
}

/** Optional runtime validation supplied by an application when the codec has no verify(). */
export type ProtoMessageValidator<T> = (message: T) => string | null | undefined

/** Returns a validation error, or null when the codec/caller validator accepts the message. */
export const verifyProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T,
	validator?: ProtoMessageValidator<T>
): string | null => {
	if (validator) return validator(message) ?? null
	return codec.verify?.(message) ?? null
}

/** Throws a consistent client-input error when a codec or caller validator rejects a message. */
export const assertProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T,
	validator?: ProtoMessageValidator<T>
): void => {
	const error = verifyProtoMessage(codec, message, validator)
	if (error) {
		throw new Boom(`invalid protobuf message: ${error}`, { statusCode: 400 })
	}
}

/** Encodes a message, applying runtime validation when the codec or caller provides it. */
export const encodeProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T,
	validator?: ProtoMessageValidator<T>
): Uint8Array => {
	assertProtoMessage(codec, message, validator)
	return codec.encode(message).finish()
}

/** Decodes bytes and applies runtime validation when the codec or caller provides it. */
export const decodeProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	data: Uint8Array,
	validator?: ProtoMessageValidator<T>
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

	assertProtoMessage(codec, message, validator)
	return message
}

/** Converts a plain object through the generated schema's canonical field/enum conversion. */
export const fromProtoObject = <T extends object>(
	codec: ProtoMessageCodec<T>,
	object: object,
	validator?: ProtoMessageValidator<T>
): T => {
	if (!object || typeof object !== 'object' || Array.isArray(object)) {
		throw new Boom('protobuf input must be a plain object', { statusCode: 400 })
	}

	const message = codec.fromObject(object)
	assertProtoMessage(codec, message, validator)
	return message
}

/** Converts a generated message to a plain object using protococktail's schema metadata. */
export const toProtoObject = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T,
	validator?: ProtoMessageValidator<T>
): object => {
	assertProtoMessage(codec, message, validator)
	return codec.toObject(message)
}

/** Validates when possible, encodes, decodes, and returns the canonical generated message. */
export const roundTripProtoMessage = <T extends object>(
	codec: ProtoMessageCodec<T>,
	message: T,
	validator?: ProtoMessageValidator<T>
): T => decodeProtoMessage(codec, encodeProtoMessage(codec, message, validator), validator)
