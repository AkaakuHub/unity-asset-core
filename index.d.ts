export type UnityExternalReference = Readonly<{
    guid?: Uint8Array
    type?: number
    path: string
}>

export type UnityParserConstructor<T extends object = Record<string, unknown>> = new (reader: object) => T

export type LoadOptions = Readonly<{
    document?: AssetDocument
    exportObject?: (
        objectInfo: ObjectInfo,
        manager: AssetManager,
    ) => Promise<Readonly<Record<string, unknown>> | undefined>
    name?: string
    sliceBeforeSecondUnityFS?: boolean
    unityRevision?: string
}>

export type UnityRuntimeSource = Readonly<{
    name: string
    bytes: Uint8Array
}>

export type UnityRuntimeIdentityChange = Readonly<{
    sourceName: string
    outputName: string
    outputCab: string
}>

export type UnityRuntimeRendererDisable = Readonly<{
    sourceName: string
    gameObjectPathId: string
    componentSlotIndex: number
}>

export type UnityRuntimeMeshTriangleRemoval = Readonly<{
    sourceName: string
    meshPathId: string
    subMeshIndex: number
    triangleIndices: readonly number[]
}>

export type UnityRuntimeLocalTransform = Readonly<{
    localPosition: Readonly<{ x: number; y: number; z: number }>
    localRotation: Readonly<{ x: number; y: number; z: number; w: number }>
    localScale: Readonly<{ x: number; y: number; z: number }>
}>

export type UnityRuntimeMeshTriangleTransform = Readonly<{
    sourceName: string
    meshPathId: string
    subMeshIndex: number
    triangleIndices: readonly number[]
    transform: UnityRuntimeLocalTransform
}>

export type UnityRuntimePPtr = Readonly<{ fileId: number; pathId: string }>

export type {
    UnityRuntimeAnimationClip,
    UnityRuntimeAnimationCurve,
    UnityRuntimeAnimationKeyframe,
    UnityRuntimeAnimationObjectCurve,
    UnityRuntimeAnimationTransform,
    UnityRuntimeHandPose,
    UnityRuntimeQuaternion,
    UnityRuntimeVector3,
} from './runtime/animationClip.js'

export type { UnityRuntimeAnimationBindingTarget } from './runtime/animationBindingTarget.js'
export { decodeUnityRuntimeAnimationBindingTarget } from './runtime/animationBindingTarget.js'

export type {
    UnityRuntimeAnimatorController,
    UnityRuntimeAnimatorControllerBlendTreeNode,
    UnityRuntimeAnimatorControllerCondition,
    UnityRuntimeAnimatorControllerEmbeddedClip,
    UnityRuntimeAnimatorControllerExternal,
    UnityRuntimeAnimatorControllerState,
    UnityRuntimeAnimatorControllerTransition,
} from './runtime/animatorController.js'

export type {
    UnityRuntimeAnimatorRoot,
    UnityRuntimeAnimatorRootComponent,
    UnityRuntimeAnimatorRootExternal,
    UnityRuntimeAnimatorRootOwnerComponent,
    UnityRuntimeAnimatorRootSelector,
} from './runtime/animatorRoot.js'

export { decodeUnityRuntimeAnimatorRoot } from './runtime/animatorRoot.js'

export type UnityRuntimeMeshReplacement = Readonly<{
    targetSourceName: string
    targetMeshPathId: string
    targetRendererSourceName: string
    targetRendererGameObjectPathId: string
    targetRendererComponentSlotIndex: number
    expectedTargetBoneCount: number
    targetLocalTransform: UnityRuntimeLocalTransform
    targetRootBone: UnityRuntimePPtr
    targetBones: readonly UnityRuntimePPtr[]
    targetBoneNameHashes: readonly number[]
    targetBindPoses: readonly (readonly number[])[]
    sourceName: string
    sourceMeshPathId: string
}>

export type UnityRuntimeTextureReplacement = Readonly<{
    sourceName: string
    texturePathId: string
    expectedName: string
    expectedTargetPlatform: number
    width: number
    height: number
    mipCount: number
    rgba: Uint8Array
}>

export type UnityRuntimeVideoClipReplacement = Readonly<{
    sourceName: string
    videoClipPathId: string
    expectedName: string
    bytes: Uint8Array
}>

export type UnityRuntimeSerializedObjectReplacement = Readonly<{
    sourceName: string
    pathId: string
    expectedClassName: string
    fields: UnityRuntimeSerializedValue
}>

export type UnityRuntimeEncodeOptions = Readonly<{
    replacementSources?: readonly UnityRuntimeSource[]
    identityChanges?: readonly UnityRuntimeIdentityChange[]
    rendererDisables?: readonly UnityRuntimeRendererDisable[]
    meshTriangleRemovals?: readonly UnityRuntimeMeshTriangleRemoval[]
    meshTriangleTransforms?: readonly UnityRuntimeMeshTriangleTransform[]
    meshReplacements?: readonly UnityRuntimeMeshReplacement[]
    textureReplacements?: readonly UnityRuntimeTextureReplacement[]
    videoClipReplacements?: readonly UnityRuntimeVideoClipReplacement[]
    serializedObjectReplacements?: readonly UnityRuntimeSerializedObjectReplacement[]
}>

