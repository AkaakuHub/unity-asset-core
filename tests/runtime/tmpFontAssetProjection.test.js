import { expect, test } from 'bun:test'
import { projectUnityRuntimeTmpFontAsset } from '../../runtime/projectUnityRuntimeTmpFontAsset.js'

test('projects TMP font face from serialized fields', () => {
    const fields = new Uint8Array(160)
    let cursor = writeAlignedString(fields, 28, 'Font')
    cursor += 20
    cursor = writeAlignedString(fields, cursor, '1.1.0')
    cursor = writeAlignedString(fields, cursor, 'Source Font')
    cursor += 20
    cursor = writeAlignedString(fields, cursor, '')
    cursor = writeAlignedString(fields, cursor, '')
    const view = new DataView(fields.buffer)
    view.setInt32(cursor, 40, true)
    view.setFloat32(cursor + 4, 1, true)
    view.setFloat32(cursor + 12, 46.4, true)

    expect(projectUnityRuntimeTmpFontAsset(fields)).toEqual({
        pointSize: 40,
        scale: 1,
        ascentLine: expect.closeTo(46.4),
    })
})

test('projects TMP font face from structured fields', () => {
    expect(projectUnityRuntimeTmpFontAsset({
        m_FaceInfo: { m_PointSize: 48, m_Scale: 1, m_AscentLine: 42 },
    })).toEqual({ pointSize: 48, scale: 1, ascentLine: 42 })
})

function writeAlignedString(bytes, offset, value) {
    const encoded = new TextEncoder().encode(value)
    new DataView(bytes.buffer).setUint32(offset, encoded.byteLength, true)
    bytes.set(encoded, offset + 4)
    return (offset + 4 + encoded.byteLength + 3) & ~3
}
