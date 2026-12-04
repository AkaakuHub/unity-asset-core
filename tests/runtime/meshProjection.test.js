import { expect, test } from 'bun:test'
import { projectUnityRuntimeMesh } from '../../runtime/decodeUnityRuntimeScene.js'

test('Meshのserialized influence数を共通runtimeへ保持する', async () => {
    const mesh = {
        pathID: 7n,
        reader: {
            assetFile: {
                name: 'CAB-mesh',
                context: { options: { name: 'mesh-source' } },
            },
        },
        name: 'Body',
        use16BitIndices: true,
        process: async () => undefined,
        vertices: [[0, 0, 0]],
        normals: [],
        tangents: [],
        uv0: [],
        uv1: [],
        uv2: [],
        uv3: [[0.25, 0.75]],
        uv4: [],
        uv5: [],
        uv6: [],
        uv7: [[0.5, 1]],
        colors: [],
        subMeshes: [{ indexCount: 3 }],
        indices: [0, 0, 0],
        bindPose: [{ values: new Array(16).fill(0) }],
        boneNameHashes: [1],
        skin: [{ boneIndex: [0, 0, 0, 0], weight: [1, 0, 0, 0] }],
        vertexData: { channels: [...new Array(12).fill({ dimension: 0 }), { dimension: 0 }, { dimension: 1 }] },
        localAABB: { center: { x: 0, y: 0, z: 0 }, extent: { x: 0, y: 0, z: 0 } },
        shapes: { channels: [] },
    }

    const projected = await projectUnityRuntimeMesh(mesh)

    expect(projected.indexFormat).toBe('UInt16')
    expect(projected.uv3).toEqual(new Float32Array([0.25, 0.75]))
    expect(projected.uv7).toEqual(new Float32Array([0.5, 1]))
    expect(projected.skin).toMatchObject({
        kind: 'four-bones-per-vertex',
        influenceCounts: new Uint8Array([1]),
        boneIndices: new Uint32Array([0, 0, 0, 0]),
        boneWeights: new Float32Array([1, 0, 0, 0]),
    })
})
