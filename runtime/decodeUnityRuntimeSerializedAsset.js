import { AssetDocument } from '../assetDocument.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeSerializedObject } from './projectUnityRuntimeSerializedObject.js'
import { projectUnityRuntimeSourceIdentities } from './projectUnityRuntimeSourceIdentities.js'

function requirePointerObject(pointer, label) {
    const object = pointer.object
    if (!object) throw new Error(`${label} points to a missing Unity object`)
    return object
}

export function resolveUnityRuntimeSerializedAssetObject(managers, assetName) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === assetName)
    if (sourceManagers.length !== 1) {
        throw new Error(`Unity runtime serialized asset source must resolve exactly once: ${assetName}`)
    }
    const matches = sourceManagers[0].getObjectInfosByClass('AssetBundle').flatMap((info) =>
        info.object.container.flatMap((entry) =>
            entry.key === assetName
                ? [requirePointerObject(entry.value.asset, `AssetBundle container ${assetName}`)]
                : [],
        ),
    )
    if (matches.length !== 1) {
        throw new Error(`Unity runtime serialized asset must resolve exactly once: ${assetName}`)
    }
    return matches[0]
}

export async function decodeUnityRuntimeSerializedAsset(sources, assetName) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        const object = resolveUnityRuntimeSerializedAssetObject(managers, assetName)
        return {
            kind: 'unity-runtime-serialized-asset',
            rootAssetName: assetName,
            sources: projectUnityRuntimeSourceIdentities(sources, managers),
            object: projectUnityRuntimeSerializedObject(object),
        }
    } finally {
        document.dispose()
    }
}
