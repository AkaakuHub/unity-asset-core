const utf8 = new TextDecoder('utf-8', { fatal: true })

export function projectUnityRuntimeUiText(fields) {
    if (!(fields instanceof Uint8Array) || fields.byteLength < 148) {
        throw new Error('Unity UI Text serialized fields are invalid')
    }
    const view = new DataView(fields.buffer, fields.byteOffset, fields.byteLength)
    const textByteLength = view.getInt32(144, true)
    const textEnd = 148 + textByteLength
    if (textByteLength < 0 || textEnd > fields.byteLength) {
        throw new Error('Unity UI Text serialized string is invalid')
    }
    const enabled = booleanAt(fields, 12, 'Unity UI Text enabled')
    const bestFit = booleanAt(fields, 108, 'Unity UI Text best fit')
    const alignByGeometry = booleanAt(fields, 124, 'Unity UI Text geometry alignment')
    const richText = booleanAt(fields, 136, 'Unity UI Text rich text')
    const result = {
        enabled,
        text: utf8.decode(fields.subarray(148, textEnd)),
        color: [0, 4, 8, 12].map((delta) => view.getFloat32(44 + delta, true)),
        fontPointer: pointerAt(view, 88),
        fontSize: view.getInt32(100, true),
        fontStyle: view.getInt32(104, true),
        bestFit,
        minSize: view.getInt32(112, true),
        maxSize: view.getInt32(116, true),
        alignment: view.getInt32(120, true),
        alignByGeometry,
        horizontalOverflow: view.getInt32(128, true),
        verticalOverflow: view.getInt32(132, true),
        richText,
        lineSpacing: view.getFloat32(140, true),
    }
    if (
        result.fontSize <= 0 ||
        result.minSize < 0 ||
        result.maxSize < result.minSize ||
        result.alignment < 0 ||
        result.alignment > 8 ||
        ![0, 1].includes(result.horizontalOverflow) ||
        ![0, 1].includes(result.verticalOverflow) ||
        !Number.isFinite(result.lineSpacing) ||
        result.lineSpacing <= 0 ||
        result.color.some((channel) => !Number.isFinite(channel))
    ) {
        throw new Error('Unity UI Text presentation is invalid')
    }
    return result
}

function pointerAt(view, offset) {
    return {
        m_FileID: view.getInt32(offset, true),
        m_PathID: view.getBigInt64(offset + 4, true),
    }
}

function booleanAt(bytes, offset, label) {
    const value = bytes[offset]
    if (value !== 0 && value !== 1) throw new Error(`${label} is invalid`)
    return value === 1
}
