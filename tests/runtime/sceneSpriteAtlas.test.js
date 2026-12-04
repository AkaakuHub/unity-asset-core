import { expect, test } from 'bun:test'
import { resolveUnityRuntimeSpriteAtlasData } from '../../runtime/projectUnityRuntimeSprite.js'

test('resolves packed Sprite render data by atlas key', () => {
    const packed = { texture: { object: { name: 'atlas' } } }
    const sprite = {
        name: 'skill_window_happy',
        renderDataKey: { key: 'guid', value: 21_300_000 },
        renderData: { texture: { object: null } },
        spriteAtlas: {
            object: {
                renderDatas: [
                    {
                        renderDataKey: { key: 'guid', value: 21_300_000 },
                        spriteAtlasData: packed,
                    },
                ],
            },
        },
    }

    expect(resolveUnityRuntimeSpriteAtlasData(sprite)).toBe(packed)
})

test('does not replace direct Sprite render data', () => {
    const sprite = {
        renderData: { texture: { object: { name: 'direct' } } },
    }

    expect(resolveUnityRuntimeSpriteAtlasData(sprite)).toBeNull()
})
