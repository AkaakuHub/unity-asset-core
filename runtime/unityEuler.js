export function writeUnityQuaternionFromEulerRadians(output, offset, x, y, z) {
    const halfX = x * 0.5
    const halfY = y * 0.5
    const halfZ = z * 0.5
    const sx = Math.sin(halfX)
    const cx = Math.cos(halfX)
    const sy = Math.sin(halfY)
    const cy = Math.cos(halfY)
    const sz = Math.sin(halfZ)
    const cz = Math.cos(halfZ)
    // UnityのZ-X-YはqY×qX×qZであり、Three.jsのEuler ZXYとは積と符号が異なる。
    output[offset] = sx * cy * cz + cx * sy * sz
    output[offset + 1] = cx * sy * cz - sx * cy * sz
    output[offset + 2] = cx * cy * sz - sx * sy * cz
    output[offset + 3] = cx * cy * cz + sx * sy * sz
}

export function unityQuaternionFromEulerDegrees([x, y, z]) {
    const quaternion = [0, 0, 0, 1]
    writeUnityQuaternionFromEulerRadians(
        quaternion,
        0,
        (x * Math.PI) / 180,
        (y * Math.PI) / 180,
        (z * Math.PI) / 180,
    )
    return quaternion
}

export function unityEulerDegreesFromQuaternion(quaternion) {
    const length = Math.hypot(...quaternion)
    if (!Number.isFinite(length) || length === 0) {
        throw new Error('Unity quaternion is invalid')
    }
    const [sourceX, sourceY, sourceZ, sourceW] = quaternion
    const x = sourceX / length
    const y = sourceY / length
    const z = sourceZ / length
    const w = sourceW / length
    const matrix00 = 1 - 2 * (y * y + z * z)
    const matrix02 = 2 * (x * z + y * w)
    const matrix10 = 2 * (x * y + z * w)
    const matrix11 = 1 - 2 * (x * x + z * z)
    const matrix12 = 2 * (y * z - x * w)
    const matrix20 = 2 * (x * z - y * w)
    const matrix22 = 1 - 2 * (x * x + y * y)
    const eulerX = Math.asin(Math.max(-1, Math.min(1, -matrix12)))
    const [eulerY, eulerZ] =
        Math.abs(matrix12) < 0.9999999
            ? [Math.atan2(matrix02, matrix22), Math.atan2(matrix10, matrix11)]
            : [Math.atan2(-matrix20, matrix00), 0]
    return [
        wrapDegrees((eulerX * 180) / Math.PI),
        wrapDegrees((eulerY * 180) / Math.PI),
        wrapDegrees((eulerZ * 180) / Math.PI),
    ]
}

function wrapDegrees(degrees) {
    return degrees - Math.floor(degrees / 360) * 360
}
