import { describe, expect, test } from 'bun:test'
import { decodeCubemapFaces } from '../../unityfs/classes/cubemap.js'

function constantAstcBlock(red) {
    return new Uint8Array([
        252, 253, 255, 255, 255, 255, 255, 255,
        red, red, 0, 0, 0, 0, 255, 255,
    ])
}

function cubemap() {
    return {
        name: 'Reflection',
        width: 2,
        height: 2,
        imageCount: 6,
        mipCount: 2,
        textureFormat: 'ASTC_RGB_6x6',
        data: new Uint8Array([...Array(12).keys()].flatMap((index) =>
            [...constantAstcBlock(index * 20)],
        )),
    }
}

describe('Cubemap faces', () => {
    test('RGB24の6面とmipmapを共通Texture decoderでRGBAへ復号する', async () => {
        const data = new Uint8Array([...Array(6).keys()].flatMap((face) => [
            ...Array(4).fill([face, 20, 30]).flat(), face + 10, 40, 50,
        ]))
        const faces = await decodeCubemapFaces({ ...cubemap(), textureFormat: 'RGB24', data })
        for (const [face, { mipmaps }] of faces.entries()) {
            expect([...mipmaps[0].rgba]).toEqual(Array(4).fill([face, 20, 30, 255]).flat())
            expect([...mipmaps[1].rgba]).toEqual([face + 10, 40, 50, 255])
        }
        await expect(decodeCubemapFaces({
            ...cubemap(), textureFormat: 'RGB24', data: data.subarray(6),
        })).rejects.toThrow('byte length')
    })

    test('各面のmip chainを保存順に復号する', async () => {
        const faces = await decodeCubemapFaces(cubemap())
        expect(faces).toHaveLength(6)
        for (const [face, { mipmaps }] of faces.entries()) {
            expect(mipmaps).toHaveLength(2)
            for (const [level, mipmap] of mipmaps.entries()) {
                expect(mipmap.width).toBe(2 >> level)
                expect(mipmap.height).toBe(2 >> level)
                expect(mipmap.rgba).toHaveLength(mipmap.width * mipmap.height * 4)
                for (let offset = 0; offset < mipmap.rgba.length; offset += 4) {
                    expect([...mipmap.rgba.subarray(offset, offset + 4)]).toEqual([
                        (face * 2 + level) * 20, 0, 0, 255,
                    ])
                }
            }
        }
    })

    test('外部resourceの保存範囲から6面を読む', async () => {
        const source = cubemap()
        const ranges = []
        const faces = await decodeCubemapFaces({
            ...source,
            data: new Uint8Array(),
            streamData: { path: 'cube.resS', offset: 32, size: source.data.length },
            reader: { assetFile: { context: {
                resolveResource(path, offset, size) {
                    ranges.push({ path, offset, size })
                    return source.data
                },
            } } },
        })
        expect(ranges).toEqual([{ path: 'cube.resS', offset: 32, size: 192 }])
        expect(faces[5].mipmaps[1].rgba[0]).toBe(220)
    })

    test('欠損した面と過剰なmipを拒否する', async () => {
        await expect(decodeCubemapFaces({ ...cubemap(), imageCount: 1 })).rejects.toThrow('dimensions')
        await expect(decodeCubemapFaces({ ...cubemap(), mipCount: 3 })).rejects.toThrow('dimensions')
        await expect(decodeCubemapFaces({ ...cubemap(), data: new Uint8Array(191) })).rejects.toThrow('byte length')
    })
})
