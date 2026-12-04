function dataView(bytes, minimumByteLength, label) {
    if (!(bytes instanceof Uint8Array) || bytes.byteLength < minimumByteLength) {
        throw new Error(`${label} serialized fields are invalid`)
    }
    return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
}

function booleanAt(bytes, offset, label) {
    const value = bytes[offset]
    if (value !== 0 && value !== 1) {
        throw new Error(`${label} is invalid`)
    }
    return value === 1
}

function colorAt(view, offset) {
    return [0, 4, 8, 12].map((delta) => view.getFloat32(offset + delta, true))
}

function pointerAt(view, offset) {
    return {
        m_FileID: view.getInt32(offset, true),
        m_PathID: view.getBigInt64(offset + 4, true),
    }
}

export function projectUnityRuntimeUiImage(fields) {
    const view = dataView(fields, 136, 'Unity UI Image')
    return {
        kind: 'image',
        enabled: booleanAt(fields, 12, 'Unity UI Image enabled'),
        materialPointer: pointerAt(view, 32),
        color: colorAt(view, 44),
        spritePointer: pointerAt(view, 88),
        imageType: view.getInt32(100, true),
        preserveAspect: booleanAt(fields, 104, 'Unity UI Image preserve aspect'),
        fillCenter: booleanAt(fields, 108, 'Unity UI Image fill center'),
        fillMethod: view.getInt32(112, true),
        fillAmount: view.getFloat32(116, true),
        fillClockwise: booleanAt(fields, 120, 'Unity UI Image fill clockwise'),
        fillOrigin: view.getInt32(124, true),
        useSpriteMesh: booleanAt(fields, 128, 'Unity UI Image use sprite mesh'),
        pixelsPerUnitMultiplier: view.getFloat32(132, true),
    }
}

export function projectUnityRuntimeUiRawImage(fields) {
    const view = dataView(fields, 116, 'Unity UI RawImage')
    return {
        kind: 'raw-image',
        enabled: booleanAt(fields, 12, 'Unity UI RawImage enabled'),
        color: colorAt(view, 44),
        materialPointer: pointerAt(view, 32),
        texturePointer: pointerAt(view, 88),
        uvRect: [
            view.getFloat32(100, true),
            view.getFloat32(104, true),
            view.getFloat32(108, true),
            view.getFloat32(112, true),
        ],
    }
}

export function projectUnityRuntimeCanvasScaler(fields) {
    const view = dataView(fields, 80, 'Unity CanvasScaler')
    return {
        enabled: booleanAt(fields, 12, 'Unity CanvasScaler enabled'),
        uiScaleMode: view.getInt32(32, true),
        referencePixelsPerUnit: view.getFloat32(36, true),
        scaleFactor: view.getFloat32(40, true),
        referenceResolution: [
            view.getFloat32(44, true),
            view.getFloat32(48, true),
        ],
        screenMatchMode: view.getInt32(52, true),
        matchWidthOrHeight: view.getFloat32(56, true),
        physicalUnit: view.getInt32(60, true),
        fallbackScreenDpi: view.getFloat32(64, true),
        defaultSpriteDpi: view.getFloat32(68, true),
        dynamicPixelsPerUnit: view.getFloat32(72, true),
    }
}

export function projectUnityRuntimeUiVerticalLayoutGroup(fields) {
    const view = dataView(fields, 64, 'Unity UI VerticalLayoutGroup')
    return {
        enabled: booleanAt(fields, 12, 'Unity UI VerticalLayoutGroup enabled'),
        padding: {
            left: view.getInt32(32, true),
            right: view.getInt32(36, true),
            top: view.getInt32(40, true),
            bottom: view.getInt32(44, true),
        },
        childAlignment: view.getInt32(48, true),
        spacing: view.getFloat32(52, true),
        childForceExpandWidth: booleanAt(
            fields,
            56,
            'Unity UI VerticalLayoutGroup child force expand width',
        ),
        childForceExpandHeight: booleanAt(
            fields,
            57,
            'Unity UI VerticalLayoutGroup child force expand height',
        ),
        childControlWidth: booleanAt(
            fields,
            58,
            'Unity UI VerticalLayoutGroup child control width',
        ),
        childControlHeight: booleanAt(
            fields,
            59,
            'Unity UI VerticalLayoutGroup child control height',
        ),
        childScaleWidth: booleanAt(fields, 60, 'Unity UI VerticalLayoutGroup child scale width'),
        childScaleHeight: booleanAt(fields, 61, 'Unity UI VerticalLayoutGroup child scale height'),
        reverseArrangement: booleanAt(
            fields,
            62,
            'Unity UI VerticalLayoutGroup reverse arrangement',
        ),
    }
}
