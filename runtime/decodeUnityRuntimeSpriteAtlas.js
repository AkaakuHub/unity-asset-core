import { AssetDocument } from '../assetDocument.js'
import { parseUnityFile } from '../parseUnityFile.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'
import { projectUnityRuntimeSpriteAtlasObject } from './projectUnityRuntimeSpriteAtlasObject.js'

export async function decodeUnityRuntimeSpriteAtlas(
    sources,
    spriteAssetName,
    textureName,
) {
    await initializeUnityWasmDecoders()
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('Unity runtime SpriteAsset requires at least one source')
    }
    if (typeof spriteAssetName !== 'string' || spriteAssetName.length === 0) {
        throw new TypeError('Unity runtime SpriteAsset name is required')
    }
    if (typeof textureName !== 'string' || textureName.length === 0) {
        throw new TypeError('Unity runtime SpriteAsset texture name is required')
    }
    const document = new AssetDocument()
    try {
        const managers = sources.map(({ name, bytes }) =>
            parseUnityFile(bytes, { document, name }),
        )
        const matches = managers.flatMap((manager) =>
            manager
                .getObjectInfosByClass('MonoBehaviour')
                .map(({ object }) => object)
                .filter(({ name }) => name === spriteAssetName),
        )
        if (matches.length !== 1) {
            throw new Error(
                `Unity root SpriteAsset must resolve exactly once: ${spriteAssetName} (${matches.length})`,
            )
        }
        const spriteAsset = matches[0]
        const atlas = await projectUnityRuntimeSpriteAtlasObject(spriteAsset)
        if (atlas.texture.name !== textureName) {
            throw new Error(`Unity SpriteAsset Texture2D is unresolved: ${textureName}`)
        }
        return atlas
    } finally {
        document.dispose()
    }
}
