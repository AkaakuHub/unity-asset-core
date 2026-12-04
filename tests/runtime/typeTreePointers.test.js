import { expect, test } from 'bun:test'
import { collectUnityTypeTreePointers } from '../../runtime/collectUnityTypeTreePointers.js'

test('TypeTreeから指定型の参照だけを順序どおり収集する', () => {
    const tree = {
        type: 'MonoBehaviour',
        name: 'Base',
        children: [
            {
                type: 'vector',
                name: 'judgements',
                children: [
                    {
                        type: 'Array',
                        name: 'Array',
                        children: [
                            { type: 'int', name: 'size', children: [] },
                            { type: 'PPtr<Sprite>', name: 'data', children: [] },
                        ],
                    },
                ],
            },
            { type: 'PPtr<$Material>', name: 'material', children: [] },
            { type: 'PPtr<Sprite>', name: 'current', children: [] },
        ],
    }
    const first = { m_FileID: 1, m_PathID: 12 }
    const second = { m_FileID: 1, m_PathID: 13 }
    const current = { m_FileID: 0, m_PathID: 21 }

    expect(
        collectUnityTypeTreePointers(
            {
                judgements: [first, second],
                material: { m_FileID: 0, m_PathID: 20 },
                current,
            },
            tree,
            'PPtr<Sprite>',
        ),
    ).toEqual([
        { value: first, path: 'Base.judgements[0]' },
        { value: second, path: 'Base.judgements[1]' },
        { value: current, path: 'Base.current' },
    ])

    expect(
        collectUnityTypeTreePointers(
            {
                judgements: [first, second],
                material: { m_FileID: 0, m_PathID: 20 },
                current,
            },
            tree,
            'PPtr<$Material>',
        ),
    ).toEqual([
        {
            value: { m_FileID: 0, m_PathID: 20 },
            path: 'Base.material',
        },
    ])
})
