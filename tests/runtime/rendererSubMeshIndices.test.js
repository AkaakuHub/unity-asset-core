import { describe, expect, test } from 'bun:test'
import {
    projectUnityRuntimeRendererMaterialSlots,
    projectUnityRuntimeRendererMeshVertexSpace,
    projectUnityRuntimeRendererSubMeshIndices,
} from '../../runtime/projectUnityRuntimeRendererSubMeshIndices.js'

describe('Unity renderer sub-mesh projection', () => {
    test('static batchの範囲をMaterial slot順へ投影する', () => {
        expect(
            projectUnityRuntimeRendererSubMeshIndices(
                { staticBatchInfo: { firstSubMesh: 7, subMeshCount: 2 } },
                2,
                10,
            ),
        ).toEqual([7, 8])
    })

    test('旧Unityのsubset indexをMaterial slot順へ投影する', () => {
        expect(
            projectUnityRuntimeRendererSubMeshIndices(
                { subsetIndices: [4, 1] },
                2,
                5,
            ),
        ).toEqual([4, 1])
    })

    test('batch指定がないrendererはMaterial slotと同じindexを使う', () => {
        expect(projectUnityRuntimeRendererSubMeshIndices({}, 3, 3)).toEqual([0, 1, 2])
    })

    test('Material slotがMesh sub-meshより多いときは末尾sub-meshを各Materialで描く', () => {
        expect(projectUnityRuntimeRendererSubMeshIndices({}, 2, 1)).toEqual([0, 0])
        expect(projectUnityRuntimeRendererSubMeshIndices({}, 4, 2)).toEqual([0, 1, 1, 1])
        expect(() => projectUnityRuntimeRendererSubMeshIndices({}, 1, 0)).toThrow(
            'Unity renderer Mesh has no sub-mesh for Material slots',
        )
    })

    test('null Material slotに対応するsub-meshを描画対象から外す', () => {
        const first = { fileID: 1, pathID: 10n }
        const third = { fileID: 0, pathID: 20n }

        expect(
            projectUnityRuntimeRendererMaterialSlots(
                {
                    materials: [first, { fileID: 0, pathID: 0n }, third],
                    subsetIndices: [4, 1, 3],
                },
                5,
            ),
        ).toEqual([
            { pointer: first, subMeshIndex: 4 },
            { pointer: third, subMeshIndex: 3 },
        ])
    })

    test('static batchの結合Mesh頂点をworld空間として投影する', () => {
        expect(
            projectUnityRuntimeRendererMeshVertexSpace({
                staticBatchInfo: { firstSubMesh: 7, subMeshCount: 2 },
            }),
        ).toBe('world')
        expect(projectUnityRuntimeRendererMeshVertexSpace({ subsetIndices: [4, 1] })).toBe(
            'world',
        )
        expect(projectUnityRuntimeRendererMeshVertexSpace({})).toBe('local')
    })

    test('Mesh範囲外のstatic batchを拒否する', () => {
        expect(() =>
            projectUnityRuntimeRendererSubMeshIndices(
                { staticBatchInfo: { firstSubMesh: 3, subMeshCount: 2 } },
                2,
                4,
            ),
        ).toThrow('Unity renderer sub-mesh selection exceeds Mesh sub-mesh count')
    })

    test('Material slot数と異なるstatic batchを拒否する', () => {
        expect(() =>
            projectUnityRuntimeRendererSubMeshIndices(
                { staticBatchInfo: { firstSubMesh: 0, subMeshCount: 2 } },
                1,
                2,
            ),
        ).toThrow('Unity renderer static batch range differs from Material slots')
    })
})
