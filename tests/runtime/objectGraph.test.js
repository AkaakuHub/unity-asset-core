import { expect, test } from 'bun:test'
import { projectUnityRuntimeTextAsset } from '../../runtime/decodeUnityRuntimeObjectGraph.js'
import { collectUnityRuntimeExternalReferences } from '../../runtime/collectUnityRuntimeExternalReferences.js'

test('TextAssetを所有sourceと独立したbyte payloadへ投影する', () => {
    const sourceBytes = Uint8Array.from([0x73, 0x6b, 0x65, 0x6c])
    const textAsset = {
        pathID: 41n,
        name: 'sample_character',
        data: sourceBytes,
        reader: {
            classID: 49,
            assetFile: {
                name: 'CAB-spine',
                context: { options: { name: 'spine_sample_character' } },
            },
        },
    }

    const result = projectUnityRuntimeTextAsset(textAsset)
    sourceBytes[0] = 0

    expect(result).toEqual({
        id: 'CAB-spine:41',
        sourceName: 'spine_sample_character',
        serializedFileName: 'CAB-spine',
        pathId: '41',
        name: 'sample_character',
        bytes: Uint8Array.from([0x73, 0x6b, 0x65, 0x6c]),
    })
})

test('SerializedFileの外部参照を解決済みCABへ投影する', () => {
    const target = { name: 'CAB-character' }
    const document = {
        resolveExternalAssetFile: (path) => (path === 'CAB-character' ? target : null),
    }
    const managers = [
        {
            assetFiles: [
                {
                    name: 'CAB-playable',
                    externals: [{ path: 'CAB-character' }, { path: 'missing' }],
                },
            ],
        },
    ]

    expect(collectUnityRuntimeExternalReferences(managers, document)).toEqual([
        {
            sourceSerializedFileName: 'CAB-playable',
            fileId: 1,
            targetSerializedFileName: 'CAB-character',
        },
        {
            sourceSerializedFileName: 'CAB-playable',
            fileId: 2,
            targetSerializedFileName: null,
        },
    ])
})
