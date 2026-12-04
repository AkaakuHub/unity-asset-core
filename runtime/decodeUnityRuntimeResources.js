import { AssetDocument } from '../assetDocument.js'
import { collectUnityRuntimeExternalReferences } from './collectUnityRuntimeExternalReferences.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeMaterial } from './projectUnityRuntimeMaterial.js'
import { projectUnityRuntimeSourceIdentities } from './projectUnityRuntimeSourceIdentities.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'
import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

function requirePointerObject(pointer, label) {
    const object = pointer?.object
    if (!object) throw new Error(`${label} points to a missing Unity object`)
    return object
}

function projectPointer(pointer, label, document) {
    if (!Number.isSafeInteger(pointer?.fileID) || typeof pointer?.pathID !== 'bigint') {
        throw new Error(`${label} PPtr is invalid`)
    }
    let object
    if (pointer.assetFile) {
        const targetAssetFile =
            pointer.fileID === 0
                ? pointer.assetFile
                : document.resolveExternalAssetFile(
                      pointer.assetFile.externals[pointer.fileID - 1]?.path,
                  )
        object = targetAssetFile?.getObjectByPathID(pointer.pathID)?.object ?? null
    } else {
        object = pointer.object ?? null
    }
    return {
        fileId: pointer.fileID,
        pathId: String(pointer.pathID),
        objectId: object ? unityRuntimeObjectId(object) : null,
    }
}

function projectAssetBundles(managers, document) {
    return managers.flatMap((manager) =>
        manager.getObjectInfosByClass('AssetBundle').map(({ object: bundle }) => ({
            id: unityRuntimeObjectId(bundle),
            sourceName: unityRuntimeObjectSourceName(bundle),
            pathId: unityRuntimeObjectPathId(bundle),
            name: bundle.name,
            preloads: bundle.preloadTable.map((pointer, index) =>
                projectPointer(pointer, `AssetBundle ${bundle.name} preload ${index}`, document),
            ),
            entries: bundle.container.map((entry) => {
                const preloadStart = entry.value.preloadIndex
                const preloadEnd = preloadStart + entry.value.preloadSize
                return {
                    name: entry.key,
                    assetId: unityRuntimeObjectId(
                        requirePointerObject(entry.value.asset, `AssetBundle container ${entry.key}`),
                    ),
                    preloads: bundle.preloadTable
                        .slice(preloadStart, preloadEnd)
                        .map((pointer, index) =>
                            projectPointer(
                                pointer,
                                `AssetBundle container ${entry.key} preload ${index}`,
                                document,
                            ),
                        ),
                }
            }),
        })),
    )
}

export async function projectUnityRuntimeResources(sources, managers, document) {
    return {
        kind: 'unity-runtime-resources',
        sources: projectUnityRuntimeSourceIdentities(sources, managers).map((source, index) => ({
            ...source,
            targetPlatform: managers[index]?.getMetadata().targetPlatform ?? null,
        })),
        externalReferences: collectUnityRuntimeExternalReferences(managers, document),
        assetBundles: projectAssetBundles(managers, document),
        materials: managers.flatMap((manager) =>
            manager
                .getObjectInfosByClass('Material')
                .map((info) => projectUnityRuntimeMaterial(info.object)),
        ),
        textures: await Promise.all(
            managers.flatMap((manager) =>
                manager
                    .getObjectInfosByClass(['Texture2D', 'Texture3D'])
                    .map((info) => projectUnityRuntimeTexture(info.object)),
            ),
        ),
    }
}

export async function decodeUnityRuntimeResources(sources) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        return await projectUnityRuntimeResources(sources, managers, document)
    } finally {
        document.dispose()
    }
}