export type UnityRuntimeTextureImage = Readonly<{
    name: string
    width: number
    height: number
    rgba: Uint8Array<ArrayBuffer>
}>

export type UnityRuntimeNode = Readonly<{
    id: string
    parentId: string | null
    sourceName: string
    serializedFileName: string
    path: string
    gameObjectPathId: string
    transformPathId: string
    transformComponentSlotIndex: number
    name: string
    siblingIndex: number
    layer: number
    tag: number
    active: boolean
    rectTransform: Readonly<{
        anchorMin: readonly [number, number]
        anchorMax: readonly [number, number]
        anchoredPosition: readonly [number, number]
        sizeDelta: readonly [number, number]
        pivot: readonly [number, number]
    }> | null
    position: readonly [number, number, number]
    rotation: readonly [number, number, number, number]
    scale: readonly [number, number, number]
}>

export type UnityRuntimeWorldTransform = Readonly<{
    position: readonly [number, number, number]
    rotation: readonly [number, number, number, number]
    scale: readonly [number, number, number]
}>

export type UnityRuntimeBounds = Readonly<{
    center: readonly [number, number, number]
    extents: readonly [number, number, number]
}>

export type UnityRuntimeMesh = Readonly<{
    id: string
    sourceName: string
    pathId: string
    name: string
    indexFormat: 'UInt16' | 'UInt32'
    positions: Float32Array
    normals: Float32Array
    tangents: Float32Array
    uv0: Float32Array
    uv1: Float32Array
    uv2: Float32Array
    uv3: Float32Array
    uv4: Float32Array
    uv5: Float32Array
    uv6: Float32Array
    uv7: Float32Array
    colors: Float32Array
    subMeshes: readonly Readonly<{
        topology: 'triangles'
        indices: Uint32Array
    }>[]
    bounds: UnityRuntimeBounds
    skin:
        | Readonly<{ kind: 'none' }>
        | Readonly<{
              kind: 'four-bones-per-vertex'
              bindPoses: Float32Array
              boneNameHashes: Uint32Array
              influenceCounts: Uint8Array
              boneIndices: Uint32Array
              boneWeights: Float32Array
          }>
    blendShapes: readonly Readonly<{
        name: string
        frames: readonly Readonly<{
            weight: number
            deltaVertices: Float32Array
            deltaNormals: Float32Array
            deltaTangents: Float32Array
        }>[]
    }>[]
}>

export type UnityRuntimeRenderer =
    | Readonly<{
          kind: 'static-mesh-renderer'
          id: string
          sourceName: string
          serializedFileName: string
          path: string
          rendererOrder: number
          rendererPathId: string
          gameObjectPathId: string
          meshFilterPathId: string
          meshFilterComponentSlotIndex: number
          componentSlotIndex: number
          nodeId: string
          meshId: string
          meshPointer: UnityRuntimePPtr
          materialIds: readonly string[]
          meshVertexSpace: 'local' | 'world'
          subMeshIndices: readonly number[]
          enabled: boolean
          reflectionProbeUsage: number
          probeAnchorNodeId: string | null
      }>

    | Readonly<{
          kind: 'skinned-mesh-renderer'
          id: string
          sourceName: string
          serializedFileName: string
          path: string
          rendererOrder: number
          rendererPathId: string
          gameObjectPathId: string
          componentSlotIndex: number
          nodeId: string
          meshId: string
          meshPointer: UnityRuntimePPtr
          materialIds: readonly string[]
          subMeshIndices: readonly number[]
          boneNodeIds: readonly string[]
          bonePointers: readonly UnityRuntimePPtr[]
          rootBoneNodeId: string
          rootBonePointer: UnityRuntimePPtr
          enabled: boolean
          reflectionProbeUsage: number
          probeAnchorNodeId: string | null
          blendShapeWeights: Float32Array
          bounds: UnityRuntimeBounds
      }>
    | Readonly<{
          kind: 'particle-system-renderer'
          id: string
          sourceName: string
          serializedFileName: string
          pathId: string
          path: string
          rendererOrder: number
          rendererPathId: string
          gameObjectPathId: string
          componentSlotIndex: number
          nodeId: string
          materialIds: readonly (string | null)[]
          meshId: string | null
          enabled: boolean
      }>
    | Readonly<{
          kind: 'sprite-renderer'
          id: string
          sourceName: string
          serializedFileName: string
          pathId: string
          path: string
          rendererOrder: number
          rendererPathId: string
          gameObjectPathId: string
          componentSlotIndex: number
          nodeId: string
          materialIds: readonly (string | null)[]
          spriteId: string | null
          enabled: boolean
          color: readonly [number, number, number, number]
          flipX: boolean
          flipY: boolean
          drawMode: number
          size: readonly [number, number]
          sortingLayerId: number
          sortingOrder: number
          maskInteraction: number
          spriteSortPoint: number
      }>
    | Readonly<{
          kind: 'sprite-mask'
          id: string
          sourceName: string
          serializedFileName: string
          pathId: string
          path: string
          rendererOrder: number
          rendererPathId: string
          gameObjectPathId: string
          componentSlotIndex: number
          nodeId: string
          materialIds: readonly (string | null)[]
          spriteId: string | null
          enabled: boolean
          alphaCutoff: number
          isCustomRangeActive: boolean
          frontSortingLayerId: number
          frontSortingOrder: number
          backSortingLayerId: number
          backSortingOrder: number
      }>

