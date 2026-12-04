import { ObjectRegistry } from '../core/registry.js'

export function resolveExternalData(object, streamingInfo) {
    const manager = object.reader?.assetFile?.context
    if (!manager) {
        throw new Error(`Unity object ${object.pathID} has no AssetManager`)
    }
    const size = streamingInfo.size === -1 ? Number.MAX_SAFE_INTEGER : streamingInfo.size
    const data = manager.resolveResource(streamingInfo.path, streamingInfo.offset, size)
    if (!data) {
        throw new Error(`Unity resource is not loaded: ${streamingInfo.path}`)
    }
    return data
}

export function getClassName(classID) {
    return ObjectRegistry.getClassName(classID)
}

export function globalDestroy() {
    console.log(`Destroying ${globalThis._global__destroyable?.length || 0} objects`)
    if (globalThis._global__destroyable) {
        globalThis._global__destroyable.forEach((o) => {
            if (typeof o == 'function') o()
        })
        globalThis._global__destroyable = []
    }
}
