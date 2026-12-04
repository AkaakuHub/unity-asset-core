import { ObjectRegistry } from '../core/registry.js'

export function unityRuntimeObjectClassName(object) {
    const classId = object?.reader?.classID
    if (!Number.isInteger(classId)) {
        throw new Error(`Unity object ${object?.pathID ?? 'unknown'} has no class ID`)
    }
    return ObjectRegistry.getClassName(classId)
}

export function unityRuntimeObjectSourceName(object) {
    const name = object.reader?.assetFile?.context?.options?.name
    if (typeof name !== 'string' || name.length === 0) {
        throw new Error(`Unity object ${object.pathID} has no input source name`)
    }
    return name
}

export function unityRuntimeObjectPathId(object) {
    return String(object.pathID)
}

export function unityRuntimeObjectId(object) {
    const assetName = object.reader?.assetFile?.name
    if (typeof assetName !== 'string' || assetName.length === 0) {
        throw new Error(`Unity object ${object.pathID} has no asset file name`)
    }
    return `${assetName}:${object.pathID}`
}

export function requiredUnityComponentSlotIndex(gameObject, component) {
    const indices = gameObject.components.flatMap((pointer, index) =>
        pointer.object === component ? [index] : [],
    )
    if (indices.length !== 1) {
        throw new Error(`${gameObject.name} component slot is absent or ambiguous`)
    }
    return indices[0]
}

export function unityRuntimePPtr(pointer, label) {
    if (!pointer || !Number.isSafeInteger(pointer.fileID) || pointer.fileID < 0) {
        throw new Error(`Unity ${label} PPtr is invalid`)
    }
    const pathId = String(pointer.pathID)
    if (!/^-?(?:0|[1-9]\d*)$/u.test(pathId)) {
        throw new Error(`Unity ${label} PathID is invalid`)
    }
    return { fileId: pointer.fileID, pathId }
}
