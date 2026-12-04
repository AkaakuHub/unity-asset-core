import {
    unityRuntimeObjectClassName,
    unityRuntimeObjectId,
} from './unityRuntimeObjectSelector.js'

export function requireUnityRuntimePointer(pointer, label) {
    const object = pointer?.object
    if (!object) {
        throw new Error(`${label} points to a missing Unity object`)
    }
    return object
}

export function findUnityRuntimeComponent(gameObject, className) {
    const matches = gameObject.components
        .map((pointer) => requireUnityRuntimePointer(pointer, `${gameObject.name} component`))
        .filter((component) => unityRuntimeObjectClassName(component) === className)
    if (matches.length > 1) {
        throw new Error(`${gameObject.name} has multiple ${className} components`)
    }
    return matches[0] ?? null
}

export function requireUnityRuntimeTransform(gameObject) {
    const transform =
        findUnityRuntimeComponent(gameObject, 'Transform') ??
        findUnityRuntimeComponent(gameObject, 'RectTransform')
    if (!transform) {
        throw new Error(`${gameObject.name} has no Transform`)
    }
    return transform
}

export function collectUnityRuntimeGameObjectHierarchy(rootGameObject) {
    const entries = []
    const visited = new Set()

    function visit(gameObject, parentId, siblingIndex, parentPath) {
        const transform = requireUnityRuntimeTransform(gameObject)
        const id = unityRuntimeObjectId(transform)
        const path = parentPath === null ? gameObject.name : `${parentPath}/${gameObject.name}`
        if (visited.has(id)) {
            throw new Error(`Unity Transform hierarchy contains a cycle: ${id}`)
        }
        visited.add(id)
        entries.push({ gameObject, transform, path, parentId, siblingIndex })
        transform.children.forEach((pointer, childIndex) => {
            const childTransform = requireUnityRuntimePointer(
                pointer,
                `${gameObject.name} child Transform`,
            )
            const childGameObject = requireUnityRuntimePointer(
                childTransform.gameObject,
                `${gameObject.name} child GameObject`,
            )
            visit(childGameObject, id, childIndex, path)
        })
    }

    visit(rootGameObject, null, 0, null)
    return entries
}
