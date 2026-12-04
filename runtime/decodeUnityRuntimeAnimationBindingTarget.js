import { AssetDocument } from '../assetDocument.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import {
    collectUnityRuntimeGameObjectHierarchy,
    findUnityRuntimeComponent,
    requireUnityRuntimePointer,
} from './unityRuntimeGameObjectHierarchy.js'
import { unityRuntimeObjectPathId } from './unityRuntimeObjectSelector.js'

const targetClasses = new Set([
    'AssetBundle',
    'GameObject',
    'Transform',
    'SkinnedMeshRenderer',
    'Mesh',
    'Avatar',
])

export async function decodeUnityRuntimeAnimationBindingTarget(sources) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        if (managers.length !== 1) {
            throw new Error('Unity runtime animation binding target source must resolve exactly once')
        }
        return projectUnityRuntimeAnimationBindingTargetManager(managers[0])
    } finally {
        document.dispose()
    }
}

export function projectUnityRuntimeAnimationBindingTargetManager(manager) {
    if (!Array.isArray(manager.assetFiles) || manager.assetFiles.length !== 1) {
        throw new Error('Unity runtime animation binding target must contain one serialized file')
    }
    const assetFile = manager.assetFiles[0]
    const infos = manager.getObjectInfos().filter((info) => targetClasses.has(info.getClassName()))
    const pathIds = infos.map((info) => String(info.pathID))
    if (new Set(pathIds).size !== pathIds.length) {
        throw new Error('Unity runtime animation binding target PathIDs must be unique')
    }

    const avatarInfos = infos.filter((info) => info.getClassName() === 'Avatar')
    if (avatarInfos.length !== 1) {
        throw new Error('Unity runtime animation binding target must contain one Avatar')
    }
    const avatar = avatarInfos[0].object
    if (typeof avatar.name !== 'string' || avatar.name.length === 0 || !Array.isArray(avatar.tos)) {
        throw new Error('Unity runtime animation binding target Avatar is invalid')
    }
    const tos = avatar.tos.map(({ key, value }) => {
        if (!Number.isInteger(key) || key < 0 || key > 0xffffffff || typeof value !== 'string') {
            throw new Error('Unity runtime animation binding target Avatar TOS is invalid')
        }
        return { hash: key, path: value }
    })
    if (tos.length === 0 || new Set(tos.map(({ hash }) => hash)).size !== tos.length) {
        throw new Error('Unity runtime animation binding target Avatar TOS is invalid')
    }

    const transformInfos = infos.filter((info) => info.getClassName() === 'Transform')
    const rootTransforms = transformInfos.filter((info) => info.object.father?.object === null)
    if (rootTransforms.length !== 1) {
        throw new Error('Unity runtime animation binding target must contain one Transform root')
    }
    const rootGameObject = requireUnityRuntimePointer(
        rootTransforms[0].object.gameObject,
        'Animation binding target root GameObject',
    )
    const hierarchy = collectUnityRuntimeGameObjectHierarchy(rootGameObject)
    if (hierarchy.length !== transformInfos.length) {
        throw new Error('Unity runtime animation binding target Transform hierarchy is incomplete')
    }
    const rootPath = hierarchy[0].path
    const hierarchyByGameObject = new Map(hierarchy.map((entry) => [entry.gameObject, entry]))
    const pathByTransform = new Map(hierarchy.map((entry) => [entry.transform, entry.path]))
    const transforms = transformInfos.map(({ object: transform }) => {
        const path = pathByTransform.get(transform)
        if (path === undefined) {
            throw new Error('Unity runtime animation binding target Transform is unresolved')
        }
        return {
            pathId: unityRuntimeObjectPathId(transform),
            path: relativePath(path, rootPath),
        }
    })

    const rendererInfos = infos.filter((info) => info.getClassName() === 'SkinnedMeshRenderer')
    const renderers = rendererInfos.map((info) => {
        const renderer = info.object
        if (renderer.gameObject.fileID !== 0 || renderer.mesh.fileID !== 0) {
            throw new Error('Unity runtime animation binding target renderer references must be local')
        }
        const gameObject = requireUnityRuntimePointer(
            renderer.gameObject,
            'Animation binding target renderer owner',
        )
        const entry = hierarchyByGameObject.get(gameObject)
        const transform = findUnityRuntimeComponent(gameObject, 'Transform')
        const mesh = requireUnityRuntimePointer(renderer.mesh, 'Animation binding target renderer Mesh')
        if (!entry || !transform || !mesh.shapes || !Array.isArray(mesh.shapes.channels)) {
            throw new Error('Unity runtime animation binding target renderer is unresolved')
        }
        const blendShapeChannels = mesh.shapes.channels.map((channel) => {
            if (typeof channel.name !== 'string' || channel.name.length === 0) {
                throw new Error('Unity runtime animation binding target Mesh channel is invalid')
            }
            return channel.name
        })
        if (new Set(blendShapeChannels).size !== blendShapeChannels.length) {
            throw new Error('Unity runtime animation binding target Mesh channels must be unique')
        }
        return {
            pathId: unityRuntimeObjectPathId(renderer),
            gameObjectPathId: unityRuntimeObjectPathId(gameObject),
            transformPathId: unityRuntimeObjectPathId(transform),
            relativePath: relativePath(entry.path, rootPath),
            mesh: {
                pathId: unityRuntimeObjectPathId(mesh),
                name: requiredName(mesh.name, 'Mesh'),
                blendShapeChannels,
            },
        }
    })
    if (renderers.length === 0) {
        throw new Error('Unity runtime animation binding target contains no renderer')
    }

    return {
        targetPlatform: manager.getMetadata().targetPlatform ?? null,
        unityVersion: assetFile.unityVersion ?? null,
        serializedFileName: assetFile.name,
        avatar: {
            pathId: unityRuntimeObjectPathId(avatar),
            name: avatar.name,
            tos,
        },
        transforms,
        renderers,
    }
}

function relativePath(path, rootPath) {
    if (path === rootPath) return ''
    const prefix = `${rootPath}/`
    if (!path.startsWith(prefix)) {
        throw new Error('Unity runtime animation binding target path is outside its root')
    }
    return path.slice(prefix.length)
}

function requiredName(value, label) {
    if (typeof value !== 'string' || value.length === 0) {
        throw new Error(`Unity runtime animation binding target ${label} name is invalid`)
    }
    return value
}