export type UnityRuntimeUnrenderedRendererReference =
  | Readonly<{
    kind: 'static-mesh-renderer'
    id: string
    serializedFileName: string
    rendererPathId: string
    nodeId: string
    meshFilterPathId: string
    boneNodeIds: readonly []
  }>
  | Readonly<{
    kind: 'skinned-mesh-renderer'
    id: string
    serializedFileName: string
    rendererPathId: string
    nodeId: string
    meshFilterPathId: null
    boneNodeIds: readonly string[]
  }>

export type UnityRuntimePrefabGraphResource = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
}>

export type UnityRuntimePrefabGraph = Readonly<{
    kind: 'unity-runtime-prefab-graph'
    rootAssetName: string
    sources: readonly Readonly<{
        name: string
        cab: string
        targetPlatform: string | null
    }>[]
    rootNodeId: string
    nodes: readonly UnityRuntimeNode[]
    renderers: readonly UnityRuntimeRenderer[]
    unrenderedRendererReferences: readonly UnityRuntimeUnrenderedRendererReference[]
    meshes: readonly (UnityRuntimePrefabGraphResource & Readonly<{ subMeshCount: number }>)[]
    materials: readonly UnityRuntimePrefabGraphResource[]
}>

export type UnityRuntimeSceneSprite = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    rect: Readonly<{ x: number; y: number; width: number; height: number }>
    border: readonly [number, number, number, number]
    pivot: readonly [number, number]
    pixelsPerUnit: number
    extrude: number
    settingsRaw: number
    textureRect: Readonly<{ x: number; y: number; width: number; height: number }>
    textureRectOffset: readonly [number, number]
    atlasRectOffset: readonly [number, number]
    positions: Float32Array
    indices: Uint32Array
    uv: Float32Array
    textureId: string
}>


export interface UnityRuntimeMaterial {
    readonly id: string
    readonly sourceName: string
    readonly serializedFileName: string
    readonly pathId: string
    readonly name: string
    readonly shaderName: string | null
    readonly urpParticleAlphaSource?: 'one' | 'source-alpha' | null
    readonly shaderKeywords: string
    readonly validKeywords: readonly string[]
    readonly invalidKeywords: readonly string[]
    readonly customRenderQueue: number
    readonly lightmapFlags: number
    readonly enableInstancing: boolean
    readonly doubleSidedGI: boolean
    readonly textureProperties: readonly Readonly<{
        name: string
        textureId: string | null
		renderTextureId?: string
        scale: readonly [number, number]
        offset: readonly [number, number]
    }>[]
    readonly intProperties: readonly Readonly<{ name: string; value: number }>[]
    readonly floatProperties: readonly Readonly<{ name: string; value: number }>[]
    readonly colorProperties: readonly Readonly<{
        name: string
        value: readonly [number, number, number, number]
    }>[]
}

export type UnityRuntimeShader = Readonly<{
    id: string
    sourceName: string
    pathId: string
    name: string
    subShaders: readonly Readonly<{
        passes: readonly Readonly<{
            renderState: Readonly<{
                blends: readonly Readonly<{
                    sourceBlend: number
                    destinationBlend: number
                    sourceBlendAlpha: number
                    destinationBlendAlpha: number
                    blendOperation: number
                    blendOperationAlpha: number
                    colorMask: number
                }>[]
                zWrite: number
                cull: number
            }>
        }>[]
    }>[]
}>

export type UnityRuntimeTexture = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    width: number
    height: number
    mipCount: number
    textureFormat: string
    streamingMipmaps: boolean
    colorSpace: number
    filterMode: number
    anisotropicFiltering: number
    mipBias: number
    wrapU: number
    wrapV: number
    wrapW: number
    rgba: Uint8Array<ArrayBuffer>
    astcRgb6x6Payload?: Uint8Array<ArrayBuffer>
    astcRgb8x8Payload?: Uint8Array<ArrayBuffer>
    etc2Rgba8Payload?: Uint8Array<ArrayBuffer>
}> &
    (
        | Readonly<{
            dimension: '2d'
            mipmaps: readonly Readonly<{
                width: number
                height: number
                rgba: Uint8Array<ArrayBuffer>
            }>[]
        }>
        | Readonly<{ dimension: '3d'; depth: number; voxelOrder: 'x-y-z' }>
        | Readonly<{
            dimension: 'cube'
            usageMode: number
            faceOrder: readonly ['+x', '-x', '+y', '-y', '+z', '-z']
            mipmaps: readonly Readonly<{
                width: number
                height: number
                rgba: Uint8Array<ArrayBuffer>
            }>[]
        }>
    )

