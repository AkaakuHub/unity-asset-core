import { describe, expect, test } from 'bun:test'
import { Mesh } from '../../unityfs/classes/mesh.js'

const emptyPackedVector = { length: 0 }

describe('Unity compressed Mesh vector', () => {
    test('量子化誤差でXY長が1を超えたnormalとtangentを正規化する', () => {
        const mesh = Object.create(Mesh.prototype)
        mesh._version = [2022, 3, 62, 2]
        mesh.compressedMesh = {
            vertices: emptyPackedVector,
            uv: emptyPackedVector,
            normals: { length: 2, unpack: () => [0.8, 0.8] },
            normalSigns: { unpack: () => [1] },
            tangents: { length: 2, unpack: () => [0.8, 0.8] },
            tangentSigns: { unpack: () => [1, 1] },
            floatColors: emptyPackedVector,
            weights: emptyPackedVector,
            triangles: emptyPackedVector,
            colors: emptyPackedVector,
        }

        mesh.decompressMesh()

        const normal = mesh.normals[0]
        const tangent = mesh.tangents[0]
        expect(normal).toHaveLength(3)
        expect(tangent).toHaveLength(4)
        for (const vector of [normal, tangent]) {
            expect(vector[0]).toBeCloseTo(Math.SQRT1_2, 15)
            expect(vector[1]).toBeCloseTo(Math.SQRT1_2, 15)
            expect(vector[2]).toBe(0)
            expect(Math.hypot(...vector.slice(0, 3))).toBeCloseTo(1, 15)
        }
        expect(tangent[3]).toBe(1)
    })
})
