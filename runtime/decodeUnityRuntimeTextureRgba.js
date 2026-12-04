import { decodeTexture2D } from '../decoders/drivers/Texture2DDecoder.js'
import { flipRgbaRowsInPlace } from '../wasm/texture-codec/rgbaRows.js'

export async function decodeUnityRuntimeTextureRgba(texture) {
    if (texture.dimension !== '2d') {
        throw new Error(`Unity Texture2D dimension differs: ${texture.id}`)
    }
    if (!Number.isSafeInteger(texture.width) || texture.width <= 0 ||
        !Number.isSafeInteger(texture.height) || texture.height <= 0) {
        throw new Error(`Unity Texture2D dimensions are invalid: ${texture.id}`)
    }
    const expectedLength = texture.width * texture.height * 4
    if (texture.rgba.byteLength === expectedLength) return texture.rgba
    if (texture.rgba.byteLength !== 0) {
        throw new Error(`Unity Texture2D RGBA byte length differs: ${texture.id}`)
    }

    const compressed = texture.astcRgb6x6Payload !== undefined
        ? { payload: texture.astcRgb6x6Payload, blockSize: 6, format: 'ASTC_RGB_6x6' }
        : texture.astcRgb8x8Payload !== undefined
            ? { payload: texture.astcRgb8x8Payload, blockSize: 8, format: 'ASTC_RGB_8x8' }
            : texture.etc2Rgba8Payload !== undefined
                ? { payload: texture.etc2Rgba8Payload, blockSize: 4, format: 'ETC2_RGBA8' }
                : null
    if (compressed === null) {
        throw new Error(`Unity Texture2D has no RGBA or compressed payload: ${texture.id}`)
    }
    const topMipLength = Math.ceil(texture.width / compressed.blockSize) *
        Math.ceil(texture.height / compressed.blockSize) * 16
    if (compressed.payload.byteLength < topMipLength) {
        throw new Error(`Unity Texture2D compressed payload is incomplete: ${texture.id}`)
    }
    const rgba = await decodeTexture2D(
        compressed.payload.subarray(0, topMipLength),
        texture.width,
        texture.height,
        compressed.format,
    )
    return flipRgbaRowsInPlace(rgba, texture.width, texture.height)
}
