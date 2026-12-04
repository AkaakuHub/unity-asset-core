import { describe, expect, test } from 'bun:test'
import { projectUnityRuntimeTexture3D } from '../../runtime/projectUnityRuntimeTexture.js'

describe('Unity runtime Texture3D', () => {
    test('ASTC sliceをx-y-z voxel順のRGBAへ復号する', async () => {
        const astcBlock = new Uint8Array([
            252, 253, 255, 255, 255, 255, 255, 255, 255, 255, 169, 169, 241, 241, 255, 255,
        ])
        const texture = {
            pathID: 42n,
            reader: {
                assetFile: {
                    name: 'CAB-texture3d',
                    context: { options: { name: 'volume.asset' } },
                },
            },
        }
        const projected = await projectUnityRuntimeTexture3D(texture, {
            m_Name: 'Volume',
            m_ColorSpace: 1,
            m_Format: 134,
            m_Width: 6,
            m_Height: 6,
            m_Depth: 2,
            m_MipCount: 1,
            m_TextureSettings: {
                m_FilterMode: 1,
                m_Aniso: 1,
                m_MipBias: 0,
                m_WrapU: 0,
                m_WrapV: 0,
                m_WrapW: 0,
            },
            'image data': new Uint8Array([...astcBlock, ...astcBlock]),
        })

        expect(projected.dimension).toBe('3d')
        expect(projected.depth).toBe(2)
        expect(projected.rgba).toHaveLength(6 * 6 * 2 * 4)
        for (let offset = 0; offset < projected.rgba.length; offset += 4) {
            expect(projected.rgba.slice(offset, offset + 4)).toEqual(
                new Uint8Array([255, 169, 241, 255]),
            )
        }
    })
})
