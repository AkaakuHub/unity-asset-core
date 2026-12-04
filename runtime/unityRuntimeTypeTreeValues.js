export function requiredRecord(value, label) {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Unity ${label} is invalid`)
    }
    return value
}

export function finiteNumber(value, label) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new Error(`Unity ${label} is not finite`)
    }
    return Object.is(value, -0) ? 0 : value
}

export function integer(value, label) {
    const number = finiteNumber(value, label)
    if (!Number.isInteger(number)) {
        throw new Error(`Unity ${label} is not an integer`)
    }
    return number
}

export function boolean(value, label) {
    if (value === true || value === 1) return true
    if (value === false || value === 0) return false
    throw new Error(`Unity ${label} is not boolean`)
}

export function vector2(value, label) {
    const vector = requiredRecord(value, label)
    return [
        finiteNumber(vector.x, `${label}.x`),
        finiteNumber(vector.y, `${label}.y`),
    ]
}

export function color4(value, label) {
    const color = requiredRecord(value, label)
    return [
        finiteNumber(color.r, `${label}.r`),
        finiteNumber(color.g, `${label}.g`),
        finiteNumber(color.b, `${label}.b`),
        finiteNumber(color.a, `${label}.a`),
    ]
}
