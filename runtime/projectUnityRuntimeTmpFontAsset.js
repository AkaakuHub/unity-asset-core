export function projectUnityRuntimeTmpFontAsset(fields) {
    if (hasStructuredFaceInfo(fields)) return projectFaceInfo(fields.m_FaceInfo)
    if (!(fields instanceof Uint8Array)) {
        throw new Error('Unity TMP font asset serialized fields are invalid')
    }
    let cursor = alignedStringEnd(fields, 28)
    cursor += 20
    cursor = alignedStringEnd(fields, cursor)
    cursor = alignedStringEnd(fields, cursor)
    cursor += 20
    cursor = alignedStringEnd(fields, cursor)
    cursor = alignedStringEnd(fields, cursor)
    if (cursor + 16 > fields.byteLength) {
        throw new Error('Unity TMP font asset face info is truncated')
    }
    const view = new DataView(fields.buffer, fields.byteOffset, fields.byteLength)
    return validateFaceInfo({
        pointSize: view.getInt32(cursor, true),
        scale: view.getFloat32(cursor + 4, true),
        ascentLine: view.getFloat32(cursor + 12, true),
    })
}

function hasStructuredFaceInfo(value) {
    return value && typeof value === 'object' && !(value instanceof Uint8Array) &&
        value.m_FaceInfo && typeof value.m_FaceInfo === 'object'
}

function projectFaceInfo(faceInfo) {
    return validateFaceInfo({
        pointSize: faceInfo.m_PointSize,
        scale: faceInfo.m_Scale,
        ascentLine: faceInfo.m_AscentLine,
    })
}

function validateFaceInfo(faceInfo) {
    if (
        !Number.isInteger(faceInfo.pointSize) || faceInfo.pointSize <= 0 ||
        !Number.isFinite(faceInfo.scale) || faceInfo.scale <= 0 ||
        !Number.isFinite(faceInfo.ascentLine) || faceInfo.ascentLine <= 0
    ) {
        throw new Error('Unity TMP font asset face info is invalid')
    }
    return faceInfo
}

function alignedStringEnd(bytes, offset) {
    if (!Number.isSafeInteger(offset) || offset < 0 || offset + 4 > bytes.byteLength) {
        throw new Error('Unity TMP font asset string is truncated')
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const size = view.getUint32(offset, true)
    const end = offset + 4 + size
    const alignedEnd = (end + 3) & ~3
    if (end > bytes.byteLength || alignedEnd > bytes.byteLength) {
        throw new Error('Unity TMP font asset string is truncated')
    }
    return alignedEnd
}