export type UnityRuntimeTexturePayload = Readonly<{
    texture: Extract<UnityRuntimeTexture, Readonly<{ dimension: '2d' }>>
    sourcePayload: Readonly<{
        textureFormat: string
        bytes: Uint8Array<ArrayBuffer>
    }>
}>

export type UnityRuntimeTexturePayloads = Readonly<{
    kind: 'unity-runtime-texture-payloads'
    sources: readonly Readonly<{ name: string; cab: string }>[]
    textures: readonly UnityRuntimeTexturePayload[]
}>

export function projectUnityRuntimeTexturePayload(
    texture: object,
): Promise<UnityRuntimeTexturePayload>

export function decodeUnityRuntimeTexturePayloads(
    sources: readonly UnityRuntimeSource[],
): Promise<UnityRuntimeTexturePayloads>

export function encodeUnityRuntimeTexturePng(
    texture: Extract<UnityRuntimeTexture, Readonly<{ dimension: '2d' }>>,
): Promise<Uint8Array<ArrayBuffer>>

export function decodeUnityRuntimeTextureRgba(
    texture: Extract<UnityRuntimeTexture, Readonly<{ dimension: '2d' }>>,
): Promise<Uint8Array<ArrayBuffer>>

export type UnityRuntimeSprite = Readonly<{
    kind: 'unity-runtime-sprite'
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    rect: Readonly<{ x: number; y: number; width: number; height: number }>
    pivot: Readonly<{ x: number; y: number }>
    pixelsPerUnit: number
    textureRect: Readonly<{ x: number; y: number; width: number; height: number }>
    textureRectOffset: Readonly<{ x: number; y: number }>
    positions: Float32Array
    indices: Uint32Array
    uv: Float32Array
    texture: UnityRuntimeTexture & Readonly<{
        textureFormat: string
        streamingMipmaps: boolean
    }>
}>

export type UnityRuntimeSpriteAtlas = Readonly<{
    kind: 'unity-runtime-sprite-atlas'
    name: string
    faceInfo: Readonly<{
        pointSize: number
        scale: number
        ascentLine: number
    }>
    glyphs: readonly Readonly<{
        index: number
        name: string
        unicode: number
        characterScale: number
        metrics: Readonly<{
            width: number
            height: number
            horizontalBearingX: number
            horizontalBearingY: number
            horizontalAdvance: number
        }>
        glyphRect: Readonly<{
            x: number
            y: number
            width: number
            height: number
        }>
        glyphScale: number
    }>[]
    texture: UnityRuntimeTexture & Readonly<{
        textureFormat: string
        streamingMipmaps: boolean
    }>
    material: UnityRuntimeMaterial
    shader: UnityRuntimeShader
}>

export type UnityRuntimeSceneSpriteAtlas = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    kind: UnityRuntimeSpriteAtlas['kind']
    name: UnityRuntimeSpriteAtlas['name']
    faceInfo: UnityRuntimeSpriteAtlas['faceInfo']
    glyphs: UnityRuntimeSpriteAtlas['glyphs']
    textureId: string
    materialId: string
    shader: UnityRuntimeSpriteAtlas['shader']
}>

export type UnityRuntimeSceneTmpFontAsset = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    pointSize: number
    scale: number
    ascentLine: number
}>

export type UnityRuntimeHumanoidRig = Readonly<{
    animatorNodeId: string
    avatarId: string
    rootNodeId: string
    humanScale: number
    armTwist: number
    foreArmTwist: number
    upperLegTwist: number
    legTwist: number
    compiledHumanBodyPartMasses: readonly number[]
    bones: readonly Readonly<{
        humanName: string
        nodeId: string
        preRotation: readonly [number, number, number, number]
        postRotation: readonly [number, number, number, number]
        sign: readonly [number, number, number]
    }>[]
}>

export type UnityRuntimeMediaAsset = Readonly<{
    kind: 'audio-clip' | 'video-clip'
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    assetName: string
    bundleLabel: string
    mediaType: string
    bytes: Uint8Array<ArrayBuffer>
}>

export type UnityRuntimeIncludedRootSelector = Readonly<{
    kind: 'object' | 'component'
    serializedFileName: string
    pathId: string
}>

