import { lz4BlockWASM } from '../../wasm/wasmDecoders.js'

/**
 * Decompress LZ4 data block
 * @param {Uint8Array} data
 * @param {number} uncompressedSize
 * @returns {Uint8Array}
 */
export function lz4DecompressDriver(data, uncompressedSize) {
    const decoded = lz4BlockWASM.decodeBlock(data, 0, uncompressedSize)
    if (decoded === null) throw new Error('LZ4 WASM decoder is not initialized')
    return decoded.slice()
}
