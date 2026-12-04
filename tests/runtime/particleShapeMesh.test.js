import { expect, test } from 'bun:test'
import { selectUnityRuntimeParticleShapeMeshReference } from '../../runtime/unityRuntimeParticleShapeMesh.js'

test.each([
    [6, 'm_Mesh', 'mesh'],
    [13, 'm_MeshRenderer', 'mesh-renderer'],
    [14, 'm_SkinnedMeshRenderer', 'skinned-mesh-renderer'],
])('selects ParticleSystem Shape type %i dependency', (type, propertyName, kind) => {
    const pointer = { m_FileID: 1, m_PathID: '42' }
    expect(
        selectUnityRuntimeParticleShapeMeshReference({
            type,
            [propertyName]: pointer,
        }),
    ).toEqual({ kind, pointer })
})

test('does not select a Mesh dependency for a non-Mesh Shape', () => {
    expect(selectUnityRuntimeParticleShapeMeshReference({ type: 0 })).toBeNull()
})
