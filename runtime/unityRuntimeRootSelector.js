function requirePointerObject(pointer, label) {
    const object = pointer.object
    if (!object) throw new Error(`${label} points to a missing Unity object`)
    return object
}

const supportedResourceClasses = new Set(['Material', 'Mesh', 'Sprite', 'Texture2D'])

function validateIncludedRoot(selector) {
    if (!selector || typeof selector !== 'object') {
        throw new TypeError('Unity runtime included root is required')
    }
    if (selector.kind !== 'object' && selector.kind !== 'component') {
        throw new TypeError('Unity runtime included root kind is invalid')
    }
    if (
        typeof selector.serializedFileName !== 'string' ||
        selector.serializedFileName.length === 0
    ) {
        throw new TypeError('Unity runtime included root serialized file name is required')
    }
    if (typeof selector.pathId !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(selector.pathId)) {
        throw new TypeError('Unity runtime included root PathID is invalid')
    }
    return selector
}

function validateIncludedRoots(roots) {
    if (roots === undefined) return []
    if (!Array.isArray(roots)) {
        throw new TypeError('Unity runtime included roots are invalid')
    }
    const identities = new Set()
    return roots.map((root) => {
        const validated = validateIncludedRoot(root)
        const identity = `${validated.kind}:${validated.serializedFileName}:${validated.pathId}`
        if (identities.has(identity)) {
            throw new Error(`Unity runtime included root is duplicated: ${identity}`)
        }
        identities.add(identity)
        return validated
    })
}

function validateIncludedResource(selector) {
    if (!selector || typeof selector !== 'object') {
        throw new TypeError('Unity runtime included resource is required')
    }
    if (
        typeof selector.serializedFileName !== 'string' ||
        selector.serializedFileName.length === 0
    ) {
        throw new TypeError('Unity runtime included resource file name is required')
    }
    if (typeof selector.pathId !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(selector.pathId)) {
        throw new TypeError('Unity runtime included resource PathID is invalid')
    }
    if (!supportedResourceClasses.has(selector.className)) {
        throw new TypeError('Unity runtime included resource class is invalid')
    }
    return selector
}

function validateIncludedResources(resources) {
    if (resources === undefined) return []
    if (!Array.isArray(resources)) {
        throw new TypeError('Unity runtime included resources are invalid')
    }
    const identities = new Set()
    return resources.map((resource) => {
        const validated = validateIncludedResource(resource)
        const identity = `${validated.serializedFileName}:${validated.pathId}`
        if (identities.has(identity)) {
            throw new Error(`Unity runtime included resource is duplicated: ${identity}`)
        }
        identities.add(identity)
        return validated
    })
}

export function validateUnityRuntimeRootSelector(selector) {
    if (!selector || typeof selector !== 'object') {
        throw new TypeError('Unity runtime root selector is required')
    }
    if (typeof selector.assetName !== 'string' || selector.assetName.length === 0) {
        throw new TypeError('Unity runtime root asset name is required')
    }
    const includedResources = validateIncludedResources(selector.includedResources)
    const includedRoots = validateIncludedRoots(selector.includedRoots)
    const animationClipSourceNames = selector.animationClipSourceNames ?? []
    if (!Array.isArray(animationClipSourceNames) || animationClipSourceNames.some(
        (name) => typeof name !== 'string' || name.length === 0,
    ) || new Set(animationClipSourceNames).size !== animationClipSourceNames.length) {
        throw new TypeError('Unity runtime animation clip source names are invalid')
    }
    if (selector.kind === 'asset' || selector.kind === 'container') {
        return { ...selector, includedResources, includedRoots, animationClipSourceNames }
    }
    if (selector.kind === 'named-object') {
        if (
            typeof selector.sourceName !== 'string' ||
            selector.sourceName.length === 0 ||
            typeof selector.objectName !== 'string' ||
            selector.objectName.length === 0
        ) {
            throw new TypeError('Unity runtime named object selector is invalid')
        }
        return { ...selector, includedResources, includedRoots, animationClipSourceNames }
    }
    if (selector.kind === 'scene') {
        if (
            typeof selector.serializedFileName !== 'string' ||
            selector.serializedFileName.length === 0
        ) {
            throw new TypeError('Unity runtime root serialized file name is required')
        }
        return { ...selector, includedResources, includedRoots, animationClipSourceNames }
    }
    if (selector.kind !== 'object' && selector.kind !== 'component') {
        throw new TypeError('Unity runtime root selector kind is invalid')
    }
    if (
        typeof selector.serializedFileName !== 'string' ||
        selector.serializedFileName.length === 0
    ) {
        throw new TypeError('Unity runtime root serialized file name is required')
    }
    if (typeof selector.pathId !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(selector.pathId)) {
        throw new TypeError('Unity runtime root PathID is invalid')
    }
    return { ...selector, includedResources, includedRoots, animationClipSourceNames }
}

