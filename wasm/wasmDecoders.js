import { readModuleBytes } from '../core/readModuleBytes.js'

const lz4WasmUrl = new URL('./lz4-wasm/lz4-block-codec.wasm', import.meta.url)
const lzmaWasmUrl = new URL('./lzma/lzma-block-codec.wasm', import.meta.url)
const pngWasmUrl = new URL('./fpng/fpng.wasm', import.meta.url)

async function instantiateWasm(url, imports) {
    return WebAssembly.instantiate(await readModuleBytes(url), imports)
}

// 1. Initialize LZ4 WASM
let lz4Instance = null
let lz4InitPromise = null

export async function getLz4BlockWASM() {
    if (lz4Instance) return lz4BlockWASM
    if (!lz4InitPromise) {
        lz4InitPromise = (async () => {
            if (typeof WebAssembly === 'undefined') throw new Error('WebAssembly is unavailable')
            try {
                const result = await instantiateWasm(lz4WasmUrl)
                lz4Instance = result.instance || result
                return lz4BlockWASM
            } catch (err) {
                console.warn('[unityfs-js] Failed to async instantiate LZ4 WebAssembly:', err)
                throw err
            }
        })()
    }
    return lz4InitPromise
}

// Memory growth helper for LZ4
function growLz4MemoryTo(instance, byteLength) {
    const exports = instance.exports
    const needed = exports.getLinearMemoryOffset() + byteLength
    const pageCountBefore = exports.memory.buffer.byteLength >>> 16
    const pageCountAfter = (needed + 65535) >>> 16
    if (pageCountAfter > pageCountBefore) {
        exports.memory.grow(pageCountAfter - pageCountBefore)
    }
    return exports.memory.buffer
}

export const lz4BlockWASM = {
    decodeBlock(input, inputOffset, outputSize) {
        if (!lz4Instance) return null
        if (input instanceof ArrayBuffer) {
            input = new Uint8Array(input)
        }
        const inputSize = input.byteLength
        const exports = lz4Instance.exports
        const mem0 = exports.getLinearMemoryOffset()
        const memBuffer = growLz4MemoryTo(lz4Instance, inputSize + outputSize)

        const inputArea = new Uint8Array(memBuffer, mem0, inputSize)
        inputArea.set(input)

        const decodedSize = exports.lz4BlockDecode(mem0 + inputOffset, inputSize - inputOffset, mem0 + inputSize)
        if (decodedSize === 0) {
            return null
        }
        return new Uint8Array(memBuffer, mem0 + inputSize, decodedSize)
    },
}

// 2. Initialize LZMA WASM
let lzmaInstance = null
let lzmaInitPromise = null

export async function getLzmaBlockWASM() {
    if (lzmaInstance) return lzmaBlockWASM
    if (!lzmaInitPromise) {
        lzmaInitPromise = (async () => {
            if (typeof WebAssembly === 'undefined') throw new Error('WebAssembly is unavailable')
            try {
                const result = await instantiateWasm(lzmaWasmUrl)
                lzmaInstance = result.instance || result
                return lzmaBlockWASM
            } catch (err) {
                console.warn('[unityfs-js] Failed to async instantiate LZMA WebAssembly:', err)
                throw err
            }
        })()
    }
    return lzmaInitPromise
}

// Memory growth helper for LZMA
function growLzmaMemoryTo(instance, byteLength) {
    const exports = instance.exports
    const needed = exports.getLinearMemoryOffset() + byteLength
    const pageCountBefore = exports.memory.buffer.byteLength >>> 16
    const pageCountAfter = (needed + 65535) >>> 16
    if (pageCountAfter > pageCountBefore) {
        exports.memory.grow(pageCountAfter - pageCountBefore)
    }
    return exports.memory.buffer
}

export const lzmaBlockWASM = {
    decodeBlock(input, outputSize) {
        if (!lzmaInstance) return null
        if (input instanceof ArrayBuffer) {
            input = new Uint8Array(input)
        }
        const inputSize = input.byteLength
        const exports = lzmaInstance.exports
        const mem0 = exports.getLinearMemoryOffset()
        const memBuffer = growLzmaMemoryTo(lzmaInstance, inputSize + outputSize)

        const inputArea = new Uint8Array(memBuffer, mem0, inputSize)
        inputArea.set(input)

        const decodedSize = exports.lzmaBlockDecode(mem0, inputSize, mem0 + inputSize, outputSize)
        if (decodedSize === 0) {
            return null
        }
        return new Uint8Array(memBuffer, mem0 + inputSize, decodedSize)
    },
}

export async function initializeUnityWasmDecoders() {
    await Promise.all([getLz4BlockWASM(), getLzmaBlockWASM()])
}

// 3. Initialize PNG Encoder WASM (fpng WASM)
let pngInstance = null
let pngInitPromise = null

export async function getPngEncoderWASM() {
    if (pngInstance) {
        return pngEncoderWASM
    }
    if (!pngInitPromise) {
        pngInitPromise = (async () => {
            if (typeof WebAssembly === 'undefined') throw new Error('WebAssembly is unavailable')
            try {
                const wasiNoOp = () => 0
                const wasmImports = {
                    wasi_snapshot_preview1: {
                        fd_close: wasiNoOp,
                        fd_seek: wasiNoOp,
                        fd_write: wasiNoOp,
                    },
                }
                const result = await instantiateWasm(pngWasmUrl, wasmImports)
                pngInstance = result.instance || result
                pngInstance.exports.fpng_init_wasm()
                return pngEncoderWASM
            } catch (err) {
                console.error('[unityfs-js] Failed to async instantiate PNG WebAssembly (fpng):', err)
                throw err
            }
        })()
    }
    return pngInitPromise
}

export const pngEncoderWASM = {
    encode(rgbaData, width, height) {
        if (!pngInstance) {
            throw new Error('PNG WASM encoder is not initialized')
        }
        if (rgbaData instanceof ArrayBuffer) {
            rgbaData = new Uint8Array(rgbaData)
        }
        const rgbaSize = rgbaData.byteLength
        const exports = pngInstance.exports

        // Allocate memory for input RGBA data
        const inputPointer = exports.malloc(rgbaSize)
        if (!inputPointer) {
            throw new Error(`PNG WASM input allocation failed: ${rgbaSize}`)
        }
        const targetView = new Uint8Array(exports.memory.buffer, inputPointer, rgbaSize)
        targetView.set(rgbaData)

        // Allocate metadata pointers (outPointer at offset 0, outSize at offset 4)
        const metadataPointer = exports.malloc(8)
        if (!metadataPointer) {
            exports.free(inputPointer)
            throw new Error('PNG WASM metadata allocation failed')
        }

        const error = exports.fpng_encode_rgba_wasm(
            inputPointer,
            width,
            height,
            metadataPointer,
            metadataPointer + 4
        )

        // Free input buffer
        exports.free(inputPointer)

        if (error !== 0) {
            exports.free(metadataPointer)
            throw new Error(`PNG WASM encoder returned error code: ${error}`)
        }

        // Read output pointer & size from metadata
        const metadata = new Uint32Array(exports.memory.buffer, metadataPointer, 2)
        const outputPointer = metadata[0]
        const outputSize = metadata[1]
        exports.free(metadataPointer)

        // Copy encoded PNG data out
        const output = new Uint8Array(exports.memory.buffer, outputPointer, outputSize).slice()
        exports.free(outputPointer)

        return output
    },
}
