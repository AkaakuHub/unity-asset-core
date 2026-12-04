import { expect, test } from 'bun:test'
import { projectUnityRuntimeUiText } from '../../runtime/projectUnityRuntimeUiText.js'

test('projects UnityEngine.UI.Text serialized fields', () => {
    const text = new TextEncoder().encode('クリア条件')
    const fields = new Uint8Array(148 + text.byteLength)
    const view = new DataView(fields.buffer)
    fields[12] = 1
    for (const [index, value] of [1, 0.5, 0.25, 1].entries()) {
        view.setFloat32(44 + index * 4, value, true)
    }
    view.setInt32(88, 3, true)
    view.setBigInt64(92, 27n, true)
    view.setInt32(100, 26, true)
    view.setInt32(104, 0, true)
    fields[108] = 0
    view.setInt32(112, 0, true)
    view.setInt32(116, 300, true)
    view.setInt32(120, 3, true)
    fields[124] = 0
    view.setInt32(128, 0, true)
    view.setInt32(132, 0, true)
    fields[136] = 1
    view.setFloat32(140, 1, true)
    view.setInt32(144, text.byteLength, true)
    fields.set(text, 148)

    expect(projectUnityRuntimeUiText(fields)).toEqual({
        enabled: true,
        text: 'クリア条件',
        color: [1, 0.5, 0.25, 1],
        fontPointer: { m_FileID: 3, m_PathID: 27n },
        fontSize: 26,
        fontStyle: 0,
        bestFit: false,
        minSize: 0,
        maxSize: 300,
        alignment: 3,
        alignByGeometry: false,
        horizontalOverflow: 0,
        verticalOverflow: 0,
        richText: true,
        lineSpacing: 1,
    })
})