function resolveIncludedRoots(managers, selectors) {
    return selectors.map((selector) => {
        const matches =
            selector.kind === 'component'
                ? resolveComponentOwnerRoots(
                      managers,
                      selector.serializedFileName,
                      BigInt(selector.pathId),
                  )
                : resolveObjectRoots(managers, selector.serializedFileName, BigInt(selector.pathId))
        const root = matches[0]
        if (matches.length !== 1 || !root || unityRuntimeObjectClassName(root) !== 'GameObject') {
            throw new Error(
                `Unity runtime included root must resolve exactly once: ${selector.serializedFileName}:${selector.pathId} (${matches.length})`,
            )
        }
        return root
    })
}

function resolveIncludedResources(managers, selectors) {
    return selectors.map((selector) => {
        const matches = resolveObjectRoots(
            managers,
            selector.serializedFileName,
            BigInt(selector.pathId),
        )
        const object = matches[0]
        if (
            matches.length !== 1 ||
            !object ||
            unityRuntimeObjectClassName(object) !== selector.className
        ) {
            throw new Error(
                `Unity runtime included resource must resolve exactly once: ${selector.serializedFileName}:${selector.pathId} (${matches.length})`,
            )
        }
        return object
    })
}

export function resolveUnityRuntimeRootGameObject(managers, rawSelector) {
    const { selector, rootGameObjects: matches } = resolveUnityRuntimeRootGameObjectGroup(
        managers,
        rawSelector,
    )
    if (matches.length !== 1 || unityRuntimeObjectClassName(matches[0]) !== 'GameObject') {
        throw new Error(
            `Unity root GameObject must resolve exactly once: ${selector.assetName} (${matches.length})`,
        )
    }
    return matches[0]
}

export function resolveUnityRuntimeRootGameObjectGroup(managers, rawSelector) {
    const selector = validateUnityRuntimeRootSelector(rawSelector)
    const includeRoots = (rootGameObjects) => {
        const includedRoots = resolveIncludedRoots(managers, selector.includedRoots)
        const combined = [...rootGameObjects, ...includedRoots]
        if (new Set(combined).size !== combined.length) {
            throw new Error(`Unity runtime root GameObject is duplicated: ${selector.assetName}`)
        }
        return combined
    }
    if (selector.kind === 'asset') {
        return {
            selector,
            rootGameObjects: includeRoots(resolveAssetRoots(managers, selector.assetName)),
            includedResources: resolveIncludedResources(managers, selector.includedResources),
        }
    }
    if (selector.kind === 'named-object') {
        const matches = resolveNamedObjectRoots(
            managers,
            selector.sourceName,
            selector.objectName,
        )
        if (matches.length !== 1) {
            throw new Error(
                `Unity root GameObject must resolve exactly once: ${selector.assetName} (${matches.length})`,
            )
        }
        return {
            selector,
            rootGameObjects: includeRoots(matches),
            includedResources: resolveIncludedResources(managers, selector.includedResources),
        }
    }
    if (selector.kind === 'scene') {
        return {
            selector,
            rootGameObjects: includeRoots(resolveSceneRoots(managers, selector.serializedFileName)),
            includedResources: resolveIncludedResources(managers, selector.includedResources),
        }
    }
    const matches =
        selector.kind === 'container'
            ? resolveContainerRoots(managers, selector.assetName)
            : selector.kind === 'component'
              ? resolveComponentOwnerRoots(
                    managers,
                    selector.serializedFileName,
                    BigInt(selector.pathId),
                )
              : resolveObjectRoots(managers, selector.serializedFileName, BigInt(selector.pathId))
    if (matches.length !== 1 || unityRuntimeObjectClassName(matches[0]) !== 'GameObject') {
        throw new Error(
            `Unity root GameObject must resolve exactly once: ${selector.assetName} (${matches.length})`,
        )
    }
    return {
        selector,
        rootGameObjects: includeRoots(matches),
        includedResources: resolveIncludedResources(managers, selector.includedResources),
    }
}

export function resolveUnityRuntimeRootGameObjectGroups(managers, rawSelectors) {
    if (!Array.isArray(rawSelectors) || rawSelectors.length === 0) {
        throw new TypeError('Unity runtime root selectors are required')
    }
    const selectorKeys = new Set()
    return rawSelectors.map((rawSelector) => {
        const selector = validateUnityRuntimeRootSelector(rawSelector)
        const selectorKey =
            selector.kind === 'object' || selector.kind === 'component'
                ? `${selector.kind}:${selector.serializedFileName}:${selector.pathId}`
                : selector.kind === 'named-object'
                  ? `${selector.kind}:${selector.sourceName}:${selector.objectName}`
                : selector.kind === 'scene'
                  ? `${selector.kind}:${selector.serializedFileName}`
                : `${selector.kind}:${selector.assetName}`
        if (selectorKeys.has(selectorKey)) {
            throw new Error(`Unity runtime root selector is duplicated: ${selector.assetName}`)
        }
        selectorKeys.add(selectorKey)
        return resolveUnityRuntimeRootGameObjectGroup(managers, selector)
    })
}

