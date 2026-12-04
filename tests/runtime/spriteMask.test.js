import { expect, test } from 'bun:test'
import { projectUnityRuntimeSpriteMask } from '../../runtime/projectUnityRuntimeSpriteMask.js'

test('SpriteMask TypeTreeを共通runtime描画設定へ投影する', () => {
    expect(projectUnityRuntimeSpriteMask({
        m_MaskAlphaCutoff: 0.25,
        m_IsCustomRangeActive: 1,
        m_FrontSortingLayerID: 2,
        m_FrontSortingOrder: -4,
        m_BackSortingLayerID: 3,
        m_BackSortingOrder: -7,
    })).toEqual({
        alphaCutoff: 0.25,
        isCustomRangeActive: true,
        frontSortingLayerId: 2,
        frontSortingOrder: -4,
        backSortingLayerId: 3,
        backSortingOrder: -7,
    })
})
