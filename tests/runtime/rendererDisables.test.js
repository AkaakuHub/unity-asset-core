import { describe, expect, test } from 'bun:test'
import { applyUnityRuntimeRendererDisables } from '../../runtime/applyUnityRuntimeRendererDisables.js'

describe('Unity runtime renderer disables', () => {
    test('GameObject component slotが指すSkinnedMeshRendererだけを無効化する', () => {
        let writtenTree = null
        const rendererTree = { m_Enabled: true }
        const objects = new Map([
            [
                10n,
                objectInfo('GameObject', {
                    m_Component: [
                        { component: { m_FileID: 0, m_PathID: 20n } },
                        { component: { m_FileID: 0, m_PathID: 30n } },
                    ],
                }),
            ],
            [20n, objectInfo('Transform', {})],
            [
                30n,
                {
                    ...objectInfo('SkinnedMeshRenderer', rendererTree),
                    writeTypeTreeObject: (value) => {
                        writtenTree = value
                    },
                },
            ],
        ])
        const records = [
            {
                source: { name: 'character' },
                manager: { getObjectInfoByPathId: (pathId) => objects.get(pathId) ?? null },
            },
        ]

        applyUnityRuntimeRendererDisables(records, [
            {
                sourceName: 'character',
                gameObjectPathId: '10',
                componentSlotIndex: 1,
            },
        ])

        expect(writtenTree).toEqual({ m_Enabled: false })
    })

    test('外部component参照を拒否する', () => {
        const gameObject = objectInfo('GameObject', {
            m_Component: [{ component: { m_FileID: 1, m_PathID: 30n } }],
        })

        expect(() =>
            applyUnityRuntimeRendererDisables(
                [
                    {
                        source: { name: 'character' },
                        manager: {
                            getObjectInfoByPathId: (pathId) => (pathId === 10n ? gameObject : null),
                        },
                    },
                ],
                [
                    {
                        sourceName: 'character',
                        gameObjectPathId: '10',
                        componentSlotIndex: 0,
                    },
                ],
            ),
        ).toThrow('Unity renderer disable component must be local: 10')
    })
})

function objectInfo(className, tree) {
    return { className, readTypeTreeObject: () => tree, writeTypeTreeObject: () => {} }
}
