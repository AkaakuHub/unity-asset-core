import { describe, expect, test } from 'bun:test'
import {
    astcRgb6x6MipChainByteLength,
    decodeCompressedTexture,
    encodeAstcRgb6x6MipChainTopLeft,
    TextureCompressionFormat,
} from '../../wasm/texture-codec/codec.js'

describe('ASTC texture encoder', () => {
    test('encodes top-left RGBA directly to Unity row order', async () => {
        const width = 6
        const height = 12
        const rgba = new Uint8Array(width * height * 4)
        fillRows(rgba, width, 0, 6, [255, 0, 0, 255])
        fillRows(rgba, width, 6, 12, [0, 0, 255, 255])

        const encoded = await encodeAstcRgb6x6MipChainTopLeft(rgba, width, height, 1)
        const decoded = await decodeCompressedTexture(
            encoded,
            width,
            height,
            TextureCompressionFormat.ASTC,
            6,
            6,
        )

        expect(encoded).toHaveLength(32)
        expect(decoded.slice(0, 4)).toEqual(new Uint8Array([0, 0, 255, 255]))
        expect(decoded.slice((height - 1) * width * 4, (height - 1) * width * 4 + 4)).toEqual(
            new Uint8Array([255, 0, 0, 255]),
        )
    })

    test('builds every requested mip level without intermediate image formats', async () => {
        const width = 7
        const height = 5
        const mipCount = 4
        const rgba = new Uint8Array(width * height * 4).fill(255)

        const encoded = await encodeAstcRgb6x6MipChainTopLeft(rgba, width, height, mipCount)

        expect(encoded).toHaveLength(astcRgb6x6MipChainByteLength(width, height, mipCount))
        expect(encoded).toHaveLength(80)
    })
})

function fillRows(rgba, width, startRow, endRow, color) {
    for (let row = startRow; row < endRow; row += 1) {
        for (let column = 0; column < width; column += 1) {
            rgba.set(color, (row * width + column) * 4)
        }
    }
}
