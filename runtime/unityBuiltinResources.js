import { parseUnityFile } from '../parseUnityFile.js'

const defaultResourcesName = 'unity default resources'

export async function loadUnityBuiltinResources(managers, document, readBytes) {
    const loaded = document.resolveExternalAssetFile(defaultResourcesName)
    if (loaded || !readBytes || !managers.some((manager) => manager.assetFiles.some((assetFile) =>
        assetFile.externals.some(({ path }) => path === 'Library/unity default resources'),
    ))) return

    const bytes = await readBytes()
    const manager = parseUnityFile(bytes, { document, name: defaultResourcesName })
    if (!manager.primaryAssetFile) throw new Error('Unity built-in resource has no serialized file')
}
