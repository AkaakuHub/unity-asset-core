import { describe, expect, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { decodeTexture2D } from '../../decoders/drivers/Texture2DDecoder.js'

describe('ASTC texture decoder', () => {
    test('decodes a saved ASTC 6x6 block to RGBA', async () => {
        const astcBlock = new Uint8Array([
            252, 253, 255, 255, 255, 255, 255, 255, 255, 255, 169, 169, 241, 241, 255, 255,
        ])

        const rgba = await decodeTexture2D(astcBlock, 6, 6, 'ASTC_RGB_6x6')

        expect(rgba).toHaveLength(6 * 6 * 4)
        for (let offset = 0; offset < rgba.length; offset += 4) {
            expect(rgba.slice(offset, offset + 4)).toEqual(new Uint8Array([255, 169, 241, 255]))
        }
    })

    test('保存済みASTC blockをUNORM8精度で復号する', async () => {
        const astcBlock = Uint8Array.fromHex('6f80fcff19038152c45bbcf3fffedc93')

        const rgba = await decodeTexture2D(astcBlock, 6, 6, 'ASTC_RGB_6x6')

        expect(createHash('sha256').update(rgba).digest('hex')).toBe(
            '1704ebdbdefd96ea5573defc87a9f8f3e0ee016bb6891813aada223710b69541',
        )
    })
})