export type UnityRuntimeRootSelector =
    | Readonly<{
          kind: 'asset' | 'container'
          assetName: string
          includedRoots?: readonly UnityRuntimeIncludedRootSelector[]
          includedResources?: readonly UnityRuntimeIncludedResourceSelector[]
          animationClipSourceNames?: readonly string[]
      }>
    | Readonly<{
          kind: 'named-object'
          assetName: string
          sourceName: string
          objectName: string
          includedRoots?: readonly UnityRuntimeIncludedRootSelector[]
          includedResources?: readonly UnityRuntimeIncludedResourceSelector[]
          animationClipSourceNames?: readonly string[]
      }>
    | Readonly<{
          kind: 'scene'
          assetName: string
          serializedFileName: string
          includedRoots?: readonly UnityRuntimeIncludedRootSelector[]
          includedResources?: readonly UnityRuntimeIncludedResourceSelector[]
          animationClipSourceNames?: readonly string[]
      }>
    | Readonly<{
          kind: 'object' | 'component'
          assetName: string
          serializedFileName: string
          pathId: string
          includedRoots?: readonly UnityRuntimeIncludedRootSelector[]
          includedResources?: readonly UnityRuntimeIncludedResourceSelector[]
          animationClipSourceNames?: readonly string[]
      }>

export type UnityRuntimeIncludedResourceSelector = Readonly<{
    serializedFileName: string
    pathId: string
    className: 'Material' | 'Mesh' | 'Sprite' | 'Texture2D'
}>

export type UnityRuntimeComponentReferenceResolver = (
    componentId: string,
    pointer: Readonly<{ fileID: number; pathID: bigint }>,
    label: string,
) => Readonly<{ id: string; className: string; nodeId: string }>

export type UnityRuntimeComponentIdentity = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    path: string
    componentSlotIndex: number
    nodeId: string
}>

export type UnityRuntimeUiImageFields = Readonly<{
    enabled: boolean
    color: readonly [number, number, number, number]
    imageType: number
    preserveAspect: boolean
    fillCenter: boolean
    fillMethod: number
    fillAmount: number
    fillClockwise: boolean
    fillOrigin: number
    useSpriteMesh: boolean
    pixelsPerUnitMultiplier: number
}>

export interface UnityRuntimeUiImageKinds {
    image: UnityRuntimeUiImageFields & Readonly<{ kind: 'image' }>
}

export type UnityRuntimeUiImage = UnityRuntimeComponentIdentity & (
    | (UnityRuntimeUiImageKinds[keyof UnityRuntimeUiImageKinds] & Readonly<{
        materialId: string | null
        spriteId: string | null
    }>)
    | Readonly<{
        kind: 'raw-image'
        enabled: boolean
        color: readonly [number, number, number, number]
        materialId: string | null
        textureId: string | null
        uvRect: readonly [number, number, number, number]
    }>
)

type UnitySerializedPointer = Readonly<{ m_FileID: number; m_PathID: bigint }>

export type UnityRuntimeSpriteUiProjection =
    UnityRuntimeUiImageKinds[keyof UnityRuntimeUiImageKinds] & Readonly<{
        materialPointer: UnitySerializedPointer
        spritePointer: UnitySerializedPointer
    }>

export function projectUnityRuntimeUiImage(
    fields: UnityRuntimeSerializedValue,
): Extract<UnityRuntimeSpriteUiProjection, { kind: 'image' }>

export type UnityRuntimeResourceOptions = Readonly<{
    loadBuiltinResources?: () => Promise<Uint8Array>
    projectUiImage?: (
        namespace: string,
        className: string,
        fields: UnityRuntimeSerializedValue,
    ) => UnityRuntimeSpriteUiProjection | undefined
}>

export type UnityRuntimeSceneDecodeOptions = UnityRuntimeResourceOptions & Readonly<{
    componentMeshScripts?: readonly Readonly<{ namespace: string; className: string }>[]
    timelineTextureTrackClasses?: readonly string[]
    projectMaterial?: (
        material: UnityRuntimeMaterial,
        readShader: () => import('./runtime/decodeUnityCompiledShaderPrograms.js').UnityCompiledShaderSource | null,
    ) => Partial<UnityRuntimeMaterial>
    projectScene?: (
        scene: UnityRuntimeScene,
        resolveComponentReference: UnityRuntimeComponentReferenceResolver,
    ) => Partial<UnityRuntimeScene>
    timelineOnly?: true
    texturePayloadKind?: 'rgba8' | 'native-compressed'
    serializedObjects:
        | 'all'
        | 'none'
        | Readonly<{
              scripts: readonly Readonly<{
                  assemblyName: string
                  namespace: string
                  className: string
              }>[]
          }>
}>

export type UnityRuntimeSerializedObject = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    className: string
    script: Readonly<{
        assemblyName: string
        namespace: string
        className: string
    }> | null
    fields: UnityRuntimeSerializedValue
}>

export type UnityRuntimeTextAsset = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    bytes: Uint8Array<ArrayBuffer>
}>

export type UnityRuntimeObjectGraph = Readonly<{
    kind: 'unity-runtime-object-graph'
    sources: readonly Readonly<{ name: string; cab: string }>[]
    externalReferences: readonly Readonly<{
        sourceSerializedFileName: string
        fileId: number
        targetSerializedFileName: string | null
    }>[]
    serializedObjects: readonly UnityRuntimeSerializedObject[]
    textAssets: readonly UnityRuntimeTextAsset[]
    textures: readonly UnityRuntimeTexture[]
}>

