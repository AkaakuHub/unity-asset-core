import { expect, test } from 'bun:test'
import {
    updateSerializedMuscleClipSize,
    verifySerializedMuscleClipSize,
} from '../../runtime/animationClip/serializedMuscleClipSize.js'

test('MuscleClipの配列長をTypeTree writerで実計測し、古いsizeを拒否する', () => {
    const muscleTree = {
        name: 'm_MuscleClip',
        type: 'ClipMuscleConstant',
        children: [{
            name: 'samples',
            type: 'vector',
            children: [{
                type: 'Array',
                children: [
                    { name: 'size', type: 'int', size: 4, children: [] },
                    { name: 'data', type: 'float', size: 4, children: [] },
                ],
            }],
        }],
    }
    const fields = { m_MuscleClipSize: 0, m_MuscleClip: { samples: [1, 2] } }
    const info = {
        pathID: 9n,
        typeID: 0,
        _reader: { endian: 'little' },
        assetFile: { types: [{ tree: { children: [muscleTree] } }] },
        readTypeTreeObject: () => fields,
    }
    updateSerializedMuscleClipSize(info, fields)
    expect(() => verifySerializedMuscleClipSize(info)).not.toThrow()
    const initialSize = fields.m_MuscleClipSize
    fields.m_MuscleClip.samples.push(3)
    expect(() => verifySerializedMuscleClipSize(info)).toThrow('size differs')
    updateSerializedMuscleClipSize(info, fields)
    expect(fields.m_MuscleClipSize - initialSize).toBe(Float32Array.BYTES_PER_ELEMENT)
    expect(() => verifySerializedMuscleClipSize(info)).not.toThrow()
})
