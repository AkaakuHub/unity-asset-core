import { expect, test } from 'bun:test'
import { projectUnityRuntimeRectTransform } from '../../runtime/projectUnityRuntimeRectTransform.js'

test('projects stripped RectTransform layout into the common runtime node', () => {
    expect(projectUnityRuntimeRectTransform({
        m_AnchorMin: { x: 0.5, y: 0.5 },
        m_AnchorMax: { x: 1, y: 1 },
        m_AnchoredPosition: { x: -12, y: -24 },
        m_SizeDelta: { x: 160, y: 36 },
        m_Pivot: { x: 0.5, y: 0.5 },
    }, 'level2:7')).toEqual({
        anchorMin: [0.5, 0.5],
        anchorMax: [1, 1],
        anchoredPosition: [-12, -24],
        sizeDelta: [160, 36],
        pivot: [0.5, 0.5],
    })
})
