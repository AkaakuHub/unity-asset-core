import { describe, expect, test } from 'bun:test'
import {
    applyManagerIdentityChanges,
    applyUnityRuntimeIdentityChanges,
} from '../../runtime/applyUnityRuntimeIdentityChanges.js'

describe('Unity runtime identity changes', () => {
    test('TypeTree・external・bundle nodeへ同じidentity置換を適用する', () => {
        let writtenTree = null
        const tree = {
            m_Name: 'example-model-original',
            m_Dependencies: ['example-model-original', 'unchanged'],
            m_StreamData: { path: 'archive:/CAB-aaaaaaaa/CAB-aaaaaaaa.resS' },
        }
        const assetFile = {
            name: 'CAB-aaaaaaaa',
            externals: [{ path: 'archive:/CAB-aaaaaaaa/CAB-aaaaaaaa' }],
            objects: [
                {
                    readTypeTreeObject: () => tree,
                    writeTypeTreeObject: (value) => {
                        writtenTree = value
                    },
                },
            ],
        }
        const manager = {
            assetFiles: [assetFile],
            primaryAssetFile: assetFile,
            bundleFile: { files: [{ node: { path: 'CAB-aaaaaaaa' } }] },
        }

        applyManagerIdentityChanges(
            manager,
            new Map([['example-model-original', 'example-model-edited']]),
            new Map([['CAB-aaaaaaaa', 'CAB-bbbbbbbb']]),
            'CAB-bbbbbbbb',
        )

        expect(writtenTree).toEqual({
            m_Name: 'example-model-edited',
            m_Dependencies: ['example-model-edited', 'unchanged'],
            m_StreamData: { path: 'archive:/CAB-bbbbbbbb/CAB-bbbbbbbb.resS' },
        })
        expect(assetFile.externals).toEqual([
            { path: 'archive:/CAB-bbbbbbbb/CAB-bbbbbbbb' },
        ])
        expect(assetFile.name).toBe('CAB-bbbbbbbb')
        expect(manager.bundleFile.files[0].node.path).toBe('CAB-bbbbbbbb')
    })

    test('source全件に対応しないidentity変更を拒否する', () => {
        const records = [
            { source: { name: 'root' }, manager: managerWithCab('CAB-root') },
            { source: { name: 'dependency' }, manager: managerWithCab('CAB-dependency') },
        ]

        expect(() =>
            applyUnityRuntimeIdentityChanges(records, [
                { sourceName: 'root', outputName: 'new-root', outputCab: 'CAB-new-root' },
            ]),
        ).toThrow('Unity runtime identity change is absent: dependency')
    })
})

function managerWithCab(name) {
    return {
        assetFiles: [{ name, externals: [], objects: [] }],
        primaryAssetFile: { name },
        bundleFile: null,
    }
}
