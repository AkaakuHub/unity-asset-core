import { expect, test } from 'bun:test'
import {
    decodeUnityRuntimeSceneArtifact,
    encodeUnityRuntimeSceneArtifact,
    parseUnityRuntimeSceneArtifactManifest,
} from '../../runtime/artifact.js'

test('roundtrips runtime scene typed arrays without JSON expansion', () => {
    const scene = {
        kind: 'unity-runtime-scene',
        rootAssetName: 'sampleScene',
        meshes: [
            {
                positions: new Float32Array([1, 2, 3]),
                indices: new Uint32Array([2, 1, 0]),
            },
        ],
        serializedComponents: [
            {
                fields: new Uint8Array([4, 5, 6]),
                curveFrames: new Int32Array([-1]),
                specialNumbers: [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY, -0],
            },
        ],
    }
    const encoded = encodeUnityRuntimeSceneArtifact(scene)

    expect(encoded.binary.byteLength).toBe(32)
    expect(JSON.stringify(encoded.manifest)).not.toContain('[1,2,3]')
    expect(decodeUnityRuntimeSceneArtifact(encoded.manifest, encoded.binary)).toEqual(scene)
})

test('transfers an owned artifact buffer once while preserving each view', () => {
    const scene = {
        kind: 'unity-runtime-scene',
        mesh: {
            data: Uint8Array.of(7, 8, 9),
            positions: Float32Array.of(1.5, -2, 3),
            indices: Uint32Array.of(2, 0, 1),
        },
    }
    const { manifest, binary } = encodeUnityRuntimeSceneArtifact(scene)
    const decoded = decodeUnityRuntimeSceneArtifact(manifest, binary, { reuseBinaryBuffer: true })
    expect(decoded).toEqual(scene)
    expect(new Set(Object.values(decoded.mesh).map(view => view.buffer))).toEqual(new Set([binary.buffer]))
    expect(decoded.mesh.positions.byteOffset).toBe(4)
    expect(structuredClone(decoded, { transfer: [binary.buffer] })).toEqual(scene)
    expect(binary.byteLength).toBe(0)
})

test('refuses overlapping views when decoding into a shared artifact buffer', () => {
    const { manifest, binary } = encodeUnityRuntimeSceneArtifact({
        kind: 'unity-runtime-scene',
        first: Uint32Array.of(7),
        second: Uint32Array.of(8),
    })
    manifest.scene.second.offset = 0
    expect(() => decodeUnityRuntimeSceneArtifact(manifest, binary, { reuseBinaryBuffer: true })).toThrow(
        'Unity runtime scene artifact views overlap or are out of order',
    )
})

test('roundtrips runtime Texture pixels in the binary artifact', () => {
    const scene = {
        kind: 'unity-runtime-scene',
        rootAssetName: 'sampleScene',
        textures: [
            {
                kind: 'unity-runtime-texture',
                id: 'sharedassets5.assets:80',
                dimension: '2d',
                width: 2,
                height: 1,
                rgba: new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128]),
            },
        ],
    }
    const encoded = encodeUnityRuntimeSceneArtifact(scene)

    expect(JSON.stringify(encoded.manifest)).not.toContain('255,0,0,255')
    expect(decodeUnityRuntimeSceneArtifact(encoded.manifest, encoded.binary)).toEqual(scene)
})

test('escapes serialized object fields that use artifact reserved keys', () => {
    const scene = {
        kind: 'unity-runtime-scene',
        serializedObjects: [
            {
                fields: {
                    $unityRuntimeBinaryView: 'domain-value',
                    $unityRuntimeNumber: 'domain-number',
                    $unityRuntimeObject: true,
                },
            },
        ],
    }
    const encoded = encodeUnityRuntimeSceneArtifact(scene)

    expect(decodeUnityRuntimeSceneArtifact(encoded.manifest, encoded.binary)).toEqual(scene)
})

test('rejects a binary view outside the artifact binary', () => {
    const manifest = {
        formatVersion: 1,
        kind: 'unity-runtime-scene-artifact',
        binarySize: 4,
        scene: {
            kind: 'unity-runtime-scene',
            values: {
                $unityRuntimeBinaryView: 'uint32',
                offset: 4,
                length: 1,
            },
        },
    }

    expect(() => decodeUnityRuntimeSceneArtifact(manifest, new Uint8Array(4))).toThrow(
        'Unity runtime scene artifact view range is invalid',
    )
})

test('parses a JSON runtime scene artifact manifest without a type assertion', () => {
    const scene = { kind: 'unity-runtime-scene', textures: [] }
    const encoded = encodeUnityRuntimeSceneArtifact(scene)
    const json = JSON.parse(JSON.stringify(encoded.manifest))

    expect(parseUnityRuntimeSceneArtifactManifest(json)).toEqual(encoded.manifest)
    expect(() => parseUnityRuntimeSceneArtifactManifest({ formatVersion: 1 })).toThrow(
        'Unity runtime scene artifact identity is invalid',
    )
})
