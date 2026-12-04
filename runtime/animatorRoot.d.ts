import type { UnityRuntimePPtr, UnityRuntimeSource } from '../index.js'

export type UnityRuntimeAnimatorRootSelector = Readonly<{
    type: 'Animator'
    pathId: string
}>

export type UnityRuntimeAnimatorRootExternal =
    | Readonly<{
          kind: 'built-in'
          fileId: number
          externalPath: 'Library/unity default resources'
      }>
    | Readonly<{
          kind: 'archive'
          fileId: number
          externalPath: string
          cabName: string
      }>

export type UnityRuntimeAnimatorRootOwnerComponent = Readonly<{
    type: string
    pointer: UnityRuntimePPtr
}>

export type UnityRuntimeAnimatorRootComponent = Readonly<{
    ownerGameObjectName: string
    ownerGameObject: UnityRuntimePPtr
    ownerComponents: readonly (
        | UnityRuntimeAnimatorRootOwnerComponent
        | Readonly<{ type: 'Animator'; identity: 'selectedAnimator' }>
    )[]
    enabled: boolean
    avatar: UnityRuntimePPtr
    controller: UnityRuntimePPtr
    cullingMode: number
    updateMode: number
    applyRootMotion: boolean
    linearVelocityBlending: boolean
    stabilizeFeet: boolean
    hasTransformHierarchy: boolean
    allowConstantClipSamplingOptimization: boolean
    keepAnimatorStateOnDisable: boolean
    writeDefaultValuesOnDisable: boolean
    avatarExternal: UnityRuntimeAnimatorRootExternal | null
}>

export type UnityRuntimeAnimatorRoot = Readonly<{
    targetPlatform: string | null
    unityVersion: string | null
    serializedFileName: string
    assetBundle: Readonly<{
        name: string
        assetBundleName: string
        objectPathId: string
        container: readonly Readonly<{
            label: string
            preloadIndex: number
            preloadSize: number
            asset: UnityRuntimePPtr
        }>[]
        preloadTable: readonly UnityRuntimePPtr[]
        dependencies: readonly string[]
    }>
    serializedFileExternals: readonly UnityRuntimeAnimatorRootExternal[]
    componentSelections: readonly Readonly<{
        animatorEnumerationIndex: number
        selector: UnityRuntimeAnimatorRootSelector
        logicalComponentIndex: number
        ownerGameObject: UnityRuntimePPtr
        ownerComponents: readonly UnityRuntimeAnimatorRootOwnerComponent[]
    }>[]
    logical: Readonly<{
        rootAssetName: string
        components: readonly UnityRuntimeAnimatorRootComponent[]
    }>
}>

export function decodeUnityRuntimeAnimatorRoot(
    sources: readonly UnityRuntimeSource[],
    selectors: readonly UnityRuntimeAnimatorRootSelector[],
): Promise<UnityRuntimeAnimatorRoot>
