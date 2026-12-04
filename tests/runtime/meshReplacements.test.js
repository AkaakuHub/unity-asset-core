import { describe, expect, test } from 'bun:test'
import { applyUnityRuntimeMeshReplacements } from '../../runtime/applyUnityRuntimeMeshReplacements.js'

describe('Unity runtime Mesh replacements', () => {
    test('Meshデータ・bind pose・renderer bone・Transformを同じ置換で更新する', () => {
        const targetMesh = writableObject('Mesh', meshTree('Target', 1))
        const sourceMesh = writableObject('Mesh', meshTree('Source', 9))
        const renderer = writableObject('SkinnedMeshRenderer', {
            m_Mesh: { m_FileID: 2, m_PathID: 10n },
            m_Bones: [{ m_FileID: 0, m_PathID: 20n }],
            m_RootBone: { m_FileID: 0, m_PathID: 20n },
        })
        const transform = writableObject('Transform', {
            m_LocalPosition: { x: 0, y: 0, z: 0 },
            m_LocalRotation: { x: 0, y: 0, z: 0, w: 1 },
            m_LocalScale: { x: 1, y: 1, z: 1 },
        })
        const gameObject = writableObject('GameObject', {
            m_Component: [
                { component: { m_FileID: 0, m_PathID: 30n } },
                { component: { m_FileID: 0, m_PathID: 40n } },
            ],
        })
        const targetManager = managerWith(new Map([
            [10n, targetMesh],
            [30n, transform],
            [40n, renderer],
            [50n, gameObject],
        ]))
        const sourceManager = managerWith(new Map([[90n, sourceMesh]]))

        applyUnityRuntimeMeshReplacements(
            [
                { source: { name: 'target-mesh' }, manager: targetManager },
                { source: { name: 'target-renderer' }, manager: targetManager },
            ],
            [{ source: { name: 'donor' }, manager: sourceManager }],
            [replacement()],
        )

        expect(targetMesh.written.m_Name).toBe('Target')
        expect(targetMesh.written.m_VertexData.m_VertexCount).toBe(9)
        expect(targetMesh.written.m_BoneNameHashes).toEqual([44])
        expect(targetMesh.written.m_BindPose[0].e00).toBe(2)
        expect(renderer.written.m_Bones).toEqual([{ m_FileID: 3, m_PathID: 60n }])
        expect(renderer.written.m_RootBone).toEqual({ m_FileID: 3, m_PathID: 60n })
        expect(transform.written.m_LocalPosition).toEqual({ x: 1, y: 2, z: 3 })
    })

    test('rendererが対象Meshを参照していなければ拒否する', () => {
        const operation = replacement()
        const targetManager = managerWith(new Map([
            [10n, writableObject('Mesh', meshTree('Target', 1))],
            [30n, writableObject('Transform', {})],
            [40n, writableObject('SkinnedMeshRenderer', {
                m_Mesh: { m_FileID: 2, m_PathID: 11n },
                m_Bones: [{ m_FileID: 0, m_PathID: 20n }],
                m_RootBone: { m_FileID: 0, m_PathID: 20n },
            })],
            [50n, writableObject('GameObject', {
                m_Component: [
                    { component: { m_FileID: 0, m_PathID: 30n } },
                    { component: { m_FileID: 0, m_PathID: 40n } },
                ],
            })],
        ]))
        expect(() => applyUnityRuntimeMeshReplacements(
            [
                { source: { name: 'target-mesh' }, manager: targetManager },
                { source: { name: 'target-renderer' }, manager: targetManager },
            ],
            [{ source: { name: 'donor' }, manager: managerWith(new Map([[90n, writableObject('Mesh', meshTree('Source', 9))]])) }],
            [operation],
        )).toThrow('Unity renderer replacement Mesh differs')
    })
})

function replacement() {
    return {
        targetSourceName: 'target-mesh',
        targetMeshPathId: '10',
        targetRendererSourceName: 'target-renderer',
        targetRendererGameObjectPathId: '50',
        targetRendererComponentSlotIndex: 1,
        expectedTargetBoneCount: 1,
        targetLocalTransform: {
            localPosition: { x: 1, y: 2, z: 3 },
            localRotation: { x: 0, y: 0, z: 0, w: 1 },
            localScale: { x: 1, y: 1, z: 1 },
        },
        targetRootBone: { fileId: 3, pathId: '60' },
        targetBones: [{ fileId: 3, pathId: '60' }],
        targetBoneNameHashes: [44],
        targetBindPoses: [[2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 2, 0, 0, 0, 0, 1]],
        sourceName: 'donor',
        sourceMeshPathId: '90',
    }
}

function meshTree(name, vertexCount) {
    return {
        m_Name: name,
        m_StreamData: { path: '' },
        m_VertexData: {
            m_VertexCount: vertexCount,
            m_Channels: [{}],
            m_DataSize: new Uint8Array(1),
        },
        m_BindPose: [{
            e00: 1, e01: 0, e02: 0, e03: 0,
            e10: 0, e11: 1, e12: 0, e13: 0,
            e20: 0, e21: 0, e22: 1, e23: 0,
            e30: 0, e31: 0, e32: 0, e33: 1,
        }],
        m_BoneNameHashes: [1],
    }
}

function writableObject(className, tree) {
    return {
        className,
        written: null,
        readTypeTreeObject: () => tree,
        writeTypeTreeObject(value) {
            this.written = value
        },
    }
}

function managerWith(objects) {
    return { getObjectInfoByPathId: (pathId) => objects.get(pathId) ?? null }
}
