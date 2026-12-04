import { AssetDocument } from '../assetDocument.js'
import { installUnityClassPackageTypeTrees } from '../unityfs/typeTree/classPackage.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeSerializedObject } from './projectUnityRuntimeSerializedObject.js'
import { projectUnityRuntimeSourceIdentities } from './projectUnityRuntimeSourceIdentities.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'
import { collectUnityRuntimeExternalReferences } from './collectUnityRuntimeExternalReferences.js'
import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

const textureClassId = 28
const textAssetClassId = 49

function decodeOptions(options) {
    if (!options || typeof options !== 'object') {
        throw new TypeError('Unity runtime object graph options are required')
    }
    const { serializedClassIds, includeTextAssets, includeTextures } = options
    if (!Array.isArray(serializedClassIds)) {
        throw new TypeError('Unity runtime object graph class IDs must be an array')
    }
    if (typeof includeTextAssets !== 'boolean' || typeof includeTextures !== 'boolean') {
        throw new TypeError('Unity runtime object graph resource selections must be boolean')
    }
    const uniqueClassIds = new Set(serializedClassIds)
    if (
        uniqueClassIds.size !== serializedClassIds.length ||
        serializedClassIds.some((classId) => !Number.isSafeInteger(classId) || classId <= 0)
    ) {
        throw new TypeError('Unity runtime object graph class IDs must be unique positive integers')
    }
    if (uniqueClassIds.has(textureClassId) || uniqueClassIds.has(textAssetClassId)) {
        throw new TypeError('Unity runtime object graph resources must use their dedicated selections')
    }
    if (serializedClassIds.length === 0 && !includeTextAssets && !includeTextures) {
        throw new TypeError('Unity runtime object graph requires at least one object selection')
    }
    return { serializedClassIds, includeTextAssets, includeTextures }
}

export function projectUnityRuntimeTextAsset(textAsset) {
    const serializedFileName = textAsset.reader?.assetFile?.name
    if (typeof serializedFileName !== 'string' || serializedFileName.length === 0) {
        throw new Error(`Unity TextAsset ${textAsset.pathID} has no asset file name`)
    }
    if (!(textAsset.data instanceof Uint8Array)) {
        throw new Error(`Unity TextAsset ${textAsset.pathID} has no byte payload`)
    }
    return {
        id: unityRuntimeObjectId(textAsset),
        sourceName: unityRuntimeObjectSourceName(textAsset),
        serializedFileName,
        pathId: unityRuntimeObjectPathId(textAsset),
        name: textAsset.name,
        bytes: textAsset.data.slice(),
    }
}

export async function decodeUnityRuntimeObjectGraph(sources, rawOptions) {
    const options = decodeOptions(rawOptions)
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        if (options.serializedClassIds.length > 0) {
            await installUnityClassPackageTypeTrees(managers, options.serializedClassIds)
        }
        const selectedClassIds = new Set(options.serializedClassIds)
        const serializedObjects = managers.flatMap((manager) =>
            manager
                .getObjectInfos((info) => selectedClassIds.has(info.classID))
                .map((info) => projectUnityRuntimeSerializedObject(info.object)),
        )
        const textAssets = options.includeTextAssets
            ? managers.flatMap((manager) =>
                  manager
                      .getObjectInfosByClass('TextAsset')
                      .map((info) => projectUnityRuntimeTextAsset(info.object)),
              )
            : []
        const textures = options.includeTextures
            ? await Promise.all(
                  managers.flatMap((manager) =>
                      manager
                          .getObjectInfosByClass('Texture2D')
                          .map((info) => projectUnityRuntimeTexture(info.object)),
                  ),
              )
            : []
        return {
            kind: 'unity-runtime-object-graph',
            sources: projectUnityRuntimeSourceIdentities(sources, managers),
            externalReferences: collectUnityRuntimeExternalReferences(managers, document),
            serializedObjects,
            textAssets,
            textures,
        }
    } finally {
        document.dispose()
    }
}
