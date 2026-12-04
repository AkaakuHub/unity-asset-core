import { getPngEncoderWASM } from '../../../wasm/wasmDecoders.js'
import { DecoderManager } from '../../../decoders/DecoderManager.js'
import { decodeTexture2DMipmaps } from '../../../decoders/drivers/Texture2DDecoder.js'

// Pre-multiplied alpha pre-calculation table
const INV_ALPHA_TABLE = new Float32Array(256)
for (let i = 1; i < 256; i++) INV_ALPHA_TABLE[i] = 255 / i

export async function decodeTexture2DRgba(texture, userOptions = {}) {
    if (texture.cachedRaw) {
        return texture.cachedRaw
    }
    resolveTexture2DResource(texture)

    let textureFormat = texture.textureFormat
    if (!textureFormat) {
        throw new Error(`Unknown texture format for ${texture.name}`)
    }

    const options = {
        version: texture._version,
        ...userOptions
    }

    const flippedImageData = await DecoderManager.decodeTexture(
        texture.data,
        texture.width,
        texture.height,
        textureFormat,
        options,
    )
    texture.cachedRaw = flippedImageData
    return flippedImageData
}

export async function decodeTexture2DMipmapImages(texture) {
    resolveTexture2DResource(texture)
    return decodeTexture2DMipmaps(
        texture.data, texture.width, texture.height, texture.textureFormat,
        texture.mipCount, { version: texture._version },
    )
}

export function resolveTexture2DResource(texture) {
    if (texture.streamData && (!texture.data || texture.data.length === 0)) {
        const context = texture.reader?.assetFile?.context
        if (!context) {
            throw new Error(`Texture ${texture.name} is not registered with an AssetManager`)
        }
        texture.data = context.resolveResource(
            texture.streamData.path,
            texture.streamData.offset,
            texture.streamData.size,
        )
        if (!texture.data) {
            throw new Error(`Texture resource is not loaded: ${texture.streamData.path}`)
        }
    }

}

export function flipImageVertical(imageData, width, height) {
    const view = imageData instanceof Uint8Array ? imageData : new Uint8Array(imageData.buffer || imageData)
    const rowSize = width * 4
    const dest = new Uint8Array(view.length)
    for (let y = 0; y < height; y++) {
        const srcRowStart = y * rowSize
        const destRowStart = (height - 1 - y) * rowSize
        dest.set(view.subarray(srcRowStart, srcRowStart + rowSize), destRowStart)
    }
    return dest
}

export async function encodeRgbaToPngBytes(rgbaData, width, height, options = {}) {
    const source = options.premultiplied ? ensureStraightAlpha(rgbaData) : rgbaData
    const bytes = (await getPngEncoderWASM()).encode(source, width, height)
    if (bytes === null) throw new Error('PNG WASM encoder returned no bytes')
    return bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
}

/**
 * 阶段 2：统一的 PNG 二进制输出格式适配器
 * 职责：单一且纯粹地将 Uint8Array 转换为调用方请求的目标数据形态
 */
export async function formatBinaryOutput(pngBytes, type = 'arrayBuffer') {
    switch (type) {
        case 'arrayBuffer':
            return pngBytes.buffer.slice(pngBytes.byteOffset, pngBytes.byteOffset + pngBytes.byteLength)
        case 'uint8Array':
            return pngBytes
        case 'blob':
            return new Blob([pngBytes], { type: 'image/png' })
        case 'blobURL':
            return URL.createObjectURL(new Blob([pngBytes], { type: 'image/png' }))
        case 'dataURL':
            return await blobToDataURL(new Blob([pngBytes], { type: 'image/png' }))
        default:
            return pngBytes.buffer.slice(pngBytes.byteOffset, pngBytes.byteOffset + pngBytes.byteLength)
    }
}

/**
 * 辅助：直接从 RGBA 构建 Canvas 对象（短路跳过 PNG 编解码）
 */
export function rgbaToCanvas(rgbaData, width, height, isOffscreen = false) {
    let canvasData = rgbaData
    if (isPremultipliedAlpha(canvasData)) {
        canvasData = ensureStraightAlpha(canvasData)
    }

    const canvas =
        isOffscreen || typeof document === 'undefined'
            ? new OffscreenCanvas(width, height)
            : document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    const imgData = new ImageData(new Uint8ClampedArray(canvasData.buffer || canvasData), width, height)
    ctx.putImageData(imgData, 0, 0)
    return canvas
}

export async function rgbaToPng(userConfig) {
    const {
        rgbaData: rawRgbaData,
        width,
        height,
        type = 'arrayBuffer',
        premultiplied = false,
        encoder = 'auto', // 'auto' | 'wasm' | 'canvas' | 'upng'
        name,
    } = userConfig

    let rgbaData = flipImageVertical(rawRgbaData, width, height)
    if (premultiplied) {
        rgbaData = ensureStraightAlpha(rgbaData)
    }

    const rData = { data: null, width, height, name }

    // 1. 无需 PNG 二进制的渲染对象短路返回
    if (type === 'rgbaArray') {
        rData.raw = rgbaData
        return rData
    }
    if (type === 'canvas' || type === 'offscreenCanvas') {
        rData.raw = rgbaToCanvas(rgbaData, width, height, type === 'offscreenCanvas')
        return rData
    }

    // 2. 核心编排：RGBA 编码为 PNG 字节流 -> 转换为目标输出形态
    const pngBytes = await encodeRgbaToPngBytes(rgbaData, width, height, { encoder, premultiplied })
    rData.raw = await formatBinaryOutput(pngBytes, type)

    return rData
}

export function isPremultipliedAlpha(imageData, tolerance = 10) {
    const len = imageData.length
    const step = len > 100000 ? 32 : 4
    let hasTransparency = false

    for (let i = 0; i < len; i += step) {
        const alpha = imageData[i + 3]
        if (alpha < 255) {
            hasTransparency = true
        }

        const red = imageData[i]
        const green = imageData[i + 1]
        const blue = imageData[i + 2]
        const alphaTol = alpha + tolerance

        if (red > alphaTol || green > alphaTol || blue > alphaTol) {
            return false
        }
    }
    return hasTransparency
}

export function ensureStraightAlpha(rgbaArray) {
    const len = rgbaArray.length
    const data = new Uint8ClampedArray(len)
    data.set(rgbaArray)

    for (let i = 0; i < len; i += 4) {
        const a = data[i + 3]
        if (a > 0 && a < 255) {
            const invAlpha = INV_ALPHA_TABLE[a]
            data[i] = Math.min(255, data[i] * invAlpha)
            data[i + 1] = Math.min(255, data[i + 1] * invAlpha)
            data[i + 2] = Math.min(255, data[i + 2] * invAlpha)
        }
    }
    return data
}

export async function blobToDataURL(blob) {
    if (typeof FileReader !== 'undefined') {
        return new Promise((resolve) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result)
            reader.readAsDataURL(blob)
        })
    } else if (typeof Buffer !== 'undefined') {
        const ab = blob.arrayBuffer ? await blob.arrayBuffer() : blob
        const b64 = Buffer.from(ab).toString('base64')
        return `data:${blob.type || 'image/png'};base64,${b64}`
    }
}
