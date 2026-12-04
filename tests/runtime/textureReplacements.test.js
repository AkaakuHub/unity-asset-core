import { describe, expect, test } from 'bun:test'
import { AssetManager } from '../../assetManager.js'
import { decodeTexture2D } from '../../decoders/drivers/Texture2DDecoder.js'
import { applyUnityRuntimeTextureReplacements } from '../../runtime/applyUnityRuntimeTextureReplacements.js'
import { LazyNodeFile } from '../../unityfs/bundleFile/index.js'

describe('Unity runtime Texture2D replacements', () => {
    test('対象streamだけをtop-left RGBAから直接置換する', async () => {
        const width = 6
        const height = 6
        const resource = new Uint8Array(24).fill(91)
        resource.set(new Uint8Array(16).fill(17), 4)
        const nodeFile = new LazyNodeFile(
            { offset: 0n, size: BigInt(resource.byteLength) },
            (offset, size) => resource.subarray(offset, offset + size),
        )
        const textureInfo = {
            pathID: 42n,
            className: 'Texture2D',
            readTypeTreeObject: () => ({
                m_Name: 'texture',
                m_Width: width,
                m_Height: height,
                m_TextureFormat: 50,
                m_MipCount: 1,
                m_StreamData: { path: 'archive:/CAB-test/CAB-test.resS', offset: 4n, size: 16 },
            }),
        }
        const manager = new AssetManager()
        manager.registerAssetFile({ targetPlatform: 'iOS', objects: [textureInfo] })
        manager.registerResourceFile('CAB-test.resS', nodeFile)
        const rgba = solidRgba(width, height, [255, 169, 241, 255])

        await applyUnityRuntimeTextureReplacements(
            [{ source: { name: 'ios' }, manager }],
            [{
                sourceName: 'ios',
                texturePathId: '42',
                expectedName: 'texture',
                expectedTargetPlatform: 9,
                width,
                height,
                mipCount: 1,
                rgba,
            }],
        )

        expect(nodeFile.data.slice(0, 4)).toEqual(new Uint8Array(4).fill(91))
        expect(nodeFile.data.slice(20)).toEqual(new Uint8Array(4).fill(91))
        const encoded = manager.resolveResource('CAB-test.resS', 4n, 16)
        expect(encoded).not.toEqual(new Uint8Array(16).fill(17))
        expect(await decodeTexture2D(encoded, width, height, 'ASTC_RGB_6x6')).toEqual(rgba)
    })

    test('選択platformと異なるsourceを拒否する', async () => {
        const manager = {
            primaryAssetFile: { targetPlatform: 'Android' },
            getObjectInfoByPathId: () => null,
        }

        await expect(
            applyUnityRuntimeTextureReplacements(
                [{ source: { name: 'ios' }, manager }],
                [{
                    sourceName: 'ios',
                    texturePathId: '42',
                    expectedName: 'texture',
                    expectedTargetPlatform: 9,
                    width: 6,
                    height: 6,
                    mipCount: 1,
                    rgba: solidRgba(6, 6, [0, 0, 0, 255]),
                }],
            ),
        ).rejects.toThrow('Unity Texture2D target platform differs: Android')
    })
})

function solidRgba(width, height, color) {
    const rgba = new Uint8Array(width * height * 4)
    for (let offset = 0; offset < rgba.byteLength; offset += 4) rgba.set(color, offset)
    return rgba
}
