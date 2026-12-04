import { AssetDocument } from '../assetDocument.js'
import { parseUnityFile } from '../parseUnityFile.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'
import { flipRgbaRows } from '../wasm/texture-codec/rgbaRows.js'

export async function decodeUnityRuntimeTexture(source) {
    await initializeUnityWasmDecoders()
    const document = new AssetDocument()
    try {
        const manager = parseUnityFile(source, { document })
        const textures = manager.getObjectInfosByClass('Texture2D')
        if (textures.length !== 1) {
            throw new Error(`Unity image bundle must contain exactly one Texture2D: ${textures.length}`)
        }
        const texture = textures[0].object
        const rgba = flipRgbaRows(
            await texture.decodeRgba(),
            texture.width,
            texture.height,
        )
        if (rgba.byteLength !== texture.width * texture.height * 4) {
            throw new Error('Unity Texture2D RGBA byte length differs')
        }
        return {
            name: texture.name,
            width: texture.width,
            height: texture.height,
            rgba,
        }
    } finally {
        document.dispose()
    }
}
