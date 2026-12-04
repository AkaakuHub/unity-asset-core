import { AssetDocument } from '../assetDocument.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import {
    projectUnityRuntimeAnimatorComponent,
    projectUnityRuntimePPtr,
    requiredUnityRuntimeTypeTreeObject,
} from './projectUnityRuntimeAnimatorComponent.js'
import { projectUnityRuntimeAssetBundle } from './projectUnityRuntimeAssetBundle.js'

const archiveExternalPattern = /^archive:\/([^/]+)\/\1$/u

export async function decodeUnityRuntimeAnimatorRoot(sources, selectors) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        if (managers.length !== 1) {
            throw new Error('Unity runtime root source must resolve exactly once')
        }
        return projectUnityRuntimeAnimatorRootManager(managers[0], selectors)
    } finally {
        document.dispose()
    }
}

export function projectUnityRuntimeAnimatorRootManager(manager, selectors) {
    const validatedSelectors = validateSelectors(selectors)
    if (!Array.isArray(manager.assetFiles) || manager.assetFiles.length !== 1) {
        throw new Error('Unity runtime root must contain exactly one serialized file')
    }
    const assetFile = manager.assetFiles[0]
    if (!Array.isArray(assetFile.externals)) {
        throw new Error('Unity runtime root serialized file externals are invalid')
    }
    const bundle = projectUnityRuntimeAssetBundle(manager)
    if (
        typeof bundle.name !== 'string' ||
        bundle.name.length === 0 ||
        bundle.assetBundleName !== bundle.name ||
        bundle.dependencies.some((dependency) =>
            typeof dependency !== 'string' || dependency.length === 0
        )
    ) {
        throw new Error('Unity runtime root AssetBundle identity is invalid')
    }

    const externals = projectExternals(assetFile.externals)
    const infos = manager.getObjectInfos()
    const infosByPathId = new Map(infos.map((info) => [String(info.pathID), info]))
    if (infosByPathId.size !== infos.length) {
        throw new Error('Unity runtime root PathIDs must be unique')
    }
    const animatorInfos = infos.filter((info) => info.getClassName() === 'Animator')
    if (
        animatorInfos.length !== validatedSelectors.length ||
        animatorInfos.some(
            (info, index) => String(info.pathID) !== validatedSelectors[index].pathId,
        )
    ) {
        throw new Error('Unity runtime root Animator selectors differ from enumeration order')
    }

    const componentSelections = []
    const components = []
    for (const [index, info] of animatorInfos.entries()) {
        const selector = validatedSelectors[index]
        const animator = projectUnityRuntimeAnimatorComponent(info.readTypeTreeObject())
        if (animator.gameObject.fileId !== 0 || animator.gameObject.pathId === '0') {
            throw new Error('Unity runtime root Animator owner must be local and non-null')
        }
        const ownerInfo = infosByPathId.get(animator.gameObject.pathId)
        if (!ownerInfo || ownerInfo.getClassName() !== 'GameObject') {
            throw new Error('Unity runtime root Animator owner GameObject is missing')
        }
        const owner = projectOwner(ownerInfo.readTypeTreeObject(), infosByPathId, selector.pathId)
        const avatarExternal = projectAvatarExternal(animator.avatar, externals)
        componentSelections.push({
            animatorEnumerationIndex: index,
            selector,
            logicalComponentIndex: index,
            ownerGameObject: animator.gameObject,
            ownerComponents: owner.components,
        })
        const { gameObject, ...logicalAnimator } = animator
        components.push({
            ownerGameObjectName: owner.name,
            ownerGameObject: gameObject,
            ownerComponents: owner.components.map((component) =>
                component.type === 'Animator' && component.pointer.pathId === selector.pathId
                    ? { type: 'Animator', identity: 'selectedAnimator' }
                    : component,
            ),
            ...logicalAnimator,
            avatarExternal,
        })
    }

    return {
        targetPlatform: manager.getMetadata().targetPlatform ?? null,
        unityVersion: assetFile.unityVersion ?? null,
        serializedFileName: assetFile.name,
        assetBundle: bundle,
        serializedFileExternals: externals,
        componentSelections,
        logical: { rootAssetName: bundle.name, components },
    }
}