export type UnityRuntimeObjectGraphOptions = Readonly<{
    serializedClassIds: readonly number[]
    includeTextAssets: boolean
    includeTextures: boolean
}>

export type UnityRuntimeResources = Readonly<{
    kind: 'unity-runtime-resources'
    sources: readonly Readonly<{
        name: string
        cab: string
        targetPlatform: string | null
    }>[]
    externalReferences: readonly Readonly<{
        sourceSerializedFileName: string
        fileId: number
        targetSerializedFileName: string | null
    }>[]
    assetBundles: readonly Readonly<{
        id: string
        sourceName: string
        pathId: string
        name: string
        preloads: readonly Readonly<{
            fileId: number
            pathId: string
            objectId: string | null
        }>[]
        entries: readonly Readonly<{
            name: string
            assetId: string
            preloads: readonly Readonly<{
                fileId: number
                pathId: string
                objectId: string | null
            }>[]
        }>[]
    }>[]
    materials: readonly (UnityRuntimeMaterial &
        Readonly<{ serializedFileName: string }>)[]
    textures: readonly (UnityRuntimeTexture &
        Readonly<{ textureFormatId: number }>)[]
}>

export type UnityRuntimeSerializedAsset = Readonly<{
    kind: 'unity-runtime-serialized-asset'
    rootAssetName: string
    sources: readonly Readonly<{ name: string; cab: string }>[]
    object: UnityRuntimeSerializedObject
}>

export interface UnityRuntimeScene {
    readonly kind: 'unity-runtime-scene'
    readonly materialFloatAnimationAttributes?: readonly number[]
    readonly rootAssetName: string
    readonly sources: readonly Readonly<{ name: string; cab: string }>[]
    readonly rootNodeId: string
    readonly nodes: readonly UnityRuntimeNode[]
    readonly cameras: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        fieldOfViewDegrees: number
        backgroundColor: readonly [number, number, number, number]
        nearClipPlane: number
        farClipPlane: number
        clearFlags: number
        cullingMask: number
        hdr: boolean
        orthographic: boolean
        orthographicSize: number
    }>[]
    readonly lights: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        type: 'spot' | 'directional' | 'point' | 'area' | 'rectangle' | 'disc'
        enabled: boolean
        color: readonly [number, number, number, number]
        intensity: number
        shadows: Readonly<{ type: number; strength: number }>
        cullingMask: number
    }>[]
    readonly renderSettings: Readonly<{
        fog: boolean
        fogColor: readonly [number, number, number, number]
        fogMode: number
        fogDensity: number
        linearFogStart: number
        linearFogEnd: number
        ambientSkyColor: readonly [number, number, number, number]
        ambientEquatorColor: readonly [number, number, number, number]
        ambientGroundColor: readonly [number, number, number, number]
        ambientIntensity: number
        ambientMode: number
        ambientProbeIrradiance: readonly (readonly [number, number, number])[]
        reflectionIntensity: number
        reflectionBounces: number
        defaultReflectionMode: 0 | 1
        generatedSkyboxReflectionPathId: string
        reflectionTextureId: string | null
        skyboxPathId: string
        sunPathId: string
        customReflectionPathId: string
    }> | null
    readonly serializedComponents: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        className: string
        scriptType?: string
        script: Readonly<{
            assemblyName: string
            namespace: string
            className: string
        }> | null
        fields: UnityRuntimeSerializedValue
    }>[]
    readonly externalReferences: readonly Readonly<{
        sourceSerializedFileName: string
        fileId: number
        targetSerializedFileName: string | null
    }>[]
    readonly serializedObjects: readonly UnityRuntimeSerializedObject[]
    readonly animationClips: readonly import('./runtime/animationClip.js').UnityRuntimeAnimationClip[]
    readonly animationPlayers: readonly Readonly<{
        kind: 'animator' | 'legacy-animation'
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        updateMode: number | null
        cullingMode: number | null
        tracks: readonly Readonly<{
            clipId: string
            clipName: string
            isDefault: boolean
            triggerTransitions: readonly Readonly<{
                triggerName: string
                duration: number
                offset: number
                hasFixedDuration: boolean
				interruptionSource: number
				orderedInterruption: boolean
				canTransitionToSelf: boolean
            }>[]
            loop: boolean
        }>[]
    }>[]
    readonly mediaAssets: readonly UnityRuntimeMediaAsset[]
    readonly meshes: readonly UnityRuntimeMesh[]
    readonly renderers: readonly UnityRuntimeRenderer[]
    readonly unrenderedRendererReferences: readonly UnityRuntimeUnrenderedRendererReference[]
    readonly particleSystems: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        shapeMeshId: string | null
    }>[]
    readonly uiImages: readonly UnityRuntimeUiImage[]
    readonly canvasScalers: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        uiScaleMode: number
        referencePixelsPerUnit: number
        scaleFactor: number
        referenceResolution: readonly [number, number]
        screenMatchMode: number
        matchWidthOrHeight: number
        physicalUnit: number
        fallbackScreenDpi: number
        defaultSpriteDpi: number
        dynamicPixelsPerUnit: number
    }>[]
    readonly uiVerticalLayoutGroups: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        padding: Readonly<{ left: number; right: number; top: number; bottom: number }>
        childAlignment: number
        spacing: number
        childForceExpandWidth: boolean
        childForceExpandHeight: boolean
        childControlWidth: boolean
        childControlHeight: boolean
        childScaleWidth: boolean
        childScaleHeight: boolean
        reverseArrangement: boolean
    }>[]
    readonly uiTexts: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        text: string
        color: readonly [number, number, number, number]
        fontAssetId: string
        fontSize: number
        fontStyle: number
        bestFit: boolean
        minSize: number
        maxSize: number
        alignment: number
        alignByGeometry: boolean
        horizontalOverflow: number
        verticalOverflow: number
        richText: boolean
        lineSpacing: number
    }>[]
    readonly fonts: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        name: string
        data: Uint8Array<ArrayBuffer>
    }>[]
    readonly tmpTexts: readonly Readonly<{
        id: string
        sourceName: string
        serializedFileName: string
        pathId: string
        path: string
        componentSlotIndex: number
        nodeId: string
        enabled: boolean
        text: string
        color: readonly [number, number, number, number]
        fontAssetId: string
        materialId: string
        spriteAssetId: string | null
        fontSize: number
        fontSizeBase: number
        enableAutoSizing: boolean
        fontSizeMin: number
        fontSizeMax: number
        horizontalAlignment: number
        verticalAlignment: number
        characterSpacing: number
    }>[]
    readonly tmpSpriteAtlases: readonly UnityRuntimeSceneSpriteAtlas[]
    readonly tmpFontAssets: readonly UnityRuntimeSceneTmpFontAsset[]
    readonly sprites: readonly UnityRuntimeSceneSprite[]
    readonly materials: readonly UnityRuntimeMaterial[]
    readonly textures: readonly UnityRuntimeTexture[]
    readonly humanoidRigs: readonly UnityRuntimeHumanoidRig[]
}

