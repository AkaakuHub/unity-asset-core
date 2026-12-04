import { expect, test } from 'bun:test'
import '../../index.js'
import { projectUnityRuntimeStandaloneSprite } from '../../runtime/decodeUnityRuntimeSprite.js'

test('単独Spriteもsceneと同じtight meshとatlas UVを保持する', async () => {
    const vertexValues = new Float32Array([
        -0.25, -0.5, 0.125, 0.25,
        0.75, -0.5, 0.875, 0.25,
        0.25, 0.5, 0.625, 0.75,
    ])
    const texture = {
        pathID: 42n,
        reader: {
            classID: 28,
            assetFile: { name: 'CAB-sprite', context: { options: { name: 'sprite-source' } } },
        },
        name: 'sprite-atlas',
        width: 2,
        height: 2,
        mipCount: 1,
        textureFormat: 'RGBA32',
        colorSpace: 1,
        textureSettings: {
            filterMode: 1,
            anisotropicFiltering: 1,
            mipBias: 0,
            wrapU: 1,
            wrapV: 1,
            wrapW: 1,
        },
        streamingMipmaps: false,
        decodeMipmaps: async () => [{ width: 2, height: 2, rgba: new Uint8Array(16) }],
    }
    const sprite = {
        pathID: 7n,
        reader: {
            classID: 213,
            version: [2022, 3, 62],
            endian: 'little',
            assetFile: { name: 'CAB-sprite', context: { options: { name: 'sprite-source' } } },
        },
        name: 'world-sprite',
        rect: { x: 0, y: 0, width: 100, height: 100 },
        border: { x: 0, y: 0, z: 0, w: 0 },
        pivot: { x: 0.5, y: 0.5 },
        pixelsToUnits: 100,
        extrude: 1,
        renderData: {
            texture: { object: texture },
            textureRect: { x: 10, y: 20, width: 100, height: 100 },
            textureRectOffset: { x: 0, y: 0 },
            atlasRectOffset: { x: 0, y: 0 },
            settingsRaw: { packed: true, packingMode: 'Tight', packingRotation: 'None', meshType: 'Tight' },
            vertexData: {
                data: new Uint8Array(vertexValues.buffer),
                vertexCount: 3,
                streams: [{ offset: 0, stride: 16 }],
                channels: [
                    { stream: 0, offset: 0, format: 0, dimension: 2 },
                    ...Array.from({ length: 3 }, () => ({ dimension: 0 })),
                    { stream: 0, offset: 8, format: 0, dimension: 2 },
                ],
            },
            indexBuffer: new Uint8Array([0, 0, 1, 0, 2, 0]),
        },
    }

    const projected = await projectUnityRuntimeStandaloneSprite(sprite)

    expect(projected.positions).toEqual(new Float32Array([-0.25, -0.5, 0.75, -0.5, 0.25, 0.5]))
    expect(projected.indices).toEqual(new Uint32Array([0, 1, 2]))
    expect(projected.uv).toEqual(new Float32Array([0.125, 0.25, 0.875, 0.25, 0.625, 0.75]))
    expect(projected.textureRect).toEqual({ x: 10, y: 20, width: 100, height: 100 })
})
