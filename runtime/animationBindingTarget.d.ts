import type { UnityRuntimeSource } from '../index.js'

export type UnityRuntimeAnimationBindingTarget = Readonly<{
    targetPlatform: string | null
    unityVersion: string | null
    serializedFileName: string
    avatar: Readonly<{
        pathId: string
        name: string
        tos: readonly Readonly<{ hash: number; path: string }>[]
    }>
    transforms: readonly Readonly<{ pathId: string; path: string }>[]
    renderers: readonly Readonly<{
        pathId: string
        gameObjectPathId: string
        transformPathId: string
        relativePath: string
        mesh: Readonly<{
            pathId: string
            name: string
            blendShapeChannels: readonly string[]
        }>
    }>[]
}>

export function decodeUnityRuntimeAnimationBindingTarget(
    sources: readonly UnityRuntimeSource[],
): Promise<UnityRuntimeAnimationBindingTarget>
