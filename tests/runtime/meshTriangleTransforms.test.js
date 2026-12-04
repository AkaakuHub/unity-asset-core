import { describe, expect, test } from 'bun:test'
import { applyUnityRuntimeMeshTriangleTransforms } from '../../runtime/applyUnityRuntimeMeshTriangleTransforms.js'

describe('Unity runtime Mesh triangle transforms', () => {
    test('選択triangleの頂点だけを複製して全vertex属性とindexを更新する', () => {
        const tree = meshTree()
        const mesh = {
            className: 'Mesh',
            readTypeTreeObject: () => tree,
            writeTypeTreeObject: () => {},
        }
        applyUnityRuntimeMeshTriangleTransforms(
            [{ source: { name: 'mesh' }, manager: managerWith(-4n, mesh) }],
            [{
                sourceName: 'mesh',
                meshPathId: '-4',
                subMeshIndex: 0,
                triangleIndices: [0],
                transform: {
                    localPosition: { x: 10, y: 0, z: 0 },
                    localRotation: { x: 0, y: 0, z: 0, w: 1 },
                    localScale: { x: 2, y: 1, z: 1 },
                },
            }],
        )

        expect(tree.m_VertexData.m_VertexCount).toBe(7)
        expect(readIndices(tree)).toEqual([4, 5, 6, 0, 2, 3])
        expect(readPosition(tree, 0)).toEqual([0, 0, 0])
        expect(readPosition(tree, 4)).toEqual([10, 0, 0])
        expect(readPosition(tree, 5)).toEqual([12, 0, 0])
        expect(tree.m_SubMeshes[0].firstVertex).toBe(0)
        expect(tree.m_SubMeshes[0].vertexCount).toBe(7)
        expect(tree.m_LocalAABB.m_Center.x).toBe(6)
        expect(tree.m_LocalAABB.m_Extent.x).toBe(6)
    })

    test('同じtriangleへの複数transformを拒否する', () => {
        const operation = {
            sourceName: 'mesh',
            meshPathId: '4',
            subMeshIndex: 0,
            triangleIndices: [0],
            transform: identityTransform(),
        }
        expect(() => applyUnityRuntimeMeshTriangleTransforms(
            [{ source: { name: 'mesh' }, manager: managerWith(4n, meshObject(meshTree())) }],
            [operation, operation],
        )).toThrow('Unity Mesh transform triangle is duplicated')
    })

    test('正規化されていないrotationを拒否する', () => {
        const operation = {
            sourceName: 'mesh',
            meshPathId: '4',
            subMeshIndex: 0,
            triangleIndices: [0],
            transform: {
                ...identityTransform(),
                localRotation: { x: 0, y: 0, z: 0, w: 2 },
            },
        }
        expect(() => applyUnityRuntimeMeshTriangleTransforms([], [operation])).toThrow(
            'Unity Mesh transform rotation must be normalized',
        )
    })
})

function meshTree() {
    const vertexCount = 4
    const stride = 40
    const data = new Uint8Array(vertexCount * stride)
    const view = new DataView(data.buffer)
    const positions = [[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]]
    positions.forEach((position, vertex) => {
        const offset = vertex * stride
        position.forEach((value, axis) => view.setFloat32(offset + axis * 4, value, true))
        view.setFloat32(offset + 12, 0, true)
        view.setFloat32(offset + 16, 0, true)
        view.setFloat32(offset + 20, 1, true)
        view.setFloat32(offset + 24, 1, true)
        view.setFloat32(offset + 28, 0, true)
        view.setFloat32(offset + 32, 0, true)
        view.setFloat32(offset + 36, 1, true)
    })
    return {
        m_StreamData: { path: '' },
        m_VertexData: {
            m_VertexCount: vertexCount,
            m_Channels: [
                { stream: 0, offset: 0, format: 0, dimension: 3 },
                { stream: 0, offset: 12, format: 0, dimension: 3 },
                { stream: 0, offset: 24, format: 0, dimension: 4 },
            ],
            m_DataSize: data,
        },
        m_IndexFormat: 0,
        m_IndexBuffer: indices16([0, 1, 2, 0, 2, 3]),
        m_SubMeshes: [{ firstByte: 0, indexCount: 6, firstVertex: 0, vertexCount: 4 }],
        m_Shapes: { shapes: [], vertices: [] },
        m_LocalAABB: {},
    }
}

function readIndices(tree) {
    const view = new DataView(tree.m_IndexBuffer.buffer)
    return Array.from({ length: tree.m_SubMeshes[0].indexCount }, (_, index) =>
        view.getUint16(index * 2, true),
    )
}

function readPosition(tree, vertex) {
    const view = new DataView(tree.m_VertexData.m_DataSize.buffer)
    return [0, 1, 2].map((axis) => view.getFloat32(vertex * 40 + axis * 4, true))
}

function indices16(values) {
    const result = new Uint8Array(values.length * 2)
    const view = new DataView(result.buffer)
    values.forEach((value, index) => view.setUint16(index * 2, value, true))
    return result
}

function identityTransform() {
    return {
        localPosition: { x: 0, y: 0, z: 0 },
        localRotation: { x: 0, y: 0, z: 0, w: 1 },
        localScale: { x: 1, y: 1, z: 1 },
    }
}

function meshObject(tree) {
    return { className: 'Mesh', readTypeTreeObject: () => tree, writeTypeTreeObject: () => {} }
}

function managerWith(pathId, object) {
    return { getObjectInfoByPathId: (value) => (value === pathId ? object : null) }
}
