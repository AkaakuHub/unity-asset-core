const reservedBinaryViewKey = '$unityRuntimeBinaryView'
const reservedNumberKey = '$unityRuntimeNumber'
const reservedObjectKey = '$unityRuntimeObject'
const viewTypes = new Map([
    [Uint8Array, 'uint8'],
    [Int32Array, 'int32'],
    [Uint32Array, 'uint32'],
    [Float32Array, 'float32'],
])
const viewConstructors = new Map([
    ['uint8', Uint8Array],
    ['int32', Int32Array],
    ['uint32', Uint32Array],
    ['float32', Float32Array],
])

export function encodeUnityRuntimeSceneArtifact(scene) {
    const { manifest, chunks } = describeUnityRuntimeSceneArtifact(scene)
    const binary = new Uint8Array(manifest.binarySize)
    let offset = 0
    for (const bytes of chunks) {
        binary.set(bytes, offset)
        offset += bytes.byteLength
    }
    return { manifest, binary }
}

export function describeUnityRuntimeSceneArtifact(scene) {
    if (!scene || scene.kind !== 'unity-runtime-scene') {
        throw new TypeError('Unity runtime scene artifact requires a runtime scene')
    }
    const chunks = []
    let binarySize = 0
    const encode = (value) => {
        if (ArrayBuffer.isView(value)) {
            const type = viewTypes.get(value.constructor)
            if (!type) {
                throw new TypeError(`Unity runtime scene artifact view is unsupported: ${value.constructor.name}`)
            }
            const alignment = value.BYTES_PER_ELEMENT
            const alignedOffset = Math.ceil(binarySize / alignment) * alignment
            if (alignedOffset > binarySize) {
                chunks.push(new Uint8Array(alignedOffset - binarySize))
            }
            if (value.byteLength !== 0)
                chunks.push(new Uint8Array(value.buffer, value.byteOffset, value.byteLength))
            binarySize = alignedOffset + value.byteLength
            return {
                [reservedBinaryViewKey]: type,
                offset: alignedOffset,
                length: value.length,
            }
        }
        if (Array.isArray(value)) return value.map(encode)
        if (value && typeof value === 'object') {
            const entries = Object.entries(value).map(([key, entry]) => [key, encode(entry)])
            if (
                reservedBinaryViewKey in value ||
                reservedNumberKey in value ||
                reservedObjectKey in value
            ) {
                return { [reservedObjectKey]: entries }
            }
            return Object.fromEntries(entries)
        }
        if (typeof value === 'number' && (!Number.isFinite(value) || Object.is(value, -0))) {
            return { [reservedNumberKey]: encodeSpecialNumber(value) }
        }
        if (
            value === null ||
            typeof value === 'string' ||
            typeof value === 'boolean' ||
            (typeof value === 'number' && Number.isFinite(value))
        ) {
            return value
        }
        throw new TypeError(`Unity runtime scene artifact value is unsupported: ${typeof value}`)
    }
    const encodedScene = encode(scene)
    return {
        manifest: {
            formatVersion: 1,
            kind: 'unity-runtime-scene-artifact',
            binarySize,
            scene: encodedScene,
        },
        chunks,
    }
}

