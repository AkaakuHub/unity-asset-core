import { describe, expect, test } from 'bun:test'
import { BinaryWriter } from '../../core/binaryWriter.js'
import { ObjectReader } from '../../unityfs/objectReader.js'
import { GLTextureSettings } from '../../unityfs/classes/texture2d/model.js'

function createSettingsReader() {
    const writer = new BinaryWriter(0, 'little')
    writer.writeInt32(1)
    writer.writeInt32(8)
    writer.writeFloat32(-0.75)
    writer.writeInt32(2)
    writer.writeInt32(1)
    writer.writeInt32(0)
    const bytes = writer.getData()
    const reader = new ObjectReader(bytes, 22, '2022.3.62f2', 'Android', 1n, 0, bytes.length, 28, 0)
    reader.endian = 'little'
    return reader
}

describe('GLTextureSettings', () => {
    test('reads floating-point mip bias and independent U, V, W wrapping', () => {
        const reader = createSettingsReader()

        const settings = new GLTextureSettings(reader)

        expect(settings).toMatchObject({
            filterMode: 1,
            anisotropicFiltering: 8,
            mipBias: -0.75,
            wrapU: 2,
            wrapV: 1,
            wrapW: 0,
        })
        expect(reader.tell()).toBe(reader.size)
    })
})
