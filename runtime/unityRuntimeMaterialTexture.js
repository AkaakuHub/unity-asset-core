import { unityRuntimeObjectClassName } from './unityRuntimeObjectSelector.js'

export function resolveUnityRuntimeSampledTexture(pointer, label) {
	const texture = resolveUnityRuntimeMaterialTexture(pointer, label)
	if (texture === null) return null
	const className = unityRuntimeObjectClassName(texture)
	if (className === 'Texture2D' || className === 'Texture3D') return texture
	if (className === 'RenderTexture') return null
	throw new Error(`${label} uses unsupported Unity texture class: ${className}`)
}

export function resolveUnityRuntimeRenderTexture(pointer, label) {
	const texture = resolveUnityRuntimeMaterialTexture(pointer, label)
	if (texture === null) return null
	return unityRuntimeObjectClassName(texture) === 'RenderTexture' ? texture : null
}

function resolveUnityRuntimeMaterialTexture(pointer, label) {
    if (!pointer || !Number.isSafeInteger(pointer.fileID) || typeof pointer.pathID !== 'bigint') {
        throw new Error(`${label} PPtr is invalid`)
    }
    if (pointer.pathID === 0n) {
        if (pointer.fileID !== 0) throw new Error(`${label} null PPtr has an external file ID`)
        return null
    }
    const texture = pointer.object
    if (!texture) throw new Error(`${label} points to a missing Unity object`)
	return texture
}

export function hasUnityRuntimeTextureImageData(texture) {
    if (unityRuntimeObjectClassName(texture) === 'Texture3D') return true
    return texture.width > 0 && texture.height > 0
}