export function decodeUnityRuntimeSceneArtifact(manifest, binary, { reuseBinaryBuffer = false } = {}) {
    manifest = parseUnityRuntimeSceneArtifactManifest(manifest)
    if (
        !(binary instanceof Uint8Array) ||
        binary.byteLength !== manifest.binarySize ||
        (reuseBinaryBuffer &&
            (!(binary.buffer instanceof ArrayBuffer) ||
                binary.byteOffset !== 0 ||
                binary.byteLength !== binary.buffer.byteLength))
    ) {
        throw new Error('Unity runtime scene artifact identity is invalid')
    }
    let previousViewEnd = 0
    const decode = (value) => {
        if (Array.isArray(value)) return value.map(decode)
        if (value && typeof value === 'object') {
            if (reservedBinaryViewKey in value) {
                const view = decodeView(value, binary, reuseBinaryBuffer)
                if (reuseBinaryBuffer) {
                    if (view.byteOffset < previousViewEnd) {
                        throw new Error('Unity runtime scene artifact views overlap or are out of order')
                    }
                    previousViewEnd = view.byteOffset + view.byteLength
                }
                return view
            }
            if (reservedNumberKey in value) return decodeSpecialNumber(value)
            if (reservedObjectKey in value) {
                if (!Array.isArray(value[reservedObjectKey])) {
                    throw new Error('Unity runtime scene artifact escaped object is invalid')
                }
                return Object.fromEntries(
                    value[reservedObjectKey].map((entry) => {
                        if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== 'string') {
                            throw new Error('Unity runtime scene artifact object entry is invalid')
                        }
                        return [entry[0], decode(entry[1])]
                    }),
                )
            }
            return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, decode(entry)]))
        }
        if (
            value === null ||
            typeof value === 'string' ||
            typeof value === 'boolean' ||
            (typeof value === 'number' && Number.isFinite(value))
        ) {
            return value
        }
        throw new Error('Unity runtime scene artifact value is invalid')
    }
    const scene = decode(manifest.scene)
    if (!scene || scene.kind !== 'unity-runtime-scene') {
        throw new Error('Unity runtime scene artifact payload is invalid')
    }
    return scene
}

export function parseUnityRuntimeSceneArtifactManifest(manifest) {
    if (
        !manifest ||
        typeof manifest !== 'object' ||
        manifest.formatVersion !== 1 ||
        manifest.kind !== 'unity-runtime-scene-artifact' ||
        !Number.isSafeInteger(manifest.binarySize) ||
        manifest.binarySize < 0 ||
        !Object.hasOwn(manifest, 'scene')
    ) {
        throw new Error('Unity runtime scene artifact identity is invalid')
    }
    return manifest
}

function encodeSpecialNumber(value) {
    if (Number.isNaN(value)) return 'nan'
    if (value === Number.POSITIVE_INFINITY) return 'positive-infinity'
    if (value === Number.NEGATIVE_INFINITY) return 'negative-infinity'
    return 'negative-zero'
}

function decodeSpecialNumber(value) {
    if (Object.keys(value).length !== 1) {
        throw new Error('Unity runtime scene artifact number descriptor is invalid')
    }
    switch (value[reservedNumberKey]) {
        case 'nan':
            return Number.NaN
        case 'positive-infinity':
            return Number.POSITIVE_INFINITY
        case 'negative-infinity':
            return Number.NEGATIVE_INFINITY
        case 'negative-zero':
            return -0
        default:
            throw new Error('Unity runtime scene artifact number descriptor is invalid')
    }
}

function decodeView(value, binary, reuseBinaryBuffer) {
    const keys = Object.keys(value)
    if (
        keys.length !== 3 ||
        !keys.includes(reservedBinaryViewKey) ||
        !keys.includes('offset') ||
        !keys.includes('length')
    ) {
        throw new Error('Unity runtime scene artifact view descriptor is invalid')
    }
    const Constructor = viewConstructors.get(value[reservedBinaryViewKey])
    const bytesPerElement = Constructor?.BYTES_PER_ELEMENT
    if (
        !Constructor ||
        !Number.isSafeInteger(value.offset) ||
        value.offset < 0 ||
        value.offset % bytesPerElement !== 0 ||
        !Number.isSafeInteger(value.length) ||
        value.length < 0 ||
        value.offset + value.length * bytesPerElement > binary.byteLength
    ) {
        throw new Error('Unity runtime scene artifact view range is invalid')
    }
    if (reuseBinaryBuffer) return new Constructor(binary.buffer, value.offset, value.length)
    const bytes = binary.slice(value.offset, value.offset + value.length * bytesPerElement)
    return new Constructor(bytes.buffer)
}