export function resolveUnityRuntimeRootGameObjects(managers, rawSelectors) {
    return resolveUnityRuntimeRootGameObjectGroups(managers, rawSelectors).map(
        ({ selector, rootGameObjects }) => {
            if (rootGameObjects.length !== 1) {
                throw new Error(
                    `Unity root GameObject must resolve exactly once: ${selector.assetName} (${rootGameObjects.length})`,
                )
            }
            return { selector, rootGameObject: rootGameObjects[0] }
        },
    )
}

function resolveAssetRoots(managers, assetName) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === assetName)
    if (sourceManagers.length !== 1) {
        throw new Error(`Unity runtime root source must resolve exactly once: ${assetName}`)
    }
    const manager = sourceManagers[0]
    const containerRoots = resolveContainerRoots([manager], assetName).filter(
        (root) => unityRuntimeObjectClassName(root) === 'GameObject',
    )
    if (containerRoots.length === 1) return containerRoots
    if (containerRoots.length > 1) {
        throw new Error(`Unity runtime asset container root is ambiguous: ${assetName}`)
    }
    const sceneEntries = manager.getObjectInfosByClass('AssetBundle').flatMap((info) =>
        info.object.container.filter(({ key, value }) =>
            key.endsWith(`/${assetName}.unity`) &&
            value.asset.fileID === 0 &&
            value.asset.pathID === 0n,
        ),
    )
    if (sceneEntries.length !== 1) {
        throw new Error(`Unity runtime scene identity must resolve exactly once: ${assetName}`)
    }
    const roots = manager.getObjectInfosByClass('GameObject').flatMap((info) => {
        const transforms = info.object.components
            .map((pointer) => pointer.object)
            .filter((component) => {
                const className = component === null ? null : unityRuntimeObjectClassName(component)
                return className === 'Transform' || className === 'RectTransform'
            })
        if (transforms.length !== 1) {
            throw new Error(`Unity scene GameObject Transform is not exact: ${info.object.name}`)
        }
        return transforms[0].father.object === null ? [info.object] : []
    })
    if (roots.length === 0) {
        throw new Error(`Unity runtime scene roots are absent: ${assetName}`)
    }
    return roots
}

function resolveSceneRoots(managers, serializedFileName) {
    const gameObjects = managers.flatMap((manager) =>
        manager
            .getObjectInfosByClass('GameObject')
            .filter((info) => info.assetFile?.name === serializedFileName)
            .map((info) => info.object),
    )
    return selectTopLevelGameObjects(gameObjects, serializedFileName)
}

function selectTopLevelGameObjects(gameObjects, label) {
    const roots = gameObjects.flatMap((gameObject) => {
        const transforms = gameObject.components
            .map((pointer) => pointer.object)
            .filter((component) => {
                const className = component === null ? null : unityRuntimeObjectClassName(component)
                return className === 'Transform' || className === 'RectTransform'
            })
        if (transforms.length !== 1) {
            throw new Error(`Unity scene GameObject Transform is not exact: ${gameObject.name}`)
        }
        return transforms[0].father.object === null ? [gameObject] : []
    })
    if (roots.length === 0) {
        throw new Error(`Unity runtime scene roots are absent: ${label}`)
    }
    return roots
}

function resolveContainerRoots(managers, assetName) {
    const matches = []
    for (const manager of managers) {
        for (const info of manager.getObjectInfosByClass('AssetBundle')) {
            for (const entry of info.object.container) {
                if (entry.key === assetName) {
                    matches.push(
                        requirePointerObject(entry.value.asset, `AssetBundle container ${assetName}`),
                    )
                }
            }
        }
    }
    return matches
}

function resolveNamedObjectRoots(managers, sourceName, objectName) {
    const sourceManagers = managers.filter((manager) => manager.options?.name === sourceName)
    if (sourceManagers.length !== 1) {
        throw new Error(`Unity runtime named object source must resolve exactly once: ${sourceName}`)
    }
    return sourceManagers[0]
        .getObjectInfosByClass('GameObject')
        .map((info) => info.object)
        .filter((gameObject) => gameObject.name === objectName)
}

function resolveObjectRoots(managers, serializedFileName, pathId) {
    return managers.flatMap((manager) =>
        manager.assetFiles.flatMap((assetFile) => {
            if (assetFile.name !== serializedFileName) return []
            const info = assetFile.getObjectByPathID(pathId)
            return info === null ? [] : [info.object]
        }),
    )
}

function resolveComponentOwnerRoots(managers, serializedFileName, pathId) {
    return resolveObjectRoots(managers, serializedFileName, pathId).map((component) =>
        requirePointerObject(component.gameObject, `Component ${serializedFileName}:${pathId}`),
    )
}
import { unityRuntimeObjectClassName } from './unityRuntimeObjectSelector.js'
