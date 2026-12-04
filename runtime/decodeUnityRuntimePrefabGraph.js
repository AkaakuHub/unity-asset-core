import { AssetDocument } from '../assetDocument.js'
import { installUnityClassPackageTypeTrees } from '../unityfs/typeTree/classPackage.js'
import { projectUnityRuntimePrefabGraph } from './decodeUnityRuntimeScene.js'
import { loadUnityBuiltinResources } from './unityBuiltinResources.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'

export async function decodeUnityRuntimePrefabGraph(sources, rootSelector, options) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        await loadUnityBuiltinResources(managers, document, options?.loadBuiltinResources)
        await installUnityClassPackageTypeTrees(managers, [198, 199])
        return projectUnityRuntimePrefabGraph(managers, sources, rootSelector, options)
    } finally {
        document.dispose()
    }
}
