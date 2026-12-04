import { expect, test } from 'bun:test'
import { resolveUnityRuntimeSpriteRenderData } from '../../runtime/projectUnityRuntimeSprite.js'

const texture = { reader: { classID: 28 }, pathID: 42 }
const directRenderData = {
    texture: { object: texture },
    textureRect: { x: 0, y: 0, width: 64, height: 64 },
    textureRectOffset: { x: 0, y: 0 },
}

test('単独Spriteの直接Texture2Dとrender dataを保持する', () => {
    expect(
        resolveUnityRuntimeSpriteRenderData({
            name: 'direct',
            renderData: directRenderData,
        }),
    ).toEqual({ texture, renderData: directRenderData })
})

test('atlasに格納されたSpriteは対応するrender dataとTexture2Dを読む', () => {
    const packedRenderData = {
        texture: { object: texture },
        textureRect: { x: 128, y: 32, width: 48, height: 56 },
        textureRectOffset: { x: 3, y: 5 },
    }
    expect(
        resolveUnityRuntimeSpriteRenderData({
            name: 'packed',
            renderData: { texture: { object: null } },
            renderDataKey: { key: 'sprite', value: 1 },
            spriteAtlas: {
                object: {
                    renderDatas: [
                        {
                            renderDataKey: { key: 'sprite', value: 1 },
                            spriteAtlasData: packedRenderData,
                        },
                    ],
                },
            },
        }),
    ).toEqual({ texture, renderData: packedRenderData })
})
