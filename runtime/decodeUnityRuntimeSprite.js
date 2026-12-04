import { AssetDocument } from '../assetDocument.js'
import { parseUnityFile } from '../parseUnityFile.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'
import { projectUnityRuntimeSceneSprite } from './projectUnityRuntimeSprite.js'
import { unityRuntimeObjectClassName } from './unityRuntimeObjectSelector.js'

export async function decodeUnityRuntimeSprite(sources, spriteName) {
    await initializeUnityWasmDecoders()
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('Unity runtime Sprite requires at least one source')
    }
    if (typeof spriteName !== 'string' || spriteName.length === 0) {
        throw new TypeError('Unity runtime Sprite name is required')
    }
    const document = new AssetDocument()
    try {
        const managers = sources.map(({ name, bytes }) =>
            parseUnityFile(bytes, { document, name }),
        )
        const matches = managers.flatMap((manager) =>
            manager.getObjectInfosByClass('AssetBundle').flatMap(({ object }) =>
                object.container.flatMap((entry) => {
                    const sprite = entry.key === spriteName ? entry.value.asset.object : null
                    return sprite && unityRuntimeObjectClassName(sprite) === 'Sprite'
                        ? [sprite]
                        : []
                }),
            ),
        )
        if (matches.length !== 1) {
            throw new Error(
                `Unity root Sprite must resolve exactly once: ${spriteName} (${matches.length})`,
            )
        }
        return projectUnityRuntimeStandaloneSprite(matches[0])
    } finally {
        document.dispose()
    }
}

export async function projectUnityRuntimeStandaloneSprite(sprite) {
    const { sprite: sceneSprite, texture } = projectUnityRuntimeSceneSprite(sprite)
    return {
        kind: 'unity-runtime-sprite',
        id: sceneSprite.id,
        sourceName: sceneSprite.sourceName,
        serializedFileName: sceneSprite.serializedFileName,
        pathId: sceneSprite.pathId,
        name: sceneSprite.name,
        rect: sceneSprite.rect,
        pivot: { x: sceneSprite.pivot[0], y: sceneSprite.pivot[1] },
        pixelsPerUnit: sceneSprite.pixelsPerUnit,
        textureRect: sceneSprite.textureRect,
        textureRectOffset: {
            x: sceneSprite.textureRectOffset[0],
            y: sceneSprite.textureRectOffset[1],
        },
        positions: sceneSprite.positions,
        indices: sceneSprite.indices,
        uv: sceneSprite.uv,
        texture: await projectUnityRuntimeTexture(texture),
    }
}
