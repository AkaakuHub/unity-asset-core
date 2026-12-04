import { readModuleBytes } from '../../core/readModuleBytes.js'
import { flipRgbaRows } from './rgbaRows.js'

const decoderWasmUrl = new URL('./texture_decoder.wasm', import.meta.url)
const encoderWasmUrl = new URL('./texture_encoder.wasm', import.meta.url)

export const TextureCompressionFormat = Object.freeze({
    BC1: 1,
    BC3: 2,
    BC7: 3,
    ETC1: 4,
    ETC2: 5,
    ETC2A1: 6,
    ETC2A8: 7,
    EACR: 8,
    EACRSigned: 9,
    EACRG: 10,
    EACRGSigned: 11,
    ASTC: 12,
})

let decoderInstancePromise
let encoderInstancePromise

async function getDecoderInstance() {
    if (!decoderInstancePromise) {
        decoderInstancePromise = readModuleBytes(decoderWasmUrl).then(async (binary) => {
            const result = await WebAssembly.instantiate(binary)
            return result.instance || result
        })
    }
    return decoderInstancePromise
}

async function getEncoderInstance() {
    if (!encoderInstancePromise) {
        encoderInstancePromise = readModuleBytes(encoderWasmUrl).then(async (binary) => {
            const result = await WebAssembly.instantiate(binary)
            const instance = result.instance || result
            instance.exports._initialize()
            return instance
        })
    }
    return encoderInstancePromise
}

export async function decodeCompressedTexture(
    data,
    width,
    height,
    format,
    blockWidth = 0,
    blockHeight = 0,
) {
    if (!(data instanceof Uint8Array)) throw new TypeError('Texture data must be Uint8Array')
    if (!Number.isInteger(width) || width <= 0) throw new RangeError(`Invalid texture width: ${width}`)
    if (!Number.isInteger(height) || height <= 0) throw new RangeError(`Invalid texture height: ${height}`)

    if (format === TextureCompressionFormat.ASTC) {
        return decodeAstc(data, width, height, blockWidth, blockHeight)
    }

    const instance = await getDecoderInstance()
    const outputLength = width * height * 4
    const inputPointer = instance.exports.malloc(data.byteLength)
    const outputPointer = instance.exports.malloc(outputLength)
    if (inputPointer === 0 || outputPointer === 0) {
        if (inputPointer !== 0) instance.exports.free(inputPointer)
        if (outputPointer !== 0) instance.exports.free(outputPointer)
        throw new Error(`Texture decoder WASM allocation failed: ${data.byteLength} + ${outputLength}`)
    }

    try {
        new Uint8Array(instance.exports.memory.buffer, inputPointer, data.byteLength).set(data)
        const decoded = instance.exports.decode_texture(
            inputPointer,
            data.byteLength,
            width,
            height,
            format,
            blockWidth,
            blockHeight,
            outputPointer,
        )
        if (decoded !== 1) throw new Error(`Texture decoder rejected format ${format}`)
        return new Uint8Array(instance.exports.memory.buffer, outputPointer, outputLength).slice()
    } finally {
        instance.exports.free(inputPointer)
        instance.exports.free(outputPointer)
    }
}

async function decodeAstc(data, width, height, blockWidth, blockHeight) {
    if (!Number.isInteger(blockWidth) || blockWidth <= 0) {
        throw new RangeError(`Invalid ASTC block width: ${blockWidth}`)
    }
    if (!Number.isInteger(blockHeight) || blockHeight <= 0) {
        throw new RangeError(`Invalid ASTC block height: ${blockHeight}`)
    }
    const instance = await getEncoderInstance()
    const outputLength = width * height * 4
    const inputPointer = instance.exports.malloc(data.byteLength)
    const outputPointer = instance.exports.malloc(outputLength)
    if (inputPointer === 0 || outputPointer === 0) {
        if (inputPointer !== 0) instance.exports.free(inputPointer)
        if (outputPointer !== 0) instance.exports.free(outputPointer)
        throw new Error(`ASTC decoder WASM allocation failed: ${data.byteLength} + ${outputLength}`)
    }
    try {
        new Uint8Array(instance.exports.memory.buffer, inputPointer, data.byteLength).set(data)
        const status = instance.exports.decode_astc_rgba(
            inputPointer,
            data.byteLength,
            width,
            height,
            blockWidth,
            blockHeight,
            outputPointer,
        )
        if (status !== 0) throw new Error(`ASTC decoder returned error code: ${status}`)
        return new Uint8Array(instance.exports.memory.buffer, outputPointer, outputLength).slice()
    } finally {
        instance.exports.free(inputPointer)
        instance.exports.free(outputPointer)
    }
}

