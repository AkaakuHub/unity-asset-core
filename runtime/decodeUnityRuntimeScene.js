import { AssetDocument } from '../assetDocument.js'
import { installUnityClassPackageTypeTrees } from '../unityfs/typeTree/classPackage.js'
import { projectUnityRuntimeAnimationClip } from './projectUnityRuntimeAnimationClip.js'
import { projectUnityRuntimeAnimationScriptTypes, projectUnityRuntimeMonoScriptType } from './animationClip/projectUnityRuntimeMonoScriptType.js'
import { projectUnityRuntimeAnimatorTracks } from './projectUnityRuntimeAnimatorTracks.js'
import { unityAnimationClipObjectTypeTree } from './animationClip/unityAnimationClipObjectTypeTree.js'
import { projectUnityHumanoidRig } from './projectUnityHumanoidRig.js'
import { loadUnityBuiltinResources } from './unityBuiltinResources.js'
import {
    projectUnityRuntimeCamera,
    projectUnityRuntimeLight,
    projectUnityRuntimeRenderSettings,
    selectUnityRuntimeRenderSettings,
} from './projectUnitySceneEnvironment.js'
import { normalizeUnityRuntimeAssemblyName, projectUnityRuntimeSerializedComponent } from './projectUnitySerializedComponent.js'
import { projectUnityRuntimeSerializedObject } from './projectUnityRuntimeSerializedObject.js'
import { selectUnityRuntimeSerializedObjects } from './selectUnityRuntimeSerializedObjects.js'
import { validateUnityRuntimeSceneDecodeOptions } from './unityRuntimeSceneDecodeOptions.js'
import { projectUnityRuntimeSourceIdentities } from './projectUnityRuntimeSourceIdentities.js'
import { projectUnityRuntimeRectTransform } from './projectUnityRuntimeRectTransform.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeBlendShapeWeights } from './projectUnityRuntimeBlendShapeWeights.js'
import { selectUnityRuntimeParticleShapeMeshReference } from './unityRuntimeParticleShapeMesh.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'
import { projectUnityRuntimeMediaAssets } from './projectUnityRuntimeMediaAssets.js'
import { projectUnityRuntimeSceneSprite } from './projectUnityRuntimeSprite.js'
import { projectUnityRuntimeSpriteMask } from './projectUnityRuntimeSpriteMask.js'
import { projectUnityRuntimeSpriteRenderer } from './projectUnityRuntimeSpriteRenderer.js'
import {
    projectUnityRuntimeCanvasScaler,
    projectUnityRuntimeUiImage,
    projectUnityRuntimeUiRawImage,
    projectUnityRuntimeUiVerticalLayoutGroup,
} from './projectUnityRuntimeUi.js'
import { projectUnityRuntimeTmpText } from './projectUnityRuntimeTmpText.js'
import { projectUnityRuntimeUiText } from './projectUnityRuntimeUiText.js'
import { projectUnityRuntimeTmpFontAsset } from './projectUnityRuntimeTmpFontAsset.js'
import { projectUnityRuntimeSpriteAtlasObject } from './projectUnityRuntimeSpriteAtlasObject.js'
import { collectUnityTypeTreePointers } from './collectUnityTypeTreePointers.js'
import { projectUnityRuntimeMaterial } from './projectUnityRuntimeMaterial.js'
import {
    hasUnityRuntimeTextureImageData,
    resolveUnityRuntimeSampledTexture,
} from './unityRuntimeMaterialTexture.js'
import {
    requiredUnityComponentSlotIndex,
    unityRuntimePPtr,
    unityRuntimeObjectClassName,
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'
import { resolveUnityRuntimeRootGameObjectGroups } from './unityRuntimeRootSelector.js'
import { collectUnityRuntimeExternalReferences } from './collectUnityRuntimeExternalReferences.js'
import {
    projectUnityRuntimeRendererMaterialSlots,
    projectUnityRuntimeRendererMeshVertexSpace,
} from './projectUnityRuntimeRendererSubMeshIndices.js'
import { isUnityRuntimeTmpMeshRenderer } from './isUnityRuntimeTmpMeshRenderer.js'
import {
    collectUnityRuntimeGameObjectHierarchy,
    requireUnityRuntimeTransform,
} from './unityRuntimeGameObjectHierarchy.js'

const objectId = unityRuntimeObjectId

function tuple3(value) {
    return [value.x, value.y, value.z]
}

function tuple4(value) {
    if ('w' in value) {
        return [value.x, value.y, value.z, value.w]
    }
    return [value.r, value.g, value.b, value.a]
}

function flatten(values, dimensions) {
    if (!values || values.length === 0) {
        return new Float32Array()
    }
    const flattened = new Float32Array(values.length * dimensions)
    let offset = 0
    for (const value of values) {
        for (let component = 0; component < dimensions; component++) {
            flattened[offset++] = value[component] ?? 0
        }
    }
    return flattened
}

function requirePointer(pointer, label) {
    const object = pointer.object
    if (!object) {
        throw new Error(
            `${label} points to a missing Unity object: ${pointer.fileID}:${pointer.pathID}`,
        )
    }
    return object
}

export function projectUnityRuntimeRendererReflection(renderer, label) {
    const usage = renderer.reflectionProbeUsage
    if (!Number.isInteger(usage) || usage < 0 || usage > 3) {
        throw new Error(`${label} reflection probe usage is invalid`)
    }
    const anchor = renderer.probeAnchor
    if (anchor.pathID === 0n) {
        if (anchor.fileID !== 0) {
            throw new Error(`${label} reflection probe anchor is unresolved`)
        }
        return { reflectionProbeUsage: usage, probeAnchorNodeId: null }
    }
    const anchorObject = requirePointer(anchor, `${label} reflection probe anchor`)
    if (unityRuntimeObjectClassName(anchorObject) !== 'Transform') {
        throw new Error(`${label} reflection probe anchor is not a Transform`)
    }
    return {
        reflectionProbeUsage: usage,
        probeAnchorNodeId: objectId(anchorObject),
    }
}

function findComponent(gameObject, className) {
    const matches = gameObject.components
        .map((pointer) => requirePointer(pointer, `${gameObject.name} component`))
        .filter((component) => unityRuntimeObjectClassName(component) === className)
    if (matches.length > 1) {
        throw new Error(`${gameObject.name} has multiple ${className} components`)
    }
    return matches[0] ?? null
}

function findComponents(gameObject, className) {
    return gameObject.components
        .map((pointer) => requirePointer(pointer, `${gameObject.name} component`))
        .filter((component) => unityRuntimeObjectClassName(component) === className)
}

function unityObjectInfo(object) {
    const assetFile = object.reader?.assetFile
    const info = assetFile?.getObjectByPathID(object.pathID)
    if (!info) {
        throw new Error(`Unity object info is absent: ${object.pathID}`)
    }
    return info
}

function unityObjectTypeTree(info) {
    const tree = info.assetFile.types[info.typeID]?.tree
    return !tree || tree === '(not present)' ? null : tree
}

function componentProjection(gameObject, transform, path, component) {
    return {
        id: objectId(component),
        sourceName: unityRuntimeObjectSourceName(component),
        serializedFileName: component.reader.assetFile.name,
        pathId: unityRuntimeObjectPathId(component),
        path,
        componentSlotIndex: requiredUnityComponentSlotIndex(gameObject, component),
        nodeId: objectId(transform),
    }
}

function collectSceneEnvironment(gameObjects) {
    const cameras = []
    const lights = []
    for (const { gameObject, transform, path } of gameObjects) {
        for (const camera of findComponents(gameObject, 'Camera')) {
            cameras.push(projectUnityRuntimeCamera(
                unityObjectInfo(camera).readTypeTreeObject(),
                componentProjection(gameObject, transform, path, camera),
            ))
        }
        for (const light of findComponents(gameObject, 'Light')) {
            const projected = projectUnityRuntimeLight(
                unityObjectInfo(light).readTypeTreeObject(),
                componentProjection(gameObject, transform, path, light),
            )
            lights.push(projected)
        }
    }
    return { cameras, lights }
}

const directlyProjectedComponentClasses = new Set([
    'Transform',
    'RectTransform',
    'MeshFilter',
    'MeshRenderer',
    'SkinnedMeshRenderer',
    'Camera',
    'Light',
])

function collectSerializedComponents(gameObjects, options) {
    const { timelineOnly, componentMeshScripts, projectScene } = options
    const componentObjects = new Map()
    const components = []
    const materials = new Map()
    const textures = new Map()
    const meshes = new Map()
    for (const { gameObject, transform, path } of gameObjects) {
        for (const pointer of gameObject.components) {
            const component = requirePointer(pointer, `${gameObject.name} component`)
            const info = unityObjectInfo(component)
            if (directlyProjectedComponentClasses.has(info.className)) continue
            const script = info.className === 'MonoBehaviour' ? component.script.object : null
            const fields = info.readTypeTreeObject()
            if (!timelineOnly && info.className === 'ReflectionProbe') {
                for (const field of ['m_CustomBakedTexture', 'm_BakedTexture']) {
                    const texture = resolveTypeTreeObject(
                        component, fields[field], `${info.className} ${field}`, true,
                    )
                    if (!texture) continue
                    if (unityRuntimeObjectClassName(texture) !== 'Cubemap') {
                        throw new Error(`${info.className} ${field} is not a Cubemap`)
                    }
                    textures.set(objectId(texture), texture)
                }
            }
            const typeTree = unityObjectTypeTree(info)
            if (!timelineOnly && typeTree) {
                for (const reference of collectUnityTypeTreePointers(
                    fields,
                    typeTree,
                    'PPtr<$Material>',
                )) {
                    const material = resolveTypeTreeObject(
                        component,
                        reference.value,
                        `${info.className} ${reference.path}`,
                        true,
                    )
                    if (!material) continue
                    if (unityRuntimeObjectClassName(material) !== 'Material') {
                        throw new Error(`${info.className} ${reference.path} is not a Material`)
                    }
                    materials.set(objectId(material), material)
                }
                collectSerializedTextureReferences(component, fields, typeTree, textures, false)
                if (script && componentMeshScripts?.some(({ namespace, className }) =>
                    script.namespace === namespace && script.className === className)) {
                    for (const reference of collectUnityTypeTreePointers(fields, typeTree, 'PPtr<$Mesh>')) {
                        const mesh = resolveTypeTreeObject(component, reference.value, `${script.className} ${reference.path}`, true)
                        if (mesh) meshes.set(objectId(mesh), mesh)
                    }
                }
            }
            if (projectScene) componentObjects.set(objectId(component), component)
            components.push(projectUnityRuntimeSerializedComponent(
                fields,
                {
                    ...componentProjection(gameObject, transform, path, component),
                    className: info.className,
                    ...(script ? { scriptType: projectUnityRuntimeMonoScriptType(script) } : {}),
                    script: script
                        ? {
                            assemblyName: script.assemblyName,
                            namespace: script.namespace,
                            className: script.className,
                        }
                        : null,
                },
            ))
        }
    }
    return { components, materials, textures, meshes, componentObjects }
}

function collectSerializedObjects(managers, options) {
    const { serializedObjects: selection, timelineOnly, timelineTextureTrackClasses } = options
    const objects = managers.flatMap((manager) =>
        manager
            .getObjectInfosByClass('MonoBehaviour')
            .filter((info) => serializedObjectSelected(info.object, selection))
            .map((info) => info.object),
    )
    return {
        objects: objects.map(projectUnityRuntimeSerializedObject),
        textures: collectUnityRuntimeSerializedObjectTextures(timelineOnly ? timelineTextureClips(objects, timelineTextureTrackClasses) : objects),
        animationClips: collectUnityRuntimeSerializedObjectAnimationClips(objects),
    }
}

function timelineTextureClips(objects, trackClasses) {
    if (!trackClasses?.length) return []
    const clips = new Map()
    for (const track of objects) {
        const className = track.script.object?.className
        if (!trackClasses.includes(className)) continue
        const { m_Clips } = unityObjectInfo(track).readTypeTreeObject()
        for (const clip of m_Clips) {
            const asset = resolveTypeTreeObject(track, clip.m_Asset, `${className} clip`, true)
            if (asset) clips.set(objectId(asset), asset)
        }
    }
    return [...clips.values()]
}

export function collectUnityRuntimeSerializedObjectAnimationClips(objects) {
    const clips = new Map()
    for (const object of objects) {
        const info = unityObjectInfo(object)
        const typeTree = unityObjectTypeTree(info)
        if (!typeTree) continue
        const fields = info.readTypeTreeObject()
        for (const reference of collectUnityTypeTreePointers(
            fields,
            typeTree,
            'PPtr<$AnimationClip>',
        )) {
            const clip = resolveTypeTreeObject(
                object,
                reference.value,
                `${unityRuntimeObjectClassName(object)} ${reference.path}`,
                true,
            )
            if (!clip) continue
            if (unityRuntimeObjectClassName(clip) !== 'AnimationClip') {
                throw new Error(
                    `${unityRuntimeObjectClassName(object)} ${reference.path} is not an AnimationClip`,
                )
            }
            clips.set(objectId(clip), clip)
        }
    }
    return clips
}

export function collectUnityRuntimeSourceAnimationClips(managers, sourceNames) {
    const clips = new Map()
    for (const sourceName of sourceNames) {
        const matches = managers.filter((manager) => manager.options?.name === sourceName)
        if (matches.length !== 1) {
            throw new Error(`Unity runtime animation clip source must resolve exactly once: ${sourceName}`)
        }
        const sourceClips = matches[0].getObjectInfosByClass('AnimationClip')
        if (sourceClips.length === 0) {
            throw new Error(`Unity runtime animation clip source is empty: ${sourceName}`)
        }
        for (const { object } of sourceClips) {
            clips.set(objectId(object), object)
        }
    }
    return clips
}

export function collectUnityRuntimeSerializedObjectTextures(objects) {
    const textures = new Map()
    for (const object of objects) {
        const info = unityObjectInfo(object)
        const typeTree = unityObjectTypeTree(info)
        if (!typeTree) continue
        const fields = info.readTypeTreeObject()
        collectSerializedTextureReferences(object, fields, typeTree, textures, true)
    }
    return textures
}

function collectSerializedTextureReferences(object, fields, typeTree, textures, strict) {
    for (const reference of collectUnityTypeTreePointers(fields, typeTree, 'PPtr<$Texture>')) {
        const texture = resolveTypeTreeObject(
            object,
            reference.value,
            `${unityRuntimeObjectClassName(object)} ${reference.path}`,
            true,
        )
        if (!texture) continue
        if (unityRuntimeObjectClassName(texture) !== 'Texture2D') {
            if (strict) {
                throw new Error(
                    `${unityRuntimeObjectClassName(object)} ${reference.path} is not a Texture2D`,
                )
            }
            continue
        }
        textures.set(objectId(texture), texture)
    }
}

export function serializedObjectSelected(object, selection) {
    if (selection === 'all') return true
    if (selection === 'none') return false
    const script = object.script.object
    return (
        script !== null &&
        selection.scripts.some(
            (candidate) =>
                candidate.assemblyName === normalizeUnityRuntimeAssemblyName(script.assemblyName) &&
                candidate.namespace === script.namespace &&
                candidate.className === script.className,
        )
    )
}

function collectAnimationRuntime(gameObjects, serializedObjectAnimationClips) {
    const clips = new Map(serializedObjectAnimationClips.map((clip) => [objectId(clip), clip]))
    const visitedControllers = new Set()
    const animators = []
    const legacyAnimations = []
    const addClipObject = (clip, label) => {
        if (unityRuntimeObjectClassName(clip) !== 'AnimationClip') {
            throw new Error(`${label} does not point to an AnimationClip`)
        }
        clips.set(objectId(clip), clip)
        return clip
    }
    const addClip = (pointer, label) => {
        return addClipObject(requirePointer(pointer, label), label)
    }
    const visitController = (controller) => {
        const id = objectId(controller)
        if (visitedControllers.has(id)) return
        visitedControllers.add(id)
        const controllerClassName = unityRuntimeObjectClassName(controller)
        if (controllerClassName === 'AnimatorController') {
            for (const pointer of controller.animationClips) {
                addClip(pointer, `${controller.name} animation clip`)
            }
            return
        }
        if (controllerClassName === 'AnimatorOverrideController') {
            visitController(requirePointer(controller.controller, `${controller.name} controller`))
            for (const override of controller.clips) {
                addClip(override.originalClip, `${controller.name} original animation clip`)
                addClip(override.overrideClip, `${controller.name} override animation clip`)
            }
            return
        }
        throw new Error(`Runtime Animator controller is unsupported: ${controllerClassName}`)
    }
    for (const { gameObject, transform, path } of gameObjects) {
        for (const animator of findComponents(gameObject, 'Animator')) {
            if (animator.controller.fileID === 0 && animator.controller.pathID === 0n) continue
            const runtimeController = requirePointer(
                animator.controller,
                `${gameObject.name} Animator controller`,
            )
            visitController(runtimeController)
            let controller = runtimeController
            const overrideClips = new Map()
            if (unityRuntimeObjectClassName(runtimeController) === 'AnimatorOverrideController') {
                controller = requirePointer(
                    runtimeController.controller,
                    `${runtimeController.name} controller`,
                )
                for (const override of runtimeController.clips) {
                    const original = requirePointer(
                        override.originalClip,
                        `${runtimeController.name} original animation clip`,
                    )
                    const replacement = requirePointer(
                        override.overrideClip,
                        `${runtimeController.name} override animation clip`,
                    )
                    overrideClips.set(objectId(original), replacement)
                }
            }
            if (unityRuntimeObjectClassName(controller) !== 'AnimatorController') {
                throw new Error(
                    `Runtime Animator controller is unsupported: ${unityRuntimeObjectClassName(controller)}`,
                )
            }
            animators.push({
                projection: {
                    ...componentProjection(
                        gameObject,
                        transform,
                        path,
                        animator,
                    ),
                    enabled: animator.enabled,
                    updateMode: animator.updateMode,
                    cullingMode: animator.cullingMode,
                },
                controller,
                clips: controller.animationClips.map((pointer) => {
                    const clip = requirePointer(pointer, `${controller.name} animation clip`)
                    return overrideClips.get(objectId(clip)) ?? clip
                }),
            })
        }
        for (const animation of findComponents(gameObject, 'Animation')) {
            const fields = unityObjectInfo(animation).readTypeTreeObject()
            const clipObjects = fields.m_Animations.map((pointer, index) =>
                addClipObject(
                    resolveTypeTreePointer(animation, pointer, `${gameObject.name} Animation clip`),
                    `${gameObject.name} Animation clip ${index}`,
                ),
            )
            const defaultClip =
                fields.m_Animation.m_FileID === 0 && String(fields.m_Animation.m_PathID) === '0'
                    ? null
                    : addClipObject(
                        resolveTypeTreePointer(
                            animation,
                            fields.m_Animation,
                            `${gameObject.name} default Animation clip`,
                        ),
                        `${gameObject.name} default Animation clip`,
                    )
            legacyAnimations.push({
                projection: {
                    ...componentProjection(gameObject, transform, path, animation),
                    enabled: Boolean(fields.m_Enabled),
                },
                defaultClip,
                clips: [...new Map(clipObjects.map((clip) => [objectId(clip), clip])).values()],
                wrapMode: fields.m_WrapMode,
            })
        }
    }
    const animationClips = [...clips.values()].map((clip) =>
        projectUnityRuntimeAnimationScriptTypes(projectUnityRuntimeAnimationClip(unityAnimationClipObjectTypeTree(clip), {
            id: objectId(clip),
            sourceName: unityRuntimeObjectSourceName(clip),
            serializedFileName: clip.reader.assetFile.name,
            pathId: unityRuntimeObjectPathId(clip),
        }), clip.reader.assetFile),
    )
    const projectedClips = new Map(animationClips.map((clip) => [clip.id, clip]))
    return {
        animationClips,
        animationPlayers: [
            ...projectUnityRuntimeAnimatorTracks(
                animators.map((animator) => ({
                    ...animator,
                    clips: animator.clips.map((clip) => {
                        const projected = projectedClips.get(objectId(clip))
                        if (!projected) {
                            throw new Error(`Runtime AnimationClip is unresolved: ${clip.name}`)
                        }
                        return projected
                    }),
                })),
            ).map((player) => ({ kind: 'animator', ...player })),
            ...legacyAnimations.flatMap((animation) => {
                if (!animation.projection.enabled) return []
                return [
                    {
                        kind: 'legacy-animation',
                        ...animation.projection,
                        updateMode: null,
                        cullingMode: null,
                        tracks: animation.clips.map((clip) => {
                            const projected = projectedClips.get(objectId(clip))
                            if (!projected) {
                                throw new Error(
                                    `Runtime AnimationClip is unresolved: ${clip.name}`,
                                )
                            }
                            return {
                                clipId: projected.id,
                                clipName: projected.name,
                                isDefault:
                                    animation.defaultClip !== null &&
                                    objectId(animation.defaultClip) === objectId(clip),
                                triggerTransitions: [],
                                loop:
                                    projected.muscleClip.loopTime ||
                                    projected.wrapMode === 2 ||
                                    animation.wrapMode === 2,
                            }
                        }),
                    },
                ]
            }),
        ],
    }
}

function collectRenderSettings(rootGameObject) {
    const assetFile = rootGameObject.reader?.assetFile
    const manager = assetFile?.context
    if (!manager) {
        throw new Error('Unity root GameObject has no AssetManager')
    }
    const settings = selectUnityRuntimeRenderSettings(
        manager.getObjectInfosByClass('RenderSettings'),
        assetFile,
    )
    if (settings === null) return null
    const fields = settings.readTypeTreeObject()
    const projected = projectUnityRuntimeRenderSettings(fields)
    const reflectionField = projected.defaultReflectionMode === 0
        ? 'm_GeneratedSkyboxReflection'
        : 'm_CustomReflection'
    const reflectionTexture = resolveTypeTreeObject(
        settings.object, fields[reflectionField], `RenderSettings ${reflectionField}`, true,
    )
    if (reflectionTexture && unityRuntimeObjectClassName(reflectionTexture) !== 'Cubemap') {
        throw new Error(`RenderSettings ${reflectionField} is not a Cubemap`)
    }
    return {
        settings: {
            ...projected,
            reflectionTextureId: reflectionTexture === null ? null : objectId(reflectionTexture),
        },
        reflectionTexture,
    }
}

function collectHierarchy(rootGameObject, parentId = null, siblingIndex = 0) {
    const hierarchy = collectUnityRuntimeGameObjectHierarchy(rootGameObject)
    const rootId = objectId(hierarchy[0].transform)
    const nodes = hierarchy.map(
        ({ gameObject, transform, path, parentId: ownParentId, siblingIndex: ownSiblingIndex }) => {
        const id = objectId(transform)
        const rectTransform = unityRuntimeObjectClassName(transform) === 'RectTransform'
            ? projectUnityRuntimeRectTransform(unityObjectInfo(transform).readTypeTreeObject(), id)
            : null
        return {
            id,
            parentId: id === rootId ? parentId : ownParentId,
            sourceName: unityRuntimeObjectSourceName(transform),
            serializedFileName: transform.reader.assetFile.name,
            path,
            gameObjectPathId: unityRuntimeObjectPathId(gameObject),
            transformPathId: unityRuntimeObjectPathId(transform),
            transformComponentSlotIndex: requiredUnityComponentSlotIndex(gameObject, transform),
            name: gameObject.name,
            siblingIndex: id === rootId ? siblingIndex : ownSiblingIndex,
            layer: gameObject.layer,
            tag: gameObject.tag,
            active: gameObject.isActive,
            rectTransform,
            position: tuple3(transform.localPosition),
            rotation: tuple4(transform.localRotation),
            scale: tuple3(transform.localScale),
        }
    })
    const gameObjects = hierarchy.map(({ gameObject, transform, path }) => ({
        gameObject,
        transform,
        path,
    }))
    return { nodes, gameObjects }
}

function collectRootHierarchy(selector, rootGameObjects) {
    if (rootGameObjects.length === 1) return collectHierarchy(rootGameObjects[0])
    const rootNodeId = `unity-scene:${selector.assetName}`
    const serializedFileName = rootGameObjects[0].reader.assetFile.name
    const hierarchies = rootGameObjects.map((root, index) =>
        collectHierarchy(root, rootNodeId, index),
    )
    return {
        nodes: [
            {
                id: rootNodeId,
                parentId: null,
                sourceName: selector.assetName,
                serializedFileName,
                path: selector.assetName,
                gameObjectPathId: '0',
                transformPathId: '0',
                transformComponentSlotIndex: -1,
                name: selector.assetName,
                siblingIndex: 0,
                layer: 0,
                tag: 0,
                active: true,
                rectTransform: null,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            },
            ...hierarchies.flatMap(({ nodes }) => nodes),
        ],
        gameObjects: hierarchies.flatMap(({ gameObjects }) => gameObjects),
    }
}

function collectHumanoidRigs(gameObjects) {
    const nodeIdByPath = new Map(
        gameObjects.map(({ transform, path }) => [path, objectId(transform)]),
    )
    return gameObjects.flatMap(({ gameObject, transform, path }) => {
        const animator = findComponent(gameObject, 'Animator')
        if (!animator) return []
        const avatar = animator.avatar.object
        if (!avatar || avatar.avatar.human.humanBoneIndex.every((index) => index < 0)) {
            return []
        }
        return [projectUnityHumanoidRig({
            animatorNodeId: objectId(transform),
            animatorPath: path,
            avatarId: objectId(avatar),
            avatar,
            nodeIdByPath,
        })]
    })
}

function resolveTypeTreePointer(component, pointer, label) {
    const assetFile = component.reader.assetFile
    const manager = assetFile?.context
    if (!assetFile || !manager) {
        throw new Error(`${label} has no source AssetFile`)
    }
    const fileID = pointer.fileID ?? pointer.m_FileID
    const rawPathID = pointer.pathID ?? pointer.m_PathID
    if (
        !Number.isSafeInteger(fileID) ||
        (typeof rawPathID !== 'string' &&
            typeof rawPathID !== 'number' &&
            typeof rawPathID !== 'bigint')
    ) {
        throw new Error(`${label} pointer is invalid`)
    }
    const pathID = BigInt(rawPathID)
    const object = manager.resolvePPtr(assetFile, fileID, pathID)
    if (!object) {
        throw new Error(`${label} points to a missing Unity object: ${fileID}:${pathID}`)
    }
    return object
}

function projectBounds(bounds) {
    return {
        center: tuple3(bounds.center),
        extents: tuple3(bounds.extent),
    }
}

function projectBlendShapes(mesh) {
    if (!mesh.shapes?.channels?.length) {
        return []
    }
    const vertexCount = mesh.vertices.length
    return mesh.shapes.channels.map((channel) => ({
        name: channel.name,
        frames: Array.from({ length: channel.frameCount }, (_, frameOffset) => {
            const frameIndex = channel.frameIndex + frameOffset
            const frame = mesh.shapes.shapes[frameIndex]
            if (!frame) {
                throw new Error(`Blend shape frame is missing: ${mesh.name}/${channel.name}/${frameIndex}`)
            }
            const deltaVertices = new Float32Array(vertexCount * 3)
            const deltaNormals = new Float32Array(vertexCount * 3)
            const deltaTangents = new Float32Array(vertexCount * 3)
            for (let index = frame.firstVertex; index < frame.firstVertex + frame.vertexCount; index++) {
                const delta = mesh.shapes.vertices[index]
                if (!delta || delta.index >= vertexCount) {
                    throw new Error(`Blend shape vertex is invalid: ${mesh.name}/${channel.name}/${index}`)
                }
                const target = delta.index * 3
                deltaVertices.set(tuple3(delta.vertex), target)
                deltaNormals.set(tuple3(delta.normal), target)
                deltaTangents.set(tuple3(delta.tangent), target)
            }
            return {
                weight: mesh.shapes.fullWeights[frameIndex] ?? 100,
                deltaVertices,
                deltaNormals,
                deltaTangents,
            }
        }),
    }))
}

export async function projectUnityRuntimeMesh(mesh) {
    await mesh.process()
    const subMeshes = []
    let indexOffset = 0
    for (const subMesh of mesh.subMeshes) {
        const nextOffset = indexOffset + subMesh.indexCount
        subMeshes.push({
            topology: 'triangles',
            indices: Uint32Array.from(mesh.indices.slice(indexOffset, nextOffset)),
        })
        indexOffset = nextOffset
    }
    if (indexOffset !== mesh.indices.length) {
        throw new Error(`Mesh sub-mesh index counts differ: ${mesh.name}`)
    }
    const bindPoses = new Float32Array((mesh.bindPose?.length ?? 0) * 16)
    mesh.bindPose?.forEach((matrix, index) => bindPoses.set(matrix.values, index * 16))
    const boneNameHashes = Uint32Array.from(mesh.boneNameHashes ?? [])
    if (bindPoses.length > 0 && boneNameHashes.length * 16 !== bindPoses.length) {
        throw new Error(`Mesh bind pose and bone hash counts differ: ${mesh.name}`)
    }
    const boneIndices = new Uint32Array((mesh.skin?.length ?? 0) * 4)
    const boneWeights = new Float32Array((mesh.skin?.length ?? 0) * 4)
    const influenceCounts = new Uint8Array(mesh.skin?.length ?? 0)
    const weightDimension = mesh.vertexData?.channels?.[12]?.dimension
    const indexDimension = mesh.vertexData?.channels?.[13]?.dimension
    const influenceCount =
        weightDimension === 0 && indexDimension === 1
            ? 1
            : Number.isInteger(weightDimension) && weightDimension > 0
              ? weightDimension
              : 4
    mesh.skin?.forEach((skin, index) => {
        boneIndices.set(skin.boneIndex, index * 4)
        boneWeights.set(skin.weight, index * 4)
        influenceCounts[index] = influenceCount
    })
    return {
        id: objectId(mesh),
        sourceName: unityRuntimeObjectSourceName(mesh),
        pathId: unityRuntimeObjectPathId(mesh),
        name: mesh.name,
        indexFormat: mesh.use16BitIndices ? 'UInt16' : 'UInt32',
        positions: flatten(mesh.vertices, 3),
        normals: flatten(mesh.normals, 3),
        tangents: flatten(mesh.tangents, 4),
        uv0: flatten(mesh.uv0, 2),
        uv1: flatten(mesh.uv1, 2),
        uv2: flatten(mesh.uv2, 2),
        uv3: flatten(mesh.uv3, 2),
        uv4: flatten(mesh.uv4, 2),
        uv5: flatten(mesh.uv5, 2),
        uv6: flatten(mesh.uv6, 2),
        uv7: flatten(mesh.uv7, 2),
        colors: flatten(mesh.colors, 4),
        subMeshes,
        bounds: projectBounds(mesh.localAABB),
        skin:
            bindPoses.length === 0
                ? { kind: 'none' }
                : {
                    kind: 'four-bones-per-vertex',
                    bindPoses,
                    boneNameHashes,
                    influenceCounts,
                    boneIndices,
                    boneWeights,
                },
        blendShapes: projectBlendShapes(mesh),
    }
}

function rendererMaterials(renderer, pointers, materials) {
    return pointers.map((pointer) => {
        const material = requirePointer(
            pointer,
            `${unityRuntimeObjectClassName(renderer)} material`,
        )
        materials.set(objectId(material), material)
        return objectId(material)
    })
}

function rendererMaterialSelection(renderer, materials, meshSubMeshCount) {
    const slots = projectUnityRuntimeRendererMaterialSlots(renderer, meshSubMeshCount)
    return {
        materialIds: rendererMaterials(
            renderer,
            slots.map(({ pointer }) => pointer),
            materials,
        ),
        subMeshIndices: slots.map(({ subMeshIndex }) => subMeshIndex),
    }
}

function typeTreePointer(value, label) {
    if (!value || typeof value !== 'object' || !Number.isInteger(value.m_FileID)) {
        throw new Error(`${label} PPtr is invalid`)
    }
    const pathId = typeof value.m_PathID === 'bigint' ? value.m_PathID : BigInt(value.m_PathID)
    return { fileID: value.m_FileID, pathID: pathId }
}

function resolveTypeTreeObject(component, value, label, optional = false) {
    const pointer = typeTreePointer(value, label)
    if (pointer.pathID === 0n) {
        if (pointer.fileID !== 0 || !optional) throw new Error(`${label} PPtr is unresolved`)
        return null
    }
    return resolveTypeTreePointer(component, pointer, label)
}

function typeTreeRendererMaterials(component, fields, materials) {
    const componentClassName = unityRuntimeObjectClassName(component)
    if (!Array.isArray(fields.m_Materials)) {
        throw new Error(`${componentClassName} materials are invalid`)
    }
    return fields.m_Materials.map((value, index) => {
        const material = resolveTypeTreeObject(
            component,
            value,
            `${componentClassName} material ${index}`,
            true,
        )
        if (!material) return null
        if (unityRuntimeObjectClassName(material) !== 'Material') {
            throw new Error(`${componentClassName} material ${index} is not a Material`)
        }
        materials.set(objectId(material), material)
        return objectId(material)
    })
}

function resolveParticleShapeMesh(particleSystem, shapeModule, gameObjectName) {
    const reference = selectUnityRuntimeParticleShapeMeshReference(shapeModule)
    if (!reference) return null
    const target = resolveTypeTreeObject(
        particleSystem,
        reference.pointer,
        `${gameObjectName} particle shape ${reference.kind}`,
        true,
    )
    if (!target) return null
    const targetClassName = unityRuntimeObjectClassName(target)
    if (reference.kind === 'mesh') {
        if (targetClassName !== 'Mesh') {
            throw new Error(`${gameObjectName} particle shape is not a Mesh`)
        }
        return target
    }
    if (reference.kind === 'mesh-renderer') {
        if (targetClassName !== 'MeshRenderer') {
            throw new Error(`${gameObjectName} particle shape is not a MeshRenderer`)
        }
        const rendererGameObject = requirePointer(
            target.gameObject,
            `${gameObjectName} particle shape MeshRenderer GameObject`,
        )
        const meshFilter = findComponent(rendererGameObject, 'MeshFilter')
        if (!meshFilter) {
            throw new Error(`${gameObjectName} particle shape MeshFilter is absent`)
        }
        return requirePointer(meshFilter.mesh, `${gameObjectName} particle shape Mesh`)
    }
    if (targetClassName !== 'SkinnedMeshRenderer') {
        throw new Error(`${gameObjectName} particle shape is not a SkinnedMeshRenderer`)
    }
    return requirePointer(target.mesh, `${gameObjectName} particle shape skinned Mesh`)
}

function collectRenderers(gameObjects, projectUiImage) {
    const renderers = []
    const unrenderedRendererReferences = []
    const meshes = new Map()
    const materials = new Map()
    const textures = new Map()
    const sprites = new Map()
    const particleSystems = []
    const uiImages = []
    const canvasScalers = []
    const uiVerticalLayoutGroups = []
    const uiTexts = []
    const fonts = new Map()
    const tmpTexts = []
    const tmpSpriteAssets = new Map()
    const tmpFontAssets = new Map()
    for (const { gameObject, transform, path } of gameObjects) {
        const skinnedRenderer = findComponent(gameObject, 'SkinnedMeshRenderer')
        if (skinnedRenderer) {
            const mesh = skinnedRenderer.mesh.fileID === 0 && skinnedRenderer.mesh.pathID === 0n
                ? null
                : requirePointer(skinnedRenderer.mesh, `${gameObject.name} skinned mesh`)
            const { materialIds, subMeshIndices } = mesh === null
                ? { materialIds: [], subMeshIndices: [] }
                : rendererMaterialSelection(skinnedRenderer, materials, mesh.subMeshes.length)
            if (materialIds.length === 0) {
                unrenderedRendererReferences.push({
                    kind: 'skinned-mesh-renderer',
                    id: objectId(skinnedRenderer),
                    serializedFileName: skinnedRenderer.reader.assetFile.name,
                    rendererPathId: unityRuntimeObjectPathId(skinnedRenderer),
                    nodeId: objectId(transform),
                    meshFilterPathId: null,
                    boneNodeIds: skinnedRenderer.bones.map((pointer) =>
                        objectId(requirePointer(pointer, `${gameObject.name} renderer bone`)),
                    ),
                })
                continue
            }
            meshes.set(objectId(mesh), mesh)
            const reflection = projectUnityRuntimeRendererReflection(
                skinnedRenderer,
                `${gameObject.name} skinned renderer`,
            )
            renderers.push({
                kind: 'skinned-mesh-renderer',
                id: objectId(skinnedRenderer),
                sourceName: unityRuntimeObjectSourceName(skinnedRenderer),
                serializedFileName: skinnedRenderer.reader.assetFile.name,
                path,
                rendererOrder: renderers.length,
                rendererPathId: unityRuntimeObjectPathId(skinnedRenderer),
                gameObjectPathId: unityRuntimeObjectPathId(gameObject),
                componentSlotIndex: requiredUnityComponentSlotIndex(gameObject, skinnedRenderer),
                nodeId: objectId(transform),
                meshId: objectId(mesh),
                meshPointer: unityRuntimePPtr(skinnedRenderer.mesh, `${gameObject.name} Mesh`),
                materialIds,
                subMeshIndices,
                boneNodeIds: skinnedRenderer.bones.map((pointer) =>
                    objectId(requirePointer(pointer, `${gameObject.name} renderer bone`)),
                ),
                bonePointers: skinnedRenderer.bones.map((pointer, index) =>
                    unityRuntimePPtr(pointer, `${gameObject.name} bone ${index}`),
                ),
                rootBoneNodeId: objectId(requirePointer(skinnedRenderer.rootBone, `${gameObject.name} root bone`)),
                rootBonePointer: unityRuntimePPtr(skinnedRenderer.rootBone, `${gameObject.name} root bone`),
                enabled: skinnedRenderer.enabled,
                ...reflection,
                blendShapeWeights: projectUnityRuntimeBlendShapeWeights(skinnedRenderer, mesh),
                bounds: projectBounds(skinnedRenderer.localAABB),
            })
        }
        const meshRenderer = findComponent(gameObject, 'MeshRenderer')
        const meshFilter = findComponent(gameObject, 'MeshFilter')
        if (
            !isUnityRuntimeTmpMeshRenderer(gameObject, meshRenderer, meshFilter) &&
            meshRenderer
        ) {
            if (!meshFilter) {
                throw new Error(`${gameObject.name} has an incomplete static mesh renderer`)
            }
            if (meshFilter.mesh.fileID === 0 && meshFilter.mesh.pathID === 0n) continue
            const mesh = requirePointer(meshFilter.mesh, `${gameObject.name} static mesh`)
            const { materialIds, subMeshIndices } = rendererMaterialSelection(
                meshRenderer,
                materials,
                mesh.subMeshes.length,
            )
            if (materialIds.length === 0) {
                unrenderedRendererReferences.push({
                    kind: 'static-mesh-renderer',
                    id: objectId(meshRenderer),
                    serializedFileName: meshRenderer.reader.assetFile.name,
                    rendererPathId: unityRuntimeObjectPathId(meshRenderer),
                    nodeId: objectId(transform),
                    meshFilterPathId: unityRuntimeObjectPathId(meshFilter),
                    boneNodeIds: [],
                })
                continue
            }
            meshes.set(objectId(mesh), mesh)
            const reflection = projectUnityRuntimeRendererReflection(
                meshRenderer,
                `${gameObject.name} static renderer`,
            )
            renderers.push({
                kind: 'static-mesh-renderer',
                id: objectId(meshRenderer),
                sourceName: unityRuntimeObjectSourceName(meshRenderer),
                serializedFileName: meshRenderer.reader.assetFile.name,
                path,
                rendererOrder: renderers.length,
                rendererPathId: unityRuntimeObjectPathId(meshRenderer),
                gameObjectPathId: unityRuntimeObjectPathId(gameObject),
                meshFilterPathId: unityRuntimeObjectPathId(meshFilter),
                meshFilterComponentSlotIndex: requiredUnityComponentSlotIndex(
                    gameObject,
                    meshFilter,
                ),
                componentSlotIndex: requiredUnityComponentSlotIndex(gameObject, meshRenderer),
                nodeId: objectId(transform),
                meshId: objectId(mesh),
                meshPointer: unityRuntimePPtr(meshFilter.mesh, `${gameObject.name} Mesh`),
                materialIds,
                meshVertexSpace: projectUnityRuntimeRendererMeshVertexSpace(meshRenderer),
                subMeshIndices,
                enabled: meshRenderer.enabled,
                ...reflection,
            })
        }
        for (const particleSystem of findComponents(gameObject, 'ParticleSystem')) {
            const fields = unityObjectInfo(particleSystem).readTypeTreeObject()
            const shapeMesh = resolveParticleShapeMesh(
                particleSystem,
                fields.ShapeModule,
                gameObject.name,
            )
            if (shapeMesh) {
                meshes.set(objectId(shapeMesh), shapeMesh)
            }
            particleSystems.push({
                ...componentProjection(gameObject, transform, path, particleSystem),
                shapeMeshId: shapeMesh ? objectId(shapeMesh) : null,
            })
        }
        for (const particleRenderer of findComponents(gameObject, 'ParticleSystemRenderer')) {
            const fields = unityObjectInfo(particleRenderer).readTypeTreeObject()
            const mesh = resolveTypeTreeObject(
                particleRenderer,
                fields.m_Mesh,
                `${gameObject.name} particle renderer mesh`,
                true,
            )
            if (mesh) {
                if (unityRuntimeObjectClassName(mesh) !== 'Mesh') {
                    throw new Error(`${gameObject.name} particle renderer mesh is not a Mesh`)
                }
                meshes.set(objectId(mesh), mesh)
            }
            renderers.push({
                kind: 'particle-system-renderer',
                ...componentProjection(gameObject, transform, path, particleRenderer),
                rendererOrder: renderers.length,
                rendererPathId: unityRuntimeObjectPathId(particleRenderer),
                gameObjectPathId: unityRuntimeObjectPathId(gameObject),
                materialIds: typeTreeRendererMaterials(particleRenderer, fields, materials),
                meshId: mesh ? objectId(mesh) : null,
                enabled: Boolean(fields.m_Enabled),
            })
        }
        for (const className of ['SpriteRenderer', 'SpriteMask']) {
            for (const spriteRenderer of findComponents(gameObject, className)) {
                const fields = unityObjectInfo(spriteRenderer).readTypeTreeObject()
                const sprite = resolveTypeTreeObject(
                    spriteRenderer,
                    fields.m_Sprite,
                    `${gameObject.name} ${className} sprite`,
                    true,
                )
                if (sprite) {
                    if (unityRuntimeObjectClassName(sprite) !== 'Sprite') {
                        throw new Error(`${gameObject.name} ${className} target is not a Sprite`)
                    }
                    sprites.set(objectId(sprite), sprite)
                }
                renderers.push({
                    kind: className === 'SpriteRenderer' ? 'sprite-renderer' : 'sprite-mask',
                    ...componentProjection(gameObject, transform, path, spriteRenderer),
                    rendererOrder: renderers.length,
                    rendererPathId: unityRuntimeObjectPathId(spriteRenderer),
                    gameObjectPathId: unityRuntimeObjectPathId(gameObject),
                    materialIds: typeTreeRendererMaterials(spriteRenderer, fields, materials),
                    spriteId: sprite ? objectId(sprite) : null,
                    enabled: Boolean(fields.m_Enabled),
                    ...(className === 'SpriteRenderer'
                        ? projectUnityRuntimeSpriteRenderer(fields)
                        : projectUnityRuntimeSpriteMask(fields)),
                })
            }
        }
        for (const component of findComponents(gameObject, 'MonoBehaviour')) {
            const script = component.script.object
            const scriptClassName = script?.className
            const scriptNamespace = script?.namespace
            const info = unityObjectInfo(component)
            const fields = info.readTypeTreeObject()
            const typeTree = unityObjectTypeTree(info)
            const spriteReferences = typeTree
                ? collectUnityTypeTreePointers(fields, typeTree, 'PPtr<Sprite>')
                : []
            for (const reference of spriteReferences) {
                const sprite = resolveTypeTreeObject(
                    component,
                    reference.value,
                    `${gameObject.name} ${reference.path}`,
                    true,
                )
                if (sprite) {
                    if (unityRuntimeObjectClassName(sprite) !== 'Sprite') {
                        throw new Error(`${gameObject.name} ${reference.path} is not a Sprite`)
                    }
                    sprites.set(objectId(sprite), sprite)
                }
            }
            if (
                scriptClassName === 'CanvasScaler' &&
                scriptNamespace === 'UnityEngine.UI'
            ) {
                canvasScalers.push({
                    ...componentProjection(gameObject, transform, path, component),
                    ...projectUnityRuntimeCanvasScaler(fields),
                })
                continue
            }
            if (
                scriptClassName === 'VerticalLayoutGroup' &&
                scriptNamespace === 'UnityEngine.UI'
            ) {
                uiVerticalLayoutGroups.push({
                    ...componentProjection(gameObject, transform, path, component),
                    ...projectUnityRuntimeUiVerticalLayoutGroup(fields),
                })
                continue
            }
            if (
                scriptClassName === 'Text' &&
                scriptNamespace === 'UnityEngine.UI'
            ) {
                const { fontPointer, ...text } = projectUnityRuntimeUiText(fields)
                const font = resolveTypeTreeObject(
                    component,
                    fontPointer,
                    `${gameObject.name} Unity UI Text font`,
                )
                if (unityRuntimeObjectClassName(font) !== 'Font') {
                    throw new Error(`${gameObject.name} Unity UI Text font is invalid`)
                }
                fonts.set(objectId(font), font)
                uiTexts.push({
                    ...componentProjection(gameObject, transform, path, component),
                    ...text,
                    fontAssetId: objectId(font),
                })
                continue
            }
            if (
                (scriptClassName === 'TextMeshPro' ||
                    scriptClassName === 'TextMeshProUGUI') &&
                scriptNamespace === 'TMPro'
            ) {
                const { fontAssetPointer, materialPointer, spriteAssetPointer, ...text } =
                    projectUnityRuntimeTmpText(fields)
                const fontAsset = resolveTypeTreeObject(
                    component,
                    fontAssetPointer,
                    `${gameObject.name} TMP font asset`,
                )
                const material = resolveTypeTreeObject(
                    component,
                    materialPointer,
                    `${gameObject.name} TMP material`,
                )
                const spriteAsset = resolveTypeTreeObject(
                    component,
                    spriteAssetPointer,
                    `${gameObject.name} TMP sprite asset`,
                    true,
                )
                if (unityRuntimeObjectClassName(fontAsset) !== 'MonoBehaviour') {
                    throw new Error(`${gameObject.name} TMP font asset is invalid`)
                }
                if (unityRuntimeObjectClassName(material) !== 'Material') {
                    throw new Error(`${gameObject.name} TMP material is invalid`)
                }
                if (
                    spriteAsset &&
                    unityRuntimeObjectClassName(spriteAsset) !== 'MonoBehaviour'
                ) {
                    throw new Error(`${gameObject.name} TMP sprite asset is invalid`)
                }
                if (spriteAsset) tmpSpriteAssets.set(objectId(spriteAsset), spriteAsset)
                tmpFontAssets.set(objectId(fontAsset), fontAsset)
                materials.set(objectId(material), material)
                tmpTexts.push({
                    ...componentProjection(gameObject, transform, path, component),
                    ...text,
                    fontAssetId: objectId(fontAsset),
                    materialId: objectId(material),
                    spriteAssetId: spriteAsset ? objectId(spriteAsset) : null,
                })
                continue
            }
            if (
                scriptClassName === 'RawImage' &&
                scriptNamespace === 'UnityEngine.UI'
            ) {
                const { materialPointer, texturePointer, ...rawImage } =
                    projectUnityRuntimeUiRawImage(fields)
                const material = resolveTypeTreeObject(
                    component,
                    materialPointer,
                    `${gameObject.name} Unity UI RawImage material`,
                    true,
                )
                const texture = resolveTypeTreeObject(
                    component,
                    texturePointer,
                    `${gameObject.name} Unity UI RawImage texture`,
                    true,
                )
                if (material) {
                    if (unityRuntimeObjectClassName(material) !== 'Material') {
                        throw new Error(`${gameObject.name} Unity UI RawImage material is invalid`)
                    }
                    materials.set(objectId(material), material)
                }
                if (texture) {
                    if (unityRuntimeObjectClassName(texture) !== 'Texture2D') {
                        throw new Error(`${gameObject.name} Unity UI RawImage texture is invalid`)
                    }
                    textures.set(objectId(texture), texture)
                }
                uiImages.push({
                    ...componentProjection(gameObject, transform, path, component),
                    ...rawImage,
                    materialId: material ? objectId(material) : null,
                    textureId: texture ? objectId(texture) : null,
                })
                continue
            }
            const projectedImage = scriptClassName === 'Image' && scriptNamespace === 'UnityEngine.UI'
                ? projectUnityRuntimeUiImage(fields)
                : script && projectUiImage?.(scriptNamespace, scriptClassName, fields)
            if (!projectedImage) continue
            const { materialPointer, spritePointer, ...image } = projectedImage
            const material = resolveTypeTreeObject(
                component,
                materialPointer,
                `${gameObject.name} Unity UI Image material`,
                true,
            )
            const sprite = resolveTypeTreeObject(
                component,
                spritePointer,
                `${gameObject.name} Unity UI Image sprite`,
                true,
            )
            if (sprite) {
                if (unityRuntimeObjectClassName(sprite) !== 'Sprite') {
                    throw new Error(`${gameObject.name} Unity UI Image target is not a Sprite`)
                }
                sprites.set(objectId(sprite), sprite)
            }
            if (material) {
                if (unityRuntimeObjectClassName(material) !== 'Material') {
                    throw new Error(`${gameObject.name} Unity UI Image material is invalid`)
                }
                materials.set(objectId(material), material)
            }
            uiImages.push({
                ...componentProjection(gameObject, transform, path, component),
                ...image,
                materialId: material ? objectId(material) : null,
                spriteId: sprite ? objectId(sprite) : null,
            })
        }
    }
    return {
        renderers,
        unrenderedRendererReferences,
        meshes,
        materials,
        textures,
        sprites,
        particleSystems,
        uiImages,
        canvasScalers,
        uiVerticalLayoutGroups,
        uiTexts,
        fonts,
        tmpTexts,
        tmpSpriteAssets,
        tmpFontAssets,
    }
}

function projectReferencedResource(object) {
    return {
        id: objectId(object),
        sourceName: unityRuntimeObjectSourceName(object),
        serializedFileName: object.reader.assetFile.name,
        pathId: unityRuntimeObjectPathId(object),
        name: object.name,
    }
}

export function projectUnityRuntimePrefabGraph(managers, sources, rawRootSelector, options) {
    const { selector, rootGameObjects } = resolveUnityRuntimeRootGameObjectGroups(
        managers,
        [rawRootSelector],
    )[0]
    if (rootGameObjects.length !== 1) {
        throw new Error(
            `Unity runtime Prefab root must resolve exactly once: ${selector.assetName} (${rootGameObjects.length})`,
        )
    }
    const hierarchy = collectRootHierarchy(selector, rootGameObjects)
    const collected = collectRenderers(hierarchy.gameObjects, options?.projectUiImage)
    return {
        kind: 'unity-runtime-prefab-graph',
        rootAssetName: selector.assetName,
        sources: projectUnityRuntimeSourceIdentities(sources, managers).map((source, index) => ({
            ...source,
            targetPlatform: managers[index]?.getMetadata().targetPlatform ?? null,
        })),
        rootNodeId: hierarchy.nodes[0].id,
        nodes: hierarchy.nodes,
        renderers: collected.renderers,
        unrenderedRendererReferences: collected.unrenderedRendererReferences,
        meshes: [...collected.meshes.values()].map((mesh) => ({
            ...projectReferencedResource(mesh),
            subMeshCount: mesh.subMeshes.length,
        })),
        materials: [...collected.materials.values()].map(projectReferencedResource),
    }
}

async function projectUnityRuntimeScene(
    managers,
    sharedSceneData,
    serializedObjectTextures,
    serializedObjectAnimationClips,
    rootSelector,
    rootGameObjects,
    includedResources,
    hierarchy,
    decodeOptions,
) {
    const { nodes, gameObjects } = hierarchy
    if (decodeOptions.timelineOnly) {
        const { components, componentObjects } = collectSerializedComponents(gameObjects, decodeOptions)
        const scene = {
            kind: 'unity-runtime-scene',
            rootAssetName: rootSelector.assetName,
            ...sharedSceneData,
            rootNodeId:
                rootGameObjects.length === 1
                    ? objectId(requireUnityRuntimeTransform(rootGameObjects[0]))
                    : `unity-scene:${rootSelector.assetName}`,
            nodes,
            serializedComponents: components,
            serializedObjects: selectUnityRuntimeSerializedObjects(sharedSceneData.serializedObjects, components),
            ...collectAnimationRuntime([], serializedObjectAnimationClips),
            textures: await projectSceneTextures(serializedObjectTextures.values(), decodeOptions),
            cameras: [], lights: [], renderSettings: null,
            meshes: [], renderers: [], unrenderedRendererReferences: [], particleSystems: [],
            uiImages: [], canvasScalers: [], uiVerticalLayoutGroups: [], uiTexts: [],
            fonts: [], tmpTexts: [], tmpSpriteAtlases: [], tmpFontAssets: [],
            sprites: [], materials: [], humanoidRigs: [],
        }
        return projectSceneExtension(scene, decodeOptions, componentObjects)
    }
    const collected = collectRenderers(gameObjects, decodeOptions.projectUiImage)
    const environment = collectSceneEnvironment(gameObjects)
    const renderSettings = collectRenderSettings(rootGameObjects[0])
    const serializedComponents = collectSerializedComponents(gameObjects, decodeOptions)
    for (const [id, mesh] of serializedComponents.meshes) {
        collected.meshes.set(id, mesh)
    }
    for (const [id, material] of serializedComponents.materials) {
        collected.materials.set(id, material)
    }
    const includedTextures = new Map()
    for (const resource of includedResources) {
        const className = unityRuntimeObjectClassName(resource)
        if (className === 'Material') collected.materials.set(objectId(resource), resource)
        else if (className === 'Mesh') collected.meshes.set(objectId(resource), resource)
        else if (className === 'Sprite') collected.sprites.set(objectId(resource), resource)
        else if (className === 'Texture2D') includedTextures.set(objectId(resource), resource)
        else throw new Error(`Unity runtime included resource class is unsupported: ${className}`)
    }
    const meshValues = [...collected.meshes.values()]
    const materialValues = [...collected.materials.values()]
    const projectedMaterials = materialValues.map((material) => {
        return projectUnityRuntimeMaterial(material, decodeOptions.projectMaterial)
    })
    const textureObjects = new Map([
        ...serializedObjectTextures,
        ...serializedComponents.textures,
        ...includedTextures,
        ...collected.textures,
    ])
    if (renderSettings?.reflectionTexture) {
        textureObjects.set(objectId(renderSettings.reflectionTexture), renderSettings.reflectionTexture)
    }
    for (const material of materialValues) {
        for (const { key, value } of material.savedProperties.texEnvs) {
            const texture = resolveUnityRuntimeSampledTexture(
                value.texture,
                `Material ${material.name} ${key}`,
            )
            if (texture && hasUnityRuntimeTextureImageData(texture)) {
                textureObjects.set(objectId(texture), texture)
            }
        }
    }
    const sprites = [...collected.sprites.values()].map(projectUnityRuntimeSceneSprite)
    for (const { texture } of sprites) {
        textureObjects.set(objectId(texture), texture)
    }
    const [meshes, projectedTextures, projectedTmpSpriteAtlases] = await Promise.all([
        Promise.all(meshValues.map(projectUnityRuntimeMesh)),
        projectSceneTextures(textureObjects.values(), decodeOptions),
        Promise.all(
            [...collected.tmpSpriteAssets.values()].map(async (spriteAsset) => ({
                identity: {
                    id: objectId(spriteAsset),
                    sourceName: unityRuntimeObjectSourceName(spriteAsset),
                    serializedFileName: spriteAsset.reader.assetFile.name,
                    pathId: unityRuntimeObjectPathId(spriteAsset),
                },
                atlas: await projectUnityRuntimeSpriteAtlasObject(spriteAsset),
            })),
        ),
    ])
    const materialsById = new Map(projectedMaterials.map((material) => [material.id, material]))
    const texturesById = new Map(projectedTextures.map((texture) => [texture.id, texture]))
    const tmpSpriteAtlases = projectedTmpSpriteAtlases.map(({ identity, atlas }) => {
        materialsById.set(atlas.material.id, atlas.material)
        texturesById.set(atlas.texture.id, atlas.texture)
        return {
            ...identity,
            kind: atlas.kind,
            name: atlas.name,
            faceInfo: atlas.faceInfo,
            glyphs: atlas.glyphs,
            textureId: atlas.texture.id,
            materialId: atlas.material.id,
            shader: atlas.shader,
        }
    })
    const tmpFontAssets = [...collected.tmpFontAssets.values()].map((fontAsset) => ({
        id: objectId(fontAsset),
        sourceName: unityRuntimeObjectSourceName(fontAsset),
        serializedFileName: fontAsset.reader.assetFile.name,
        pathId: unityRuntimeObjectPathId(fontAsset),
        ...projectUnityRuntimeTmpFontAsset(unityObjectInfo(fontAsset).serialize()),
    }))
    const fonts = [...collected.fonts.values()].map((font) => ({
        id: objectId(font),
        sourceName: unityRuntimeObjectSourceName(font),
        serializedFileName: font.reader.assetFile.name,
        pathId: unityRuntimeObjectPathId(font),
        name: font.name,
        data: new Uint8Array(font.fontData),
    }))
    const scene = {
        kind: 'unity-runtime-scene',
        rootAssetName: rootSelector.assetName,
        ...sharedSceneData,
        rootNodeId:
            rootGameObjects.length === 1
                ? objectId(requireUnityRuntimeTransform(rootGameObjects[0]))
                : `unity-scene:${rootSelector.assetName}`,
        nodes,
        cameras: environment.cameras,
        lights: environment.lights,
        renderSettings: renderSettings?.settings ?? null,
        serializedComponents: serializedComponents.components,
        serializedObjects: selectUnityRuntimeSerializedObjects(
            sharedSceneData.serializedObjects,
            serializedComponents.components,
        ),
        ...collectAnimationRuntime(gameObjects, serializedObjectAnimationClips),
        meshes,
        renderers: collected.renderers,
        unrenderedRendererReferences: collected.unrenderedRendererReferences,
        particleSystems: collected.particleSystems,
        uiImages: collected.uiImages,
        canvasScalers: collected.canvasScalers,
        uiVerticalLayoutGroups: collected.uiVerticalLayoutGroups,
        uiTexts: collected.uiTexts,
        fonts,
        tmpTexts: collected.tmpTexts,
        tmpSpriteAtlases,
        tmpFontAssets,
        sprites: sprites.map(({ sprite }) => sprite),
        materials: [...materialsById.values()],
        textures: [...texturesById.values()],
        humanoidRigs: collectHumanoidRigs(gameObjects),
    }
    return projectSceneExtension(scene, decodeOptions, serializedComponents.componentObjects)
}

function projectSceneExtension(scene, options, components) {
    if (!options.projectScene) return scene
    const resolveComponentReference = (componentId, pointer, label) => {
        const target = resolveTypeTreePointer(components.get(componentId), pointer, label)
        const className = unityRuntimeObjectClassName(target)
        return {
            id: objectId(target),
            className,
            nodeId: className === 'GameObject' ? objectId(requireUnityRuntimeTransform(target)) : objectId(target),
        }
    }
    return { ...scene, ...options.projectScene(scene, resolveComponentReference) }
}

async function projectSceneTextures(textures, decodeOptions) {
    const projected = []
    for (const texture of textures) {
        projected.push(await projectUnityRuntimeTexture(texture, decodeOptions))
    }
    return projected
}

export async function decodeUnityRuntimeScenes(sources, rawRootSelectors, rawOptions) {
    const options = validateUnityRuntimeSceneDecodeOptions(rawOptions)
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        await loadUnityBuiltinResources(managers, document, options.loadBuiltinResources)
        await installUnityClassPackageTypeTrees(managers, [20, 104, 108, 198, 199, 210, 212, 223, 224, 225, 331])
        const roots = resolveUnityRuntimeRootGameObjectGroups(managers, rawRootSelectors).map((root) => ({
            ...root,
            hierarchy: collectRootHierarchy(root.selector, root.rootGameObjects),
        }))
        const serializedObjectData = collectSerializedObjects(managers, options)
        const sharedSceneData = {
            sources: projectUnityRuntimeSourceIdentities(sources, managers),
            mediaAssets: await projectUnityRuntimeMediaAssets(managers, options.timelineOnly),
            externalReferences: collectUnityRuntimeExternalReferences(managers, document),
            serializedObjects: serializedObjectData.objects,
        }
        const animationClipsBySource = new Map(
            [...new Set(roots.flatMap(({ selector }) => selector.animationClipSourceNames))].map(
                (sourceName) => [
                    sourceName,
                    collectUnityRuntimeSourceAnimationClips(managers, [sourceName]),
                ],
            ),
        )
        return await Promise.all(
            roots.map(({ selector, rootGameObjects, includedResources, hierarchy }) =>
                projectUnityRuntimeScene(
                    managers,
                    sharedSceneData,
                    serializedObjectData.textures,
                    [
                        ...new Map([
                            ...serializedObjectData.animationClips,
                            ...selector.animationClipSourceNames.flatMap((sourceName) => [
                                ...animationClipsBySource.get(sourceName).entries(),
                            ]),
                        ]).values(),
                    ],
                    selector,
                    rootGameObjects,
                    includedResources,
                    hierarchy,
                    options,
                ),
            ),
        )
    } finally {
        document.dispose()
    }
}

export async function decodeUnityRuntimeScene(sources, rootSelector, options) {
    const [scene] = await decodeUnityRuntimeScenes(
        sources,
        [rootSelector],
        { serializedObjects: 'all', ...options },
    )
    return scene
}
