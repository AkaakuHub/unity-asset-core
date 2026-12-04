export function projectUnityRuntimeAssetBundle(manager) {
    const infos = manager.getObjectInfosByClass('AssetBundle')
    if (infos.length !== 1) {
        throw new Error('Unity runtime AssetBundle must resolve exactly once')
    }
    const info = infos[0]
    const tree = info.readTypeTreeObject()
    const fields = [
        'm_Name',
        'm_PreloadTable',
        'm_Container',
        'm_MainAsset',
        'm_RuntimeCompatibility',
        'm_AssetBundleName',
        'm_Dependencies',
        'm_IsStreamedSceneAssetBundle',
        'm_ExplicitDataLayout',
        'm_PathFlags',
        'm_SceneHashes',
    ]
    if (
        !tree ||
        typeof tree !== 'object' ||
        Array.isArray(tree) ||
        Object.keys(tree).length !== fields.length ||
        fields.some((field) => !Object.hasOwn(tree, field))
    ) {
        throw new Error('Unity runtime AssetBundle fields differ')
    }
    return {
        name: tree.m_Name,
        assetBundleName: tree.m_AssetBundleName,
        objectPathId: String(info.pathID),
        container: requiredArray(tree.m_Container, 'container').map((pair) => {
            if (!Array.isArray(pair) || pair.length !== 2) {
                throw new Error('Unity runtime AssetBundle container entry is invalid')
            }
            const entry = requiredObject(pair[1], ['preloadIndex', 'preloadSize', 'asset'], 'container info')
            return {
                label: pair[0],
                preloadIndex: entry.preloadIndex,
                preloadSize: entry.preloadSize,
                asset: projectPPtr(entry.asset, 'container asset'),
            }
        }),
        preloadTable: requiredArray(tree.m_PreloadTable, 'preload table').map((pointer) =>
            projectPPtr(pointer, 'preload'),
        ),
        dependencies: [...requiredArray(tree.m_Dependencies, 'dependencies')],
    }
}

function projectPPtr(value, label) {
    const pointer = requiredObject(value, ['m_FileID', 'm_PathID'], `${label} PPtr`)
    const pathId = String(pointer.m_PathID)
    if (!/^-?(?:0|[1-9]\d*)$/u.test(pathId)) {
        throw new Error(`Unity runtime AssetBundle ${label} PathID is invalid`)
    }
    return { fileId: pointer.m_FileID, pathId }
}

function requiredObject(value, fields, label) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new Error(`Unity runtime AssetBundle ${label} is invalid`)
    }
    const keys = Object.keys(value)
    if (keys.length !== fields.length || fields.some((field) => !Object.hasOwn(value, field))) {
        throw new Error(`Unity runtime AssetBundle ${label} fields differ`)
    }
    return value
}

function requiredArray(value, label) {
    if (!Array.isArray(value)) {
        throw new Error(`Unity runtime AssetBundle ${label} must be an array`)
    }
    return value
}