function validateSelectors(selectors) {
    if (!Array.isArray(selectors) || selectors.length !== 2) {
        throw new Error('Unity runtime root requires exactly two Animator selectors')
    }
    const projected = selectors.map((selector) => {
        requiredUnityRuntimeTypeTreeObject(selector, ['type', 'pathId'], 'Animator selector')
        if (selector.type !== 'Animator' || !/^-?(?:0|[1-9]\d*)$/u.test(selector.pathId)) {
            throw new Error('Unity runtime root Animator selector is invalid')
        }
        return { type: 'Animator', pathId: selector.pathId }
    })
    if (projected[0].pathId === projected[1].pathId) {
        throw new Error('Unity runtime root Animator selectors must be unique')
    }
    return projected
}

function projectExternals(sourceExternals) {
    return sourceExternals.map((external, index) => {
        const path = external.path
        if (path === 'Library/unity default resources') {
            return { kind: 'built-in', fileId: index + 1, externalPath: path }
        }
        const match = typeof path === 'string' ? archiveExternalPattern.exec(path) : null
        if (!match) {
            throw new Error('Unity runtime root serialized file external is invalid')
        }
        return {
            kind: 'archive',
            fileId: index + 1,
            externalPath: path,
            cabName: match[1],
        }
    })
}

function projectOwner(tree, infosByPathId, animatorPathId) {
    requiredUnityRuntimeTypeTreeObject(
        tree,
        ['m_Component', 'm_Layer', 'm_Name', 'm_Tag', 'm_IsActive'],
        'root Animator owner GameObject',
    )
    if (
        typeof tree.m_Name !== 'string' ||
        tree.m_Name.length === 0 ||
        !Number.isSafeInteger(tree.m_Layer) ||
        !Number.isSafeInteger(tree.m_Tag) ||
        (tree.m_IsActive !== false &&
            tree.m_IsActive !== true &&
            tree.m_IsActive !== 0 &&
            tree.m_IsActive !== 1) ||
        !Array.isArray(tree.m_Component)
    ) {
        throw new Error('Unity runtime root Animator owner GameObject is invalid')
    }
    const components = tree.m_Component.map((entry) => {
        requiredUnityRuntimeTypeTreeObject(entry, ['component'], 'owner component entry')
        const pointer = projectUnityRuntimePPtr(entry.component, 'owner component')
        if (pointer.fileId !== 0 || pointer.pathId === '0') {
            throw new Error('Unity runtime root owner component must be local and non-null')
        }
        const info = infosByPathId.get(pointer.pathId)
        if (!info) {
            throw new Error('Unity runtime root owner component object is missing')
        }
        return { type: info.getClassName(), pointer }
    })
    if (
        components.length !== 2 ||
        components[0].type !== 'Transform' ||
        components[1].type !== 'Animator' ||
        components[1].pointer.pathId !== animatorPathId
    ) {
        throw new Error('Unity runtime root owner components must be Transform then selected Animator')
    }
    return { name: tree.m_Name, components }
}

function projectAvatarExternal(avatar, externals) {
    if (avatar.fileId === 0) {
        if (avatar.pathId === '0') {
            throw new Error('Unity runtime root Animator Avatar must be non-null')
        }
        return null
    }
    if (avatar.fileId < 0 || avatar.pathId === '0') {
        throw new Error('Unity runtime root Animator Avatar is invalid')
    }
    const external = externals[avatar.fileId - 1]
    if (!external || external.kind !== 'archive') {
        throw new Error('Unity runtime root Animator Avatar external is missing')
    }
    return external
}
