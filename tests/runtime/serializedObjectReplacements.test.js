import { expect, test } from 'bun:test'
import { applyUnityRuntimeSerializedObjectReplacements } from '../../runtime/applyUnityRuntimeSerializedObjectReplacements.js'

test('serialized objectをsourceとpath IDで一意に置換し入力fieldを共有しない', () => {
    let written = null
    const info = {
        pathID: 42n,
        className: 'MonoBehaviour',
        readTypeTreeObject: () => ({ m_Name: 'before' }),
        writeTypeTreeObject: (fields) => {
            written = fields
        },
    }
    const fields = {
        m_Name: 'after',
        Values: [new Uint8Array([1, 2])],
    }

    applyUnityRuntimeSerializedObjectReplacements(
        [
            {
                source: { name: 'example-settings' },
                manager: {
                    assetFiles: [
                        {
                            objects: [info],
                        },
                    ],
                },
            },
        ],
        [
            {
                sourceName: 'example-settings',
                pathId: '42',
                expectedClassName: 'MonoBehaviour',
                fields,
            },
        ],
    )

    fields.Values[0][0] = 9
    expect(written).toEqual({
        m_Name: 'after',
        Values: [new Uint8Array([1, 2])],
    })
})

test('複数のserialized fileでpath IDが重複する場合は書き込まない', () => {
    let writes = 0
    const info = {
        pathID: 42n,
        className: 'MonoBehaviour',
        readTypeTreeObject: () => ({}),
        writeTypeTreeObject: () => { writes += 1 },
    }
    expect(() => applyUnityRuntimeSerializedObjectReplacements(
        [{ source: { name: 'example-settings' }, manager: {
            assetFiles: [{ objects: [info] }, { objects: [{ ...info }] }],
        } }],
        [{ sourceName: 'example-settings', pathId: '42', expectedClassName: 'MonoBehaviour', fields: {} }],
    )).toThrow('must resolve exactly once')
    expect(writes).toBe(0)
})
