import { describe, expect, test } from 'bun:test'
import { BinaryWriter } from '../../core/binaryWriter.js'
import { Material } from '../../unityfs/classes/material.js'
import { ObjectReader } from '../../unityfs/objectReader.js'

function createMaterialReader() {
    const writer = new BinaryWriter(0, 'little')
    writer.writeAlignedString('SampleMaterial')
    writer.writeInt32(0)
    writer.writeInt64(0n)
    writer.writeInt32(0)
    writer.writeInt32(0)
    writer.writeUInt32(5)
    writer.writeBool(true)
    writer.writeBool(true)
    writer.align(4)
    writer.writeInt32(2450)
    writer.writeInt32(0)
    writer.writeInt32(0)
    writer.writeInt32(0)
    writer.writeInt32(0)
    writer.writeInt32(0)
    writer.writeInt32(0)
    const bytes = writer.getData()
    const reader = new ObjectReader(bytes, 22, '2022.3.62f2', 'Android', 1n, 0, bytes.length, 21, 0)
    reader.endian = 'little'
    return reader
}

describe('Material', () => {
    test('preserves both instancing and double-sided GI flags', () => {
        const reader = createMaterialReader()

        const material = new Material(reader)

        expect(material.lightmapFlags).toBe(5)
        expect(material.enableInstancingVariants).toBe(true)
        expect(material.doubleSidedGI).toBe(true)
        expect(material.customRenderQueue).toBe(2450)
        expect(reader.tell()).toBe(reader.size)
    })
})
