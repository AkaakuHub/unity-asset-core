import { AssetDocument } from '../assetDocument.js'
import { unityAnimationClipObjectTypeTree } from './animationClip/unityAnimationClipObjectTypeTree.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeAnimationClip } from './projectUnityRuntimeAnimationClip.js'
import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

export function resolveUnityRuntimeAnimationClipObject(managers, selector) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === selector.sourceName)
    if (sourceManagers.length !== 1) {
        throw new Error(`Unity runtime AnimationClip source must resolve exactly once: ${selector.sourceName}`)
    }
    const matches = sourceManagers[0]
        .getObjectInfosByClass('AnimationClip')
        .filter(
            (info) =>
                (selector.pathId === undefined || String(info.pathID) === selector.pathId) &&
                info.object.name === selector.name,
        )
    if (matches.length !== 1) {
        throw new Error(`Unity runtime AnimationClip must resolve exactly once: ${selector.sourceName}:${selector.name}`)
    }
    return { manager: sourceManagers[0], info: matches[0], clip: matches[0].object }
}

export async function decodeUnityRuntimeAnimationClip(sources, selector) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        const { manager, info, clip } = resolveUnityRuntimeAnimationClipObject(managers, selector)
        const pathId = unityRuntimeObjectPathId(clip)
        const bundleIdentity = resolveBundleIdentity(manager, pathId)
        const assetFile = clip.reader?.assetFile
        if (!assetFile || !Array.isArray(assetFile.externals)) {
            throw new Error(`Unity runtime AnimationClip asset file is invalid: ${selector.name}`)
        }
        const typeTree = info.assetFile.types[info.typeID]?.tree
        if (!typeTree || typeTree === '(not present)') {
            throw new Error(`Unity runtime AnimationClip TypeTree is unavailable: ${selector.name}`)
        }
        return {
            targetPlatform: manager.getMetadata().targetPlatform ?? null,
            unityVersion: assetFile.unityVersion ?? null,
            serializedFileExternalCount: assetFile.externals.length,
            bundleIdentity,
            typeTree: countTypeTreeNodes(typeTree),
            clip: projectUnityRuntimeAnimationClip(unityAnimationClipObjectTypeTree(clip), {
                id: unityRuntimeObjectId(clip),
                sourceName: unityRuntimeObjectSourceName(clip),
                serializedFileName: assetFile.name,
                pathId,
            }),
        }
    } finally {
        document.dispose()
    }
}

function resolveBundleIdentity(manager, pathId) {
    const matches = manager.getObjectInfosByClass('AssetBundle').flatMap(({ object: bundle }) =>
        bundle.container.flatMap((entry) => {
            const pointer = entry.value.asset
            return pointer.fileID === 0 && String(pointer.pathID) === pathId
                ? [{ name: bundle.name, containerLabel: entry.key, root: { fileId: 0, pathId } }]
                : []
        }),
    )
    if (matches.length !== 1 || matches[0].name.length === 0 || matches[0].containerLabel.length === 0) {
        throw new Error(`Unity runtime AnimationClip bundle identity must resolve exactly once: ${pathId}`)
    }
    return matches[0]
}

function countTypeTreeNodes(root) {
    const nodes = [root]
    let nodeCount = 0
    let arrayNodeCount = 0
    while (nodes.length > 0) {
        const node = nodes.pop()
        nodeCount += 1
        if (node.type === 'Array') arrayNodeCount += 1
        nodes.push(...node.children)
    }
    return { nodeCount, arrayNodeCount }
}
