import { expect, test } from 'bun:test'
import {
    projectUnityRuntimeCanvasScaler,
    projectUnityRuntimeUiImage,
    projectUnityRuntimeUiRawImage,
    projectUnityRuntimeUiVerticalLayoutGroup,
} from '../../runtime/projectUnityRuntimeUi.js'

test('projects Unity UI Image serialized fields', () => {
    const fields = new Uint8Array(136)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    view.setInt32(32, 1, true)
    view.setBigInt64(36, 120n, true)
    writeColor(view, 44, [1, 0.25, 0.5, 0.75])
    view.setInt32(88, 2, true)
    view.setBigInt64(92, 17n, true)
    view.setInt32(100, 1, true)
    fields[104] = 1
    fields[108] = 1
    view.setInt32(112, 4, true)
    view.setFloat32(116, 0.5, true)
    fields[120] = 1
    view.setInt32(124, 2, true)
    fields[128] = 0
    view.setFloat32(132, 1, true)

    expect(projectUnityRuntimeUiImage(fields)).toEqual({
        kind: 'image',
        enabled: true,
        materialPointer: { m_FileID: 1, m_PathID: 120n },
        color: [1, 0.25, 0.5, 0.75],
        spritePointer: { m_FileID: 2, m_PathID: 17n },
        imageType: 1,
        preserveAspect: true,
        fillCenter: true,
        fillMethod: 4,
        fillAmount: 0.5,
        fillClockwise: true,
        fillOrigin: 2,
        useSpriteMesh: false,
        pixelsPerUnitMultiplier: 1,
    })
})

test('projects Unity UI RawImage serialized fields', () => {
    const fields = new Uint8Array(116)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    view.setInt32(32, 1, true)
    view.setBigInt64(36, 120n, true)
    writeColor(view, 44, [1, 0.75, 0.5, 0.25])
    view.setInt32(88, 2, true)
    view.setBigInt64(92, 340n, true)
    view.setFloat32(100, 0.1, true)
    view.setFloat32(104, 0.2, true)
    view.setFloat32(108, 0.7, true)
    view.setFloat32(112, 0.6, true)

    expect(projectUnityRuntimeUiRawImage(fields)).toEqual({
        kind: 'raw-image',
        enabled: true,
        color: [1, 0.75, 0.5, 0.25],
        materialPointer: { m_FileID: 1, m_PathID: 120n },
        texturePointer: { m_FileID: 2, m_PathID: 340n },
        uvRect: expect.arrayContaining([
            expect.closeTo(0.1),
            expect.closeTo(0.2),
            expect.closeTo(0.7),
            expect.closeTo(0.6),
        ]),
    })
})

test('projects Unity CanvasScaler serialized fields', () => {
    const fields = new Uint8Array(80)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    view.setInt32(32, 1, true)
    view.setFloat32(36, 100, true)
    view.setFloat32(40, 1, true)
    view.setFloat32(44, 1920, true)
    view.setFloat32(48, 1080, true)
    view.setInt32(52, 1, true)
    view.setFloat32(56, 0.5, true)
    view.setInt32(60, 3, true)
    view.setFloat32(64, 96, true)
    view.setFloat32(68, 96, true)
    view.setFloat32(72, 1, true)

    expect(projectUnityRuntimeCanvasScaler(fields)).toEqual({
        enabled: true,
        uiScaleMode: 1,
        referencePixelsPerUnit: 100,
        scaleFactor: 1,
        referenceResolution: [1920, 1080],
        screenMatchMode: 1,
        matchWidthOrHeight: 0.5,
        physicalUnit: 3,
        fallbackScreenDpi: 96,
        defaultSpriteDpi: 96,
        dynamicPixelsPerUnit: 1,
    })
})

test('projects Unity UI VerticalLayoutGroup serialized fields', () => {
    const fields = new Uint8Array(64)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    view.setInt32(32, 16, true)
    view.setInt32(36, 4, true)
    view.setInt32(40, 2, true)
    view.setInt32(44, 8, true)
    view.setInt32(48, 3, true)
    view.setFloat32(52, 4, true)
    fields[56] = 1
    fields[57] = 0
    fields[58] = 0
    fields[59] = 1
    fields[60] = 1
    fields[61] = 1
    fields[62] = 0

    expect(projectUnityRuntimeUiVerticalLayoutGroup(fields)).toEqual({
        enabled: true,
        padding: { left: 16, right: 4, top: 2, bottom: 8 },
        childAlignment: 3,
        spacing: 4,
        childForceExpandWidth: true,
        childForceExpandHeight: false,
        childControlWidth: false,
        childControlHeight: true,
        childScaleWidth: true,
        childScaleHeight: true,
        reverseArrangement: false,
    })
})

function writeColor(view, offset, color) {
    color.forEach((value, index) => view.setFloat32(offset + index * 4, value, true))
}
