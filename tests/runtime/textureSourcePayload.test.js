import { expect, test } from 'bun:test'
import { projectUnityRuntimeTexturePayload } from '../../runtime/decodeUnityRuntimeTexturePayloads.js'

test('Texture2Dの公式圧縮payloadを復号RGBAと独立して返す', async () => {
    const sourcePayload = new Uint8Array([1, 2, 3, 4])
    const texture = {
        pathID: 42n,
        name: 'Atlas',
        width: 1,
        height: 1,
        mipCount: 1,
        textureFormat: 'ASTC_RGB_6x6',
        colorSpace: 1,
        streamingMipmaps: false,
        data: sourcePayload,
        textureSettings: {
            filterMode: 1,
            anisotropicFiltering: 2,
            mipBias: 0,
            wrapU: 0,
            wrapV: 1,
            wrapW: 2,
        },
        reader: {
            classID: 28,
            assetFile: {
                name: 'CAB-texture',
                context: { options: { name: 'atlas.asset' } },
            },
        },
        decodeMipmaps: async () => [{ width: 1, height: 1, rgba: new Uint8Array([10, 20, 30, 255]) }],
    }

    const projected = await projectUnityRuntimeTexturePayload(texture)

    expect(projected.sourcePayload).toEqual({
        textureFormat: 'ASTC_RGB_6x6',
        bytes: sourcePayload,
    })
    expect(projected.sourcePayload.bytes).not.toBe(sourcePayload)
    expect(projected.texture.rgba).toEqual(new Uint8Array([10, 20, 30, 255]))
    expect(projected.texture.textureFormatId).toBe(50)
})