export async function encodeAstcRgb6x6MipChainTopLeft(rgba, width, height, mipCount) {
    validateRgbaImage(rgba, width, height)
    if (!Number.isInteger(mipCount) || mipCount <= 0) {
        throw new RangeError(`Invalid texture mip count: ${mipCount}`)
    }

    const instance = await getEncoderInstance()
    const output = new Uint8Array(astcRgb6x6MipChainByteLength(width, height, mipCount))
    let levelRgba = rgba
    let levelWidth = width
    let levelHeight = height
    let outputOffset = 0

    for (let level = 0; level < mipCount; level += 1) {
        const levelOutputLength = astcRgb6x6ByteLength(levelWidth, levelHeight)
        const encoded = encodeAstcRgb6x6Level(
            instance,
            flipRgbaRows(levelRgba, levelWidth, levelHeight),
            levelWidth,
            levelHeight,
            levelOutputLength,
        )
        output.set(encoded, outputOffset)
        outputOffset += levelOutputLength
        if (levelWidth > 1 || levelHeight > 1) {
            levelRgba = downsampleRgba(levelRgba, levelWidth, levelHeight)
            levelWidth = Math.max(1, Math.floor(levelWidth / 2))
            levelHeight = Math.max(1, Math.floor(levelHeight / 2))
        }
    }

    return output
}

export function astcRgb6x6MipChainByteLength(width, height, mipCount) {
    if (!Number.isInteger(width) || width <= 0) throw new RangeError(`Invalid texture width: ${width}`)
    if (!Number.isInteger(height) || height <= 0) throw new RangeError(`Invalid texture height: ${height}`)
    if (!Number.isInteger(mipCount) || mipCount <= 0) {
        throw new RangeError(`Invalid texture mip count: ${mipCount}`)
    }

    let byteLength = 0
    let levelWidth = width
    let levelHeight = height
    for (let level = 0; level < mipCount; level += 1) {
        byteLength += astcRgb6x6ByteLength(levelWidth, levelHeight)
        levelWidth = Math.max(1, Math.floor(levelWidth / 2))
        levelHeight = Math.max(1, Math.floor(levelHeight / 2))
    }
    return byteLength
}

function validateRgbaImage(rgba, width, height) {
    if (!(rgba instanceof Uint8Array)) throw new TypeError('Texture RGBA data must be Uint8Array')
    if (!Number.isInteger(width) || width <= 0) throw new RangeError(`Invalid texture width: ${width}`)
    if (!Number.isInteger(height) || height <= 0) throw new RangeError(`Invalid texture height: ${height}`)
    if (rgba.byteLength !== width * height * 4) {
        throw new RangeError(`Texture RGBA byte length differs: ${rgba.byteLength}`)
    }
}

function astcRgb6x6ByteLength(width, height) {
    return Math.ceil(width / 6) * Math.ceil(height / 6) * 16
}

function encodeAstcRgb6x6Level(instance, rgba, width, height, outputLength) {
    const inputPointer = instance.exports.malloc(rgba.byteLength)
    const outputPointer = instance.exports.malloc(outputLength)
    if (inputPointer === 0 || outputPointer === 0) {
        if (inputPointer !== 0) instance.exports.free(inputPointer)
        if (outputPointer !== 0) instance.exports.free(outputPointer)
        throw new Error(`Texture encoder WASM allocation failed: ${rgba.byteLength} + ${outputLength}`)
    }

    try {
        new Uint8Array(instance.exports.memory.buffer, inputPointer, rgba.byteLength).set(rgba)
        const status = instance.exports.encode_astc_rgba6x6(
            inputPointer,
            width,
            height,
            outputPointer,
            outputLength,
        )
        if (status !== 0) throw new Error(`ASTC encoder returned error code: ${status}`)
        return new Uint8Array(instance.exports.memory.buffer, outputPointer, outputLength).slice()
    } finally {
        instance.exports.free(inputPointer)
        instance.exports.free(outputPointer)
    }
}

function downsampleRgba(rgba, width, height) {
    const outputWidth = Math.max(1, Math.floor(width / 2))
    const outputHeight = Math.max(1, Math.floor(height / 2))
    const output = new Uint8Array(outputWidth * outputHeight * 4)

    for (let y = 0; y < outputHeight; y += 1) {
        for (let x = 0; x < outputWidth; x += 1) {
            const outputOffset = (y * outputWidth + x) * 4
            const sourceEndX = Math.min(x * 2 + 2, width)
            const sourceEndY = Math.min(y * 2 + 2, height)
            const sampleCount = (sourceEndX - x * 2) * (sourceEndY - y * 2)
            for (let channel = 0; channel < 4; channel += 1) {
                let sum = 0
                for (let sourceY = y * 2; sourceY < sourceEndY; sourceY += 1) {
                    for (let sourceX = x * 2; sourceX < sourceEndX; sourceX += 1) {
                        sum += rgba[(sourceY * width + sourceX) * 4 + channel]
                    }
                }
                output[outputOffset + channel] = Math.floor(sum / sampleCount)
            }
        }
    }

    return output
}
