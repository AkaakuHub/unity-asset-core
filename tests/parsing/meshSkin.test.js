import { describe, expect, test } from 'bun:test'
import { Mesh } from '../../unityfs/classes/mesh.js'

describe('Unity Mesh skin', () => {
    test('2019以降のUInt16 bone indexを隣接成分と結合せず復号する', () => {
        const channels = Array.from({ length: 14 }, () => ({
            stream: 0,
            offset: 0,
            format: 0,
            dimension: 0,
        }))
        channels[12] = { stream: 0, offset: 0, format: 0, dimension: 4 }
        channels[13] = { stream: 0, offset: 16, format: 8, dimension: 4 }
        const data = new Uint8Array(24)
        const view = new DataView(data.buffer)
        ;[0.7, 0.17, 0.13, 0].forEach((value, index) =>
            view.setFloat32(index * 4, value, true),
        )
        ;[54, 53, 55, 0].forEach((value, index) =>
            view.setUint16(16 + index * 2, value, true),
        )
        const mesh = Object.create(Mesh.prototype)
        mesh._version = [2022, 3, 62, 2]
        mesh._endian = 'little'
        mesh.vertexData = {
            vertexCount: 1,
            channels,
            streams: [{ channelMask: (1 << 12) | (1 << 13), offset: 0, stride: 24 }],
            data,
        }

        mesh.processVertexData()

        expect(mesh.skin[0].boneIndex).toEqual([54, 53, 55, 0])
        expect(mesh.skin[0].weight).toEqual([0.699999988079071, 0.17000000178813934, 0.12999999523162842, 0])
    })

    test('weight channelを省略した単一bone indexをweight 1として復号する', () => {
        const channels = Array.from({ length: 14 }, () => ({
            stream: 0,
            offset: 0,
            format: 0,
            dimension: 0,
        }))
        channels[13] = { stream: 0, offset: 0, format: 6, dimension: 1 }
        const mesh = Object.create(Mesh.prototype)
        mesh._version = [2022, 3, 62, 2]
        mesh._endian = 'little'
        mesh.vertexData = {
            vertexCount: 2,
            channels,
            streams: [{ channelMask: 1 << 13, offset: 0, stride: 1 }],
            data: new Uint8Array([4, 8]),
        }

        mesh.processVertexData()

        expect(mesh.skin.map(({ boneIndex, weight }) => ({ boneIndex, weight }))).toEqual([
            { boneIndex: [4, 0, 0, 0], weight: [1, 0, 0, 0] },
            { boneIndex: [8, 0, 0, 0], weight: [1, 0, 0, 0] },
        ])
    })
})
