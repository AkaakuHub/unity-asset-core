import { describe, expect, test } from 'bun:test'
import { applyUnityRuntimeMeshTriangleRemovals } from '../../runtime/applyUnityRuntimeMeshTriangleRemovals.js'

describe('Unity runtime Mesh triangle removals', () => {
    test('指定triangleだけを除外してsub-mesh index数を更新する', () => {
        const indexBuffer = indices16([0, 1, 2, 2, 3, 0, 4, 5, 6])
        const tree = {
            m_IndexFormat: 0,
            m_IndexBuffer: indexBuffer,
            m_SubMeshes: [{ firstByte: 0, indexCount: 9 }],
        }
        let writtenTree = null
        const mesh = {
            className: 'Mesh',
            readTypeTreeObject: () => tree,
            writeTypeTreeObject: (value) => {
                writtenTree = value
            },
        }

        applyUnityRuntimeMeshTriangleRemovals(
            [recordWithObject('mesh-source', -7n, mesh)],
            [
                {
                    sourceName: 'mesh-source',
                    meshPathId: '-7',
                    subMeshIndex: 0,
                    triangleIndices: [1],
                },
            ],
        )

        expect(writtenTree?.m_SubMeshes[0].indexCount).toBe(6)
        expect([...new Uint16Array(indexBuffer.buffer).subarray(0, 6)]).toEqual([
            0, 1, 2, 4, 5, 6,
        ])
    })

    test('昇順で一意ではないtriangle指定を拒否する', () => {
        expect(() =>
            applyUnityRuntimeMeshTriangleRemovals([], [
                {
                    sourceName: 'mesh-source',
                    meshPathId: '7',
                    subMeshIndex: 0,
                    triangleIndices: [1, 1],
                },
            ]),
        ).toThrow('Unity Mesh triangle removal indices are invalid')
    })
})

function indices16(values) {
    const result = new Uint8Array(values.length * 2)
    const view = new DataView(result.buffer)
    for (const [index, value] of values.entries()) view.setUint16(index * 2, value, true)
    return result
}

function recordWithObject(sourceName, pathId, object) {
    return {
        source: { name: sourceName },
        manager: { getObjectInfoByPathId: (value) => (value === pathId ? object : null) },
    }
}
