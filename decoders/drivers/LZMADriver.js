import { lzmaBlockWASM } from '../../wasm/wasmDecoders.js'

/**
 * Decompress LZMA data stream
 * @param {Uint8Array} data
 * @param {number} uncompressedSize
 * @returns {Uint8Array}
 */
export function lzmaDecompressDriver(data, uncompressedSize) {
    const decoded = lzmaBlockWASM.decodeBlock(data, uncompressedSize)
    if (decoded === null) throw new Error('LZMA WASM decoder is not initialized')
    return decoded.slice()
}
