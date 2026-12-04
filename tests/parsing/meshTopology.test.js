import { describe, expect, test } from 'bun:test'
import { Mesh } from '../../unityfs/classes/mesh.js'

describe('Unity Mesh topology', () => {
    test('subMeshのbase vertexを三角形indexへ適用する', () => {
        const mesh = Object.create(Mesh.prototype)
        mesh._version = [2022, 3, 62, 2]
        mesh.use16BitIndices = true
        mesh.indexBuffer = [0, 1, 2]
        mesh.subMeshes = [
            { firstByte: 0, indexCount: 3, topology: 'Triangles', baseVertex: 12 },
        ]

        mesh.getTriangles()

        expect(mesh.indices).toEqual([12, 13, 14])
    })

    test('Quadを共有対角線の2三角形へ変換する', () => {
        const mesh = Object.create(Mesh.prototype)
        mesh._version = [2022, 3, 62, 2]
        mesh.use16BitIndices = true
        mesh.indexBuffer = [0, 1, 2, 3]
        mesh.subMeshes = [
            { firstByte: 0, indexCount: 4, topology: 'Quads', baseVertex: 4 },
        ]

        mesh.getTriangles()

        expect(mesh.indices).toEqual([4, 5, 6, 4, 6, 7])
    })
})
