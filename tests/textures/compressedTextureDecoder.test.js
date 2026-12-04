import { describe, expect, test } from 'bun:test'
import { decodeTexture2D } from '../../decoders/drivers/Texture2DDecoder.js'

describe('compressed texture decoder', () => {
    test('BC1 blockを共通WASMでRGBAへ復号する', async () => {
        const redBlock = new Uint8Array([0, 248, 0, 0, 0, 0, 0, 0])
        const rgba = await decodeTexture2D(redBlock, 4, 4, 'DXT1')

        expect(rgba).toHaveLength(4 * 4 * 4)
        for (let offset = 0; offset < rgba.length; offset += 4) {
            expect(rgba.slice(offset, offset + 4)).toEqual(new Uint8Array([255, 0, 0, 255]))
        }
    })

    test('不足したcompressed blockを拒否する', async () => {
        await expect(decodeTexture2D(new Uint8Array(7), 4, 4, 'DXT1')).rejects.toThrow(
            'Texture decoder rejected format 1',
        )
    })
})
