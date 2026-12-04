export function requiredObject(value, fields, label) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new TypeError(`Unity ${label} must be an object`)
    }
    const keys = Object.keys(value)
    if (keys.length !== fields.length || fields.some((field) => !Object.hasOwn(value, field))) {
        throw new Error(`Unity ${label} fields differ: ${keys.join(',')}`)
    }
    return value
}

export function requiredArray(value, label) {
    if (!Array.isArray(value)) throw new TypeError(`Unity ${label} must be an array`)
    return value
}

export function projectPPtr(value, label) {
    const pointer = requiredObject(value, ['m_FileID', 'm_PathID'], `${label} PPtr`)
    let pathId = pointer.m_PathID
    if (typeof pathId === 'string') {
        if (!/^(?:0|[1-9]\d*|-[1-9]\d*)$/.test(pathId)) {
            throw new TypeError(`Unity ${label} PathID must be a canonical signed decimal`)
        }
        pathId = BigInt(pathId)
    }
    if (typeof pathId !== 'bigint' && (!Number.isSafeInteger(pathId) || typeof pathId !== 'number')) {
        throw new TypeError(`Unity ${label} PathID must be an integer`)
    }
    if (BigInt(pathId) < -(1n << 63n) || BigInt(pathId) >= (1n << 63n)) {
        throw new RangeError(`Unity ${label} PathID exceeds signed 64 bits`)
    }
    return { fileId: pointer.m_FileID, pathId: String(pathId) }
}

export function projectVector3(value, label) {
    const vector = requiredObject(value, ['x', 'y', 'z'], label)
    return { x: vector.x, y: vector.y, z: vector.z }
}

export function projectVector4(value, label) {
    const vector = requiredObject(value, ['x', 'y', 'z', 'w'], label)
    return { x: vector.x, y: vector.y, z: vector.z, w: vector.w }
}

export function projectTransform(value, label) {
    const transform = requiredObject(value, ['t', 'q', 's'], label)
    return {
        translation: projectVector3(transform.t, `${label} translation`),
        rotation: projectVector4(transform.q, `${label} rotation`),
        scale: projectVector3(transform.s, `${label} scale`),
    }
}
