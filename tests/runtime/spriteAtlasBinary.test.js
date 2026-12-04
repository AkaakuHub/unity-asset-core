import { expect, test } from 'bun:test'
import { projectUnityRuntimeSpriteAtlasBinary } from '../../runtime/projectUnityRuntimeSpriteAtlasBinary.js'

test('stripped TMP SpriteAssetの保存binaryからfaceとglyphを投影する', () => {
    const fields = new Uint8Array(256)
    const view = new DataView(fields.buffer)
    writeString(fields, view, 28, 'atlas')
    writeString(fields, view, 60, '')
    writeString(fields, view, 68, '')
    writeString(fields, view, 72, '')
    view.setUint32(76, 48, true)
    view.setFloat32(80, 1, true)
    view.setUint32(84, 1000, true)
    view.setFloat32(88, 52, true)
    view.setFloat32(92, 42, true)

    const texturePointerOffset = 128
    view.setUint32(140, 1, true)
    view.setUint32(144, 2, true)
    view.setUint32(148, 65, true)
    view.setUint32(152, 7, true)
    view.setFloat32(156, 1, true)
    writeString(fields, view, 160, 'one')
    view.setUint32(172, 1, true)
    view.setUint32(176, 7, true)
    ;[12, 20, 1, 18, 14].forEach((value, index) =>
        view.setFloat32(180 + index * 4, value, true),
    )
    ;[4, 8, 12, 20].forEach((value, index) =>
        view.setUint32(200 + index * 4, value, true),
    )
    view.setFloat32(216, 1.5, true)

    expect(projectUnityRuntimeSpriteAtlasBinary(fields, texturePointerOffset)).toEqual({
        kind: 'unity-runtime-sprite-atlas',
        name: 'atlas',
        faceInfo: { pointSize: 48, scale: 1, ascentLine: 42 },
        glyphs: [
            {
                index: 7,
                name: 'one',
                unicode: 65,
                characterScale: 1,
                metrics: {
                    width: 12,
                    height: 20,
                    horizontalBearingX: 1,
                    horizontalBearingY: 18,
                    horizontalAdvance: 14,
                },
                glyphRect: { x: 4, y: 8, width: 12, height: 20 },
                glyphScale: 1.5,
            },
        ],
    })
})

function writeString(fields, view, offset, value) {
    const bytes = new TextEncoder().encode(value)
    view.setUint32(offset, bytes.byteLength, true)
    fields.set(bytes, offset + 4)
}
