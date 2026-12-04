import { expect, test } from 'bun:test'
import { BinaryReader } from '../../core/binaryReader.js'
import { BinaryWriter } from '../../core/binaryWriter.js'
import { parseTypeTreeDirect } from '../../unityfs/typeTree/parser.js'
import { writeTypeTreeDirect } from '../../unityfs/typeTree/writer.js'

const emptyBehaviourTree = {
    type: 'VideoPlayableBehaviour',
    name: 'template',
    size: 0,
    children: [],
}

test('子要素とpayloadを持たないserializable型を空objectとして復号する', () => {
    const reader = new BinaryReader(Uint8Array.of(42), 'little')

    expect(
        parseTypeTreeDirect({}, emptyBehaviourTree, reader, {}, (value) => value),
    ).toEqual({})
    expect(reader.tell()).toBe(0)
})

test('空serializable型はpayloadを書き込まない', () => {
    const writer = new BinaryWriter(0, 'little')

    writeTypeTreeDirect({}, emptyBehaviourTree, writer, {})

    expect(writer.getData()).toEqual(new Uint8Array())
})

test('payloadを持つ未知型は空objectとして扱わない', () => {
    const reader = new BinaryReader(Uint8Array.of(0, 0, 0, 0), 'little')

    expect(() =>
        parseTypeTreeDirect(
            {},
            { ...emptyBehaviourTree, size: 4 },
            reader,
            {},
            (value) => value,
        ),
    ).toThrow('Unknown/unsupported type: VideoPlayableBehaviour')
})
