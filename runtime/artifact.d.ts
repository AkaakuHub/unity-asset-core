import type { UnityRuntimeScene } from '../index.js'

export type UnityRuntimeSceneArtifactManifest = Readonly<{
    formatVersion: 1
    kind: 'unity-runtime-scene-artifact'
    binarySize: number
    scene: unknown
}>

export function encodeUnityRuntimeSceneArtifact(scene: UnityRuntimeScene): Readonly<{
    manifest: UnityRuntimeSceneArtifactManifest
    binary: Uint8Array<ArrayBuffer>
}>

export function describeUnityRuntimeSceneArtifact(scene: UnityRuntimeScene): Readonly<{
    manifest: UnityRuntimeSceneArtifactManifest
    chunks: readonly Uint8Array[]
}>

export function decodeUnityRuntimeSceneArtifact(
    manifest: UnityRuntimeSceneArtifactManifest,
    binary: Uint8Array,
    options?: Readonly<{
        /** The scene views retain the entire supplied ArrayBuffer. Pass an exclusively owned binary. */
        reuseBinaryBuffer?: boolean
    }>,
): UnityRuntimeScene

export function parseUnityRuntimeSceneArtifactManifest(
    manifest: unknown,
): UnityRuntimeSceneArtifactManifest
