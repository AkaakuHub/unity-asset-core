import { expect, test } from 'bun:test'
import { BinaryReader } from '../../core/binaryReader.js'
import { parseTypeTreeDirect } from '../../unityfs/typeTree/parser.js'

test('SInt8を符号付き整数として復号する', () => {
    const scalarReader = new BinaryReader(Uint8Array.of(0x80, 0xff, 0x7f))
    expect([
        scalarReader.readInt8(),
        scalarReader.readInt8(),
        scalarReader.readInt8(),
    ]).toEqual([-128, -1, 127])

    const arrayReader = new BinaryReader(
        Uint8Array.of(5, 0, 0, 0, 0x80, 0xff, 0, 100, 0x7f),
        'little',
    )
    const tree = {
        type: 'Array',
        name: 'Array',
        children: [
            { type: 'int', name: 'size', size: 4, children: [] },
            { type: 'SInt8', name: 'data', size: 1, children: [] },
        ],
    }
    expect(
        parseTypeTreeDirect({}, tree, arrayReader, {}, (value) => value),
    ).toEqual([-128, -1, 0, 100, 127])
})