export type UnityRuntimeSceneSelection = Readonly<{
    objectIds?: readonly string[]
    nodePaths?: readonly string[]
    nodePathPrefixes?: readonly string[]
}>

export function selectUnityRuntimeScene(
    scene: UnityRuntimeScene,
    selection: UnityRuntimeSceneSelection,
    linkedObjectIds?: readonly (readonly string[])[],
    extraObjectCollections?: readonly (keyof UnityRuntimeScene)[],
): UnityRuntimeScene

export type UnityRuntimeSerializedValue =
    | null
    | boolean
    | number
    | string
    | Uint8Array
    | readonly UnityRuntimeSerializedValue[]
    | Readonly<{ [key: string]: UnityRuntimeSerializedValue }>

export class ObjectInfo<T extends object = Record<string, unknown>> {
    readonly assetFile: AssetFile | null
    readonly classID: number
    readonly pathID: bigint
    readonly size: number
    readonly typeID: number
    readonly className: string
    readonly name: string
    readonly object: T
    readonly exportExtension: string
    readTypeTreeObject(): object
    writeTypeTreeObject(value: object): void
    setCaching(enabled: boolean): void
    serialize(): Uint8Array
}

export class AssetFile {
    name?: string
    readonly externals: UnityExternalReference[]
    readonly objects: ObjectInfo[]
    readonly unityRevision?: string
    getObjectByPathID(pathID: bigint): ObjectInfo | null
    serialize(): Uint8Array
}

export class AssetManager {
    readonly assetFiles: AssetFile[]
    readonly bundleFile: Readonly<{ serialize(): Uint8Array }> | null
    readonly document: AssetDocument | null
    readonly primaryAssetFile: AssetFile | null
    dispose(): void
    exportFile(objectInfo: ObjectInfo, options?: object): Promise<Readonly<Record<string, unknown>> | null>
    getObjectInfos(filter?: (objectInfo: ObjectInfo) => boolean): ObjectInfo[]
    getObjectInfosByClass(classNames?: string | readonly string[]): ObjectInfo[]
    getObjectInfoByPathId(pathID: bigint): ObjectInfo | null
    registerAssetFile(assetFile: AssetFile): void
    resolveResource(resourcePath: string, offset: number | bigint, size: number | bigint): Uint8Array | null
}

export class AssetDocument {
    readonly managers: Set<AssetManager>
    addManager(manager: AssetManager): void
    dispose(): void
    removeManager(manager: AssetManager): void
    resolveExternalAssetFile(path: string): AssetFile | null
}

export class UnityFS {
    readonly assetManager?: AssetManager
    constructor(data: ArrayBuffer | Uint8Array, options?: LoadOptions)
    parse(): void
}

