import { expect, test } from 'bun:test'
import { projectUnityRuntimeSpriteRenderer } from '../../runtime/projectUnityRuntimeSpriteRenderer.js'

test('SpriteRenderer TypeTreeを共通runtime描画設定へ投影する', () => {
    expect(projectUnityRuntimeSpriteRenderer({
        m_Color: { r: 1, g: 0.5, b: 0.25, a: 0.75 },
        m_FlipX: 0,
        m_FlipY: 1,
        m_DrawMode: 2,
        m_Size: { x: 3, y: 4 },
        m_SortingLayerID: 5,
        m_SortingOrder: 6,
        m_MaskInteraction: 1,
        m_SpriteSortPoint: 0,
    })).toEqual({
        color: [1, 0.5, 0.25, 0.75],
        flipX: false,
        flipY: true,
        drawMode: 2,
        size: [3, 4],
        sortingLayerId: 5,
        sortingOrder: 6,
        maskInteraction: 1,
        spriteSortPoint: 0,
    })
})
