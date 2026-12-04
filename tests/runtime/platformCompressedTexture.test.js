import { expect, test } from 'bun:test'
import { projectUnityRuntimeTexture } from '../../runtime/projectUnityRuntimeTexture.js'

for (const { kind, textureFormat, payloadField } of [
    {
        kind: 'astc-rgb-6x6',
        textureFormat: 'ASTC_RGB_6x6',
        payloadField: 'astcRgb6x6Payload',
    },
    {
        kind: 'astc-rgb-8x8',
        textureFormat: 'ASTC_RGB_8x8',
        payloadField: 'astcRgb8x8Payload',
    },
    {
        kind: 'etc2-rgba8',
        textureFormat: 'ETC2_RGBA8',
        payloadField: 'etc2Rgba8Payload',
    },
]) {
    test(`${kind} payload avoids RGBA decoding`, async () => {
        const bytes = new Uint8Array(16)
        let decoded = false
        const texture = {
            pathID: 42n,
            name: 'Texture',
            width: 1,
            height: 1,
            mipCount: 1,
            textureFormat,
            colorSpace: 1,
            streamingMipmaps: false,
            data: bytes,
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
                    context: { options: { name: 'texture.asset' } },
                },
            },
            async decodeMipmaps() {
                decoded = true
                throw new Error('compressed texture must not be expanded')
            },
        }

        const projected = await projectUnityRuntimeTexture(texture, {
            texturePayloadKind: 'native-compressed',
        })

        expect(decoded).toBe(false)
        expect(projected.rgba).toHaveLength(0)
        expect(projected.mipmaps).toHaveLength(0)
        expect(projected[payloadField]).toEqual(bytes)
    })
}