export function parseUnityFile(source: ArrayBuffer | Uint8Array, options?: LoadOptions): AssetManager
export function decodeUnityRuntimeTexture(
    source: ArrayBuffer | Uint8Array,
): Promise<UnityRuntimeTextureImage>
export function decodeUnityRuntimeMedia(
    sources: readonly UnityRuntimeSource[],
    mediaName: string,
): Promise<UnityRuntimeMediaAsset>
export function decodeUnityRuntimeAnimationClip(
    sources: readonly UnityRuntimeSource[],
    selector: Readonly<{ sourceName: string; name: string; pathId?: string }>,
): Promise<Readonly<{
    targetPlatform: string | null
    unityVersion: string | null
    serializedFileExternalCount: number
    bundleIdentity: Readonly<{
        name: string
        containerLabel: string
        root: UnityRuntimePPtr
    }>
    typeTree: Readonly<{ nodeCount: number; arrayNodeCount: number }>
    clip: UnityRuntimeAnimationClip
}>>
export function projectUnityRuntimeAnimationClip(
    fields: UnityRuntimeSerializedValue,
    identity: Pick<UnityRuntimeAnimationClip, 'id' | 'sourceName' | 'serializedFileName' | 'pathId'>,
): UnityRuntimeAnimationClip
export function decodeUnityRuntimeAnimatorController(
    sources: readonly UnityRuntimeSource[],
    selector: Readonly<{ sourceName: string; name: string; pathId?: string }>,
): Promise<Readonly<{
    targetPlatform: string | null
    unityVersion: string | null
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
    embeddedAnimationClips: readonly import('./runtime/animatorController.js').UnityRuntimeAnimatorControllerEmbeddedClip[]
    controller: import('./runtime/animatorController.js').UnityRuntimeAnimatorController
}>>
export function decodeUnityRuntimeMesh(
    sources: readonly UnityRuntimeSource[],
    selector: Readonly<{ sourceName: string; pathId: string; name?: string }>,
): Promise<Readonly<{ targetPlatform: string | null; mesh: UnityRuntimeMesh }>>
export function decodeUnityRuntimeObjectGraph(
    sources: readonly UnityRuntimeSource[],
    options: UnityRuntimeObjectGraphOptions,
): Promise<UnityRuntimeObjectGraph>
export function decodeUnityRuntimePrefabGraph(
    sources: readonly UnityRuntimeSource[],
    rootSelector: UnityRuntimeRootSelector,
    options?: UnityRuntimeResourceOptions,
): Promise<UnityRuntimePrefabGraph>
export function decodeUnityRuntimeResources(
    sources: readonly UnityRuntimeSource[],
): Promise<UnityRuntimeResources>
export function projectUnityRuntimeResources(
    sources: readonly UnityRuntimeSource[],
    managers: readonly AssetManager[],
    document: AssetDocument,
): Promise<UnityRuntimeResources>
export function decodeUnityRuntimeSprite(
    sources: readonly UnityRuntimeSource[],
    spriteName: string,
): Promise<UnityRuntimeSprite>
export function decodeUnityRuntimeSpriteAtlas(
    sources: readonly UnityRuntimeSource[],
    spriteAssetName: string,
    textureName: string,
): Promise<UnityRuntimeSpriteAtlas>
export function decodeUnityRuntimeScene(
    sources: readonly UnityRuntimeSource[],
    rootSelector: UnityRuntimeRootSelector,
    options?: UnityRuntimeSceneDecodeOptions,
): Promise<UnityRuntimeScene>
export function decodeUnityRuntimeSerializedAsset(
    sources: readonly UnityRuntimeSource[],
    assetName: string,
): Promise<UnityRuntimeSerializedAsset>
export function decodeUnityRuntimeScenes(
    sources: readonly UnityRuntimeSource[],
    rootSelectors: readonly UnityRuntimeRootSelector[],
    options: UnityRuntimeSceneDecodeOptions,
): Promise<readonly UnityRuntimeScene[]>
export function projectUnityRuntimeWorldTransforms(
    nodes: readonly UnityRuntimeNode[],
): ReadonlyMap<string, UnityRuntimeWorldTransform>
export function encodeUnityRuntimeSources(
    sources: readonly UnityRuntimeSource[],
    options?: UnityRuntimeEncodeOptions,
): Promise<readonly UnityRuntimeSource[]>
export function encodeUnityRuntimeSourcePair(
    platforms: Readonly<
        Record<
            'android' | 'ios',
            Readonly<{
                sources: readonly UnityRuntimeSource[]
                options?: UnityRuntimeEncodeOptions
            }>
        >
    >,
): Promise<Readonly<Record<'android' | 'ios', readonly UnityRuntimeSource[]>>>

export function initializeUnityWasmDecoders(): Promise<void>
export function registerClass<T extends object>(
    classID: number,
    className: string,
    parserClass: UnityParserConstructor<T>,
): void
export function setDependencies(dependencies: Readonly<Record<string, unknown>>): void
