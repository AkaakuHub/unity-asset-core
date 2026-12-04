import { getPngEncoderWASM } from '../wasm/wasmDecoders.js'

export async function encodeUnityRuntimeTexturePng(texture) {
    if (
        !texture ||
        texture.dimension !== '2d' ||
        !Number.isSafeInteger(texture.width) ||
        texture.width <= 0 ||
        !Number.isSafeInteger(texture.height) ||
        texture.height <= 0 ||
        !(texture.rgba instanceof Uint8Array) ||
        texture.rgba.byteLength !== texture.width * texture.height * 4
    ) {
        throw new TypeError('Unity runtime PNG encoding requires a complete 2D RGBA texture')
    }
    const encoder = await getPngEncoderWASM()
    return encoder.encode(texture.rgba, texture.width, texture.height)
}
