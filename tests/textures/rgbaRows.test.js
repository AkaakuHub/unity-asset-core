import { describe, expect, test } from 'bun:test'
import { flipRgbaRows, flipRgbaRowsInPlace } from '../../wasm/texture-codec/rgbaRows.js'

describe('RGBA row order', () => {
    test('Unity GPU row orderをtop-left row orderへ反転する', () => {
        const source = new Uint8Array([
            1, 2, 3, 4,
            5, 6, 7, 8,
            9, 10, 11, 12,
            13, 14, 15, 16,
        ])

        expect(flipRgbaRows(source, 2, 2)).toEqual(new Uint8Array([
            9, 10, 11, 12,
            13, 14, 15, 16,
            1, 2, 3, 4,
            5, 6, 7, 8,
        ]))
        expect(source[0]).toBe(1)
    })
})

test('scene textureのrow反転は元buffer内で行い、奇数行の中央を保つ', () => {
    const rgba = new Uint8Array([
        1, 2, 3, 4,
        5, 6, 7, 8,
        9, 10, 11, 12,
    ])
    const flipped = flipRgbaRowsInPlace(rgba, 1, 3)
    expect(flipped).toBe(rgba)
    expect(flipped).toEqual(new Uint8Array([
        9, 10, 11, 12,
        5, 6, 7, 8,
        1, 2, 3, 4,
    ]))
})
