import { describe, expect, test } from 'bun:test'
import { BinaryWriter } from '../../core/binaryWriter.js'
import { ObjectReader } from '../../unityfs/objectReader.js'
import { GameObject } from '../../unityfs/classes/gameObject.js'

function createGameObjectReader({ tag, isActive }) {
    const writer = new BinaryWriter(0, 'little')
    writer.writeInt32(0)
    writer.writeInt32(17)
    writer.writeAlignedString('CharacterRoot')
    writer.writeUInt16(tag)
    writer.writeUInt8(isActive ? 1 : 0)
    const bytes = writer.getData()
    const reader = new ObjectReader(bytes, 22, '2022.3.62f2', 'Android', 1n, 0, bytes.length, 1, 0)
    reader.endian = 'little'
    return reader
}

describe('GameObject', () => {
    test('reads the serialized tag and active state after the aligned name', () => {
        const reader = createGameObjectReader({ tag: 20_000, isActive: false })

        const gameObject = new GameObject(reader)

        expect(gameObject.tag).toBe(20_000)
        expect(gameObject.isActive).toBe(false)
        expect(reader.tell()).toBe(reader.size)
    })
})
