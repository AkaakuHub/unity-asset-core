import { describe, expect, test } from 'bun:test'
import { getLzmaBlockWASM } from '../../wasm/wasmDecoders.js'

const compressedBlock = new Uint8Array([
    93, 0, 0, 128, 0, 0, 42, 155, 137, 39, 120, 97, 37, 244, 93, 15, 105, 49,
    65, 118, 131, 165, 102, 56, 150, 12, 58, 145, 236, 102, 191, 254, 81, 129,
    81, 225, 97, 109, 201, 133, 62, 184, 113, 227, 135, 245, 61, 2, 255, 254,
    89, 168, 0,
])

describe('LZMA WASM', () => {
    test('UnityFS blockの5byte property headerを含むpayloadを復号する', async () => {
        const decoder = await getLzmaBlockWASM()
        const decoded = decoder.decodeBlock(compressedBlock, 38)

        expect(new TextDecoder().decode(decoded)).toBe('UnityFS LZMA source build verification')
    })
})
