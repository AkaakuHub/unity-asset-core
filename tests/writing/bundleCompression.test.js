import { describe, expect, test } from 'bun:test'
import { CompressionType } from '../../unityfs/bundleFile/model.js'
import { usesLz4DataBlocks } from '../../unityfs/bundleFile/writer.js'

describe('UnityFS writer compression', () => {
    test('block info headerではなくdata blockの圧縮方式を維持する', () => {
        expect(
            usesLz4DataBlocks([
                { flags: { compressionType: CompressionType.LZ4 } },
            ]),
        ).toBe(true)
        expect(
            usesLz4DataBlocks([
                { flags: { compressionType: CompressionType.None } },
            ]),
        ).toBe(false)
    })
})
