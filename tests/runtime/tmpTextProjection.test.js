import { expect, test } from 'bun:test'
import { projectUnityRuntimeTmpText } from '../../runtime/projectUnityRuntimeTmpText.js'

test('projects variable-length TextMeshProUGUI serialized fields', () => {
    const fields = new Uint8Array(520)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    const text = new TextEncoder().encode('スキル発動!!')
    view.setUint32(88, text.byteLength, true)
    fields.set(text, 92)
    const base = (92 + text.byteLength + 3) & ~3
    view.setInt32(base + 4, 2, true)
    view.setBigInt64(base + 8, 4294967297n, true)
    view.setInt32(base + 16, 4, true)
    view.setBigInt64(base + 20, 4n, true)
    view.setInt32(base + 152, 3, true)
    view.setBigInt64(base + 156, 4294967298n, true)
    fields.set([255, 128, 64, 255], base + 188)
    view.setFloat32(base + 192, 24, true)
    view.setFloat32(base + 196, 24, true)
    fields[base + 204] = 1
    view.setFloat32(base + 208, 18, true)
    view.setFloat32(base + 212, 30, true)
    view.setInt32(base + 220, 2, true)
    view.setInt32(base + 224, 512, true)
    view.setFloat32(base + 232, 1.5, true)

    expect(projectUnityRuntimeTmpText(fields)).toEqual({
        enabled: true,
        text: 'スキル発動!!',
        color: [1, 128 / 255, 64 / 255, 1],
        fontAssetPointer: { m_FileID: 2, m_PathID: 4294967297n },
        materialPointer: { m_FileID: 4, m_PathID: 4n },
        spriteAssetPointer: { m_FileID: 3, m_PathID: 4294967298n },
        fontSize: 24,
        fontSizeBase: 24,
        enableAutoSizing: true,
        fontSizeMin: 18,
        fontSizeMax: 30,
        horizontalAlignment: 2,
        verticalAlignment: 512,
        characterSpacing: 1.5,
    })
})
