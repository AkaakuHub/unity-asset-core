import { describe, expect, test } from 'bun:test'
import UPNG from '../../vendor/upng/UPNG.js'
import { getPngEncoderWASM } from '../../wasm/wasmDecoders.js'

describe('FPNG WASM', () => {
    test('RGBAをPNGへencodeして画素を維持する', async () => {
        const rgba = new Uint8Array([
            255, 0, 0, 255,
            0, 255, 0, 255,
            0, 0, 255, 255,
            255, 255, 255, 128,
        ])
        const encoder = await getPngEncoderWASM()
        const png = encoder.encode(rgba, 2, 2)
        const decodedPng = UPNG.decode(png)
        const decodedRgba = new Uint8Array(UPNG.toRGBA8(decodedPng)[0])

        expect(decodedPng.width).toBe(2)
        expect(decodedPng.height).toBe(2)
        expect(decodedRgba).toEqual(rgba)
    })
})
