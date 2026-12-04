import { expect, test } from 'bun:test'
import UPNG from '../../vendor/upng/UPNG.js'
import { encodeUnityRuntimeTexturePng } from '../../runtime/encodeUnityRuntimeTexturePng.js'

test('encodes a runtime 2D texture to a lossless PNG', async () => {
    const rgba = new Uint8Array([
        255, 0, 0, 255,
        0, 255, 0, 128,
    ])
    const png = await encodeUnityRuntimeTexturePng({
        dimension: '2d',
        width: 2,
        height: 1,
        rgba,
    })
    const decoded = UPNG.decode(png)

    expect([decoded.width, decoded.height]).toEqual([2, 1])
    expect(new Uint8Array(UPNG.toRGBA8(decoded)[0])).toEqual(rgba)
})

test('rejects an incomplete runtime texture', async () => {
    await expect(
        encodeUnityRuntimeTexturePng({
            dimension: '2d',
            width: 2,
            height: 1,
            rgba: new Uint8Array(4),
        }),
    ).rejects.toThrow('Unity runtime PNG encoding requires a complete 2D RGBA texture')
})
