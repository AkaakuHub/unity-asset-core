import { registerDefaultClasses } from './core/registerDefaultClasses.js'
import { ObjectRegistry } from './core/registry.js'

// Automatically register default asset classes on load
registerDefaultClasses()

export { UnityFS } from './unityfs/unityFile.js'
export { AssetManager } from './assetManager.js'
export { AssetDocument } from './assetDocument.js'
export { decodeUnityRuntimeTexture } from './runtime/decodeUnityRuntimeTexture.js'
export { decodeUnityRuntimeTextureRgba } from './runtime/decodeUnityRuntimeTextureRgba.js'
export {
    decodeUnityRuntimeTexturePayloads,
    projectUnityRuntimeTexturePayload,
} from './runtime/decodeUnityRuntimeTexturePayloads.js'
export { decodeUnityRuntimeMedia } from './runtime/decodeUnityRuntimeMedia.js'
export { decodeUnityRuntimeAnimationClip } from './runtime/decodeUnityRuntimeAnimationClip.js'
export { projectUnityRuntimeAnimationClip } from './runtime/projectUnityRuntimeAnimationClip.js'
export { decodeUnityRuntimeAnimationBindingTarget } from './runtime/decodeUnityRuntimeAnimationBindingTarget.js'
export { decodeUnityRuntimeAnimatorController } from './runtime/decodeUnityRuntimeAnimatorController.js'
export { decodeUnityRuntimeAnimatorRoot } from './runtime/decodeUnityRuntimeAnimatorRoot.js'
export { decodeUnityRuntimeMesh } from './runtime/decodeUnityRuntimeMesh.js'
export { decodeUnityRuntimePrefabGraph } from './runtime/decodeUnityRuntimePrefabGraph.js'
export { decodeUnityRuntimeObjectGraph } from './runtime/decodeUnityRuntimeObjectGraph.js'
export {
    decodeUnityRuntimeResources,
    projectUnityRuntimeResources,
} from './runtime/decodeUnityRuntimeResources.js'
export { decodeUnityRuntimeSprite } from './runtime/decodeUnityRuntimeSprite.js'
export { decodeUnityRuntimeSpriteAtlas } from './runtime/decodeUnityRuntimeSpriteAtlas.js'
export { decodeUnityRuntimeScene, decodeUnityRuntimeScenes } from './runtime/decodeUnityRuntimeScene.js'
export { selectUnityRuntimeScene } from './runtime/selectUnityRuntimeScene.js'
export { encodeUnityRuntimeTexturePng } from './runtime/encodeUnityRuntimeTexturePng.js'
export { projectUnityRuntimeWorldTransforms } from './runtime/projectUnityRuntimeWorldTransforms.js'
export { decodeUnityRuntimeSerializedAsset } from './runtime/decodeUnityRuntimeSerializedAsset.js'
export {
    encodeUnityRuntimeSourcePair,
    encodeUnityRuntimeSources,
} from './runtime/encodeUnityRuntimeSources.js'
export { initializeUnityWasmDecoders } from './wasm/wasmDecoders.js'
export { parseUnityFile } from './parseUnityFile.js'

/**
 * Register a custom parser class dynamically (Pluggable API)
 * @param {number} classId Unity ClassID
 * @param {string} className Unity ClassName
 * @param {Function} parserClass Parser class definition
 */
export function registerClass(classId, className, parserClass) {
    ObjectRegistry.register(classId, className, parserClass)
}

/**
 * Set external runtime dependencies (e.g. THREE, GLTFExporter)
 * @param {Object} deps
 */
export function setDependencies(deps) {
    if (deps) {
        Object.assign(ObjectRegistry.dependencies, deps)
    }
}

export { projectUnityRuntimeUiImage } from './runtime/projectUnityRuntimeUi.js'
