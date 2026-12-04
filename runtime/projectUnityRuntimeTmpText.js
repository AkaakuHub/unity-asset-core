const utf8 = new TextDecoder('utf-8', { fatal: true })

function align4(value) {
    return (value + 3) & ~3
}

function pointerAt(view, offset) {
    return {
        m_FileID: view.getInt32(offset, true),
        m_PathID: view.getBigInt64(offset + 4, true),
    }
}

function color32At(bytes, offset) {
    return [0, 1, 2, 3].map((delta) => bytes[offset + delta] / 255)
}

function booleanAt(bytes, offset, label) {
    const value = bytes[offset]
    if (value !== 0 && value !== 1) {
        throw new Error(`${label} is invalid`)
    }
    return value === 1
}

export function projectUnityRuntimeTmpText(fields) {
    if (!(fields instanceof Uint8Array) || fields.byteLength < 500) {
        throw new Error('Unity TMP text serialized fields are invalid')
    }
    const view = new DataView(fields.buffer, fields.byteOffset, fields.byteLength)
    const textByteLength = view.getUint32(88, true)
    const textStart = 92
    const textEnd = textStart + textByteLength
    const variableFieldsStart = align4(textEnd)
    if (textEnd > fields.byteLength || variableFieldsStart + 236 > fields.byteLength) {
        throw new Error('Unity TMP text serialized string is invalid')
    }
    const enabled = fields[12]
    if (enabled !== 0 && enabled !== 1) {
        throw new Error('Unity TMP text enabled is invalid')
    }
    return {
        enabled: enabled === 1,
        text: utf8.decode(fields.subarray(textStart, textEnd)),
        color: color32At(fields, variableFieldsStart + 188),
        fontAssetPointer: pointerAt(view, variableFieldsStart + 4),
        materialPointer: pointerAt(view, variableFieldsStart + 16),
        spriteAssetPointer: pointerAt(view, variableFieldsStart + 152),
        fontSize: view.getFloat32(variableFieldsStart + 192, true),
        fontSizeBase: view.getFloat32(variableFieldsStart + 196, true),
        enableAutoSizing: booleanAt(
            fields,
            variableFieldsStart + 204,
            'Unity TMP text auto sizing',
        ),
        fontSizeMin: view.getFloat32(variableFieldsStart + 208, true),
        fontSizeMax: view.getFloat32(variableFieldsStart + 212, true),
        horizontalAlignment: view.getInt32(variableFieldsStart + 220, true),
        verticalAlignment: view.getInt32(variableFieldsStart + 224, true),
        characterSpacing: view.getFloat32(variableFieldsStart + 232, true),
    }
}
