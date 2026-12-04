import { AssetDocument } from '../assetDocument.js'
import { projectUnityRuntimeMesh } from './decodeUnityRuntimeScene.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'

export function resolveUnityRuntimeMeshObject(managers, selector) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === selector.sourceName)
    if (sourceManagers.length !== 1) {
        throw new Error(`Unity runtime Mesh source must resolve exactly once: ${selector.sourceName}`)
    }
    const matches = sourceManagers[0]
        .getObjectInfosByClass('Mesh')
        .filter(
            (info) =>
                String(info.pathID) === selector.pathId &&
                (selector.name === undefined || info.object.name === selector.name),
        )
    if (matches.length !== 1) {
        throw new Error(`Unity runtime Mesh must resolve exactly once: ${selector.sourceName}:${selector.pathId}`)
    }
    return { manager: sourceManagers[0], mesh: matches[0].object }
}

export async function decodeUnityRuntimeMesh(sources, selector) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        const { manager, mesh } = resolveUnityRuntimeMeshObject(managers, selector)
        return {
            targetPlatform: manager.getMetadata().targetPlatform ?? null,
            mesh: await projectUnityRuntimeMesh(mesh),
        }
    } finally {
        document.dispose()
    }
}
