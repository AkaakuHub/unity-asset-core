import { AssetDocument } from '../assetDocument.js'
import { unityAnimationClipObjectTypeTree } from './animationClip/unityAnimationClipObjectTypeTree.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeAssetBundle } from './projectUnityRuntimeAssetBundle.js'
import { projectUnityRuntimeAnimationClip } from './projectUnityRuntimeAnimationClip.js'
import { projectUnityRuntimeAnimatorController } from './projectUnityRuntimeAnimatorController.js'
import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

export function resolveUnityRuntimeAnimatorControllerObject(managers, selector) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === selector.sourceName)
    if (sourceManagers.length !== 1) {
        throw new Error(
            `Unity runtime AnimatorController source must resolve exactly once: ${selector.sourceName}`,
        )
    }
    const matches = sourceManagers[0]
        .getObjectInfosByClass('AnimatorController')
        .filter(
            (info) =>
                (selector.pathId === undefined || String(info.pathID) === selector.pathId) &&
                info.object.name === selector.name,
        )
    if (matches.length !== 1) {
        throw new Error(
            `Unity runtime AnimatorController must resolve exactly once: ${selector.sourceName}:${selector.name}`,
        )
    }
    return { manager: sourceManagers[0], info: matches[0], controller: matches[0].object }
}

export async function decodeUnityRuntimeAnimatorController(sources, selector) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        const { manager, info, controller } = resolveUnityRuntimeAnimatorControllerObject(
            managers,
            selector,
        )
        const assetFile = controller.reader?.assetFile
        if (!assetFile || !Array.isArray(assetFile.externals)) {
            throw new Error(`Unity runtime AnimatorController asset file is invalid: ${selector.name}`)
        }
        const bundle = projectUnityRuntimeAssetBundle(manager)
        const externals = assetFile.externals.map((external, index) => ({
            index,
            fileId: index + 1,
            tempEmpty: '',
            guidHex: external.guid,
            type: external.type,
            path: external.path,
        }))
        const identity = {
            id: unityRuntimeObjectId(controller),
            sourceName: unityRuntimeObjectSourceName(controller),
            serializedFileName: assetFile.name,
            pathId: unityRuntimeObjectPathId(controller),
        }
        return {
            targetPlatform: manager.getMetadata().targetPlatform ?? null,
            unityVersion: assetFile.unityVersion ?? null,
            assetBundle: bundle,
            embeddedAnimationClips: manager
                .getObjectInfosByClass('AnimationClip')
                .map(({ object: clip }) => projectEmbeddedAnimationClip(clip)),
            controller: projectUnityRuntimeAnimatorController(info.readTypeTreeObject(), {
                identity,
                externals,
                dependencyLabels: bundle.dependencies,
            }),
        }
    } finally {
        document.dispose()
    }
}

function projectEmbeddedAnimationClip(clip) {
    const projected = projectUnityRuntimeAnimationClip(unityAnimationClipObjectTypeTree(clip), {
        id: unityRuntimeObjectId(clip),
        sourceName: unityRuntimeObjectSourceName(clip),
        serializedFileName: clip.reader.assetFile.name,
        pathId: unityRuntimeObjectPathId(clip),
    })
    const bindings = projected.clipBindingConstant.genericBindings
    return {
        type: 'AnimationClip',
        name: projected.name,
        pathId: projected.pathId,
        timing: {
            sampleRate: projected.sampleRate,
            startTime: projected.muscleClip.startTime,
            stopTime: projected.muscleClip.stopTime,
            loopTime: projected.muscleClip.loopTime,
        },
        curveContract: {
            streamedCurveCount: projected.muscleClip.clip.streamedClip.curveCount,
            denseFrameCount: projected.muscleClip.clip.denseClip.frameCount,
            denseCurveCount: projected.muscleClip.clip.denseClip.curveCount,
            constantCount: projected.muscleClip.clip.constantClip.values.length,
            genericBindingCount: bindings.length,
            genericBindingPaths: [...new Set(bindings.map((binding) => binding.path))].sort(
                (left, right) => left - right,
            ),
            genericBindingTypes: [
                ...new Map(
                    bindings.map((binding) => [
                        `${binding.typeId}:${binding.customType}`,
                        { typeId: binding.typeId, customType: binding.customType },
                    ]),
                ).values(),
            ].sort((left, right) => left.typeId - right.typeId || left.customType - right.customType),
        },
    }
}
