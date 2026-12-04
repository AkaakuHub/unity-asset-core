import { expect, test } from 'bun:test'
import { projectUnityRuntimeSpriteAtlas } from '../../runtime/projectUnityRuntimeSpriteAtlas.js'

test('TMP SpriteAssetのcharacterとglyphをtexture atlasへ投影する', () => {
    const texture = { name: 'sc_emoji_atlas', width: 2048, height: 1024 }
    const material = { name: 'TextMeshPro/Sprite' }
    const shader = { name: 'TextMeshPro/Sprite' }
    expect(
        projectUnityRuntimeSpriteAtlas(
            {
                m_Name: 'sc_emoji_sprite',
                m_FaceInfo: { m_PointSize: 0, m_Scale: 0, m_AscentLine: 0 },
                m_SpriteCharacterTable: [
                    {
                        m_GlyphIndex: 7,
                        m_Name: 'heart',
                        m_Unicode: 65534,
                        m_Scale: 1,
                    },
                ],
                m_SpriteGlyphTable: [
                    {
                        m_Index: 7,
                        m_Metrics: {
                            m_Width: 120,
                            m_Height: 120,
                            m_HorizontalBearingX: 0,
                            m_HorizontalBearingY: 90,
                            m_HorizontalAdvance: 132,
                        },
                        m_GlyphRect: {
                            m_X: 122,
                            m_Y: 854,
                            m_Width: 120,
                            m_Height: 120,
                        },
                        m_Scale: 1.5,
                    },
                ],
            },
            texture,
            material,
            shader,
        ),
    ).toEqual({
        kind: 'unity-runtime-sprite-atlas',
        name: 'sc_emoji_sprite',
        faceInfo: { pointSize: 0, scale: 0, ascentLine: 0 },
        glyphs: [
            {
                index: 7,
                name: 'heart',
                unicode: 65534,
                characterScale: 1,
                metrics: {
                    width: 120,
                    height: 120,
                    horizontalBearingX: 0,
                    horizontalBearingY: 90,
                    horizontalAdvance: 132,
                },
                glyphRect: { x: 122, y: 854, width: 120, height: 120 },
                glyphScale: 1.5,
            },
        ],
        texture,
        material,
        shader,
    })
})
