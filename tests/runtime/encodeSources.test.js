import { describe, expect, test } from 'bun:test'
import {
    encodeUnityRuntimeSourcePair,
    encodeUnityRuntimeSources,
} from '../../runtime/encode.js'
import { verifyUnityRuntimeEncodedManager } from '../../runtime/encodeUnityRuntimeSources.js'

describe('Unity runtime source encode', () => {
    test('空のsourceを拒否する', async () => {
        await expect(encodeUnityRuntimeSources([])).rejects.toThrow(
            'Unity runtime encode requires at least one source',
        )
    })

    test('重複source名をparse前に拒否する', async () => {
        await expect(
            encodeUnityRuntimeSources([
                { name: 'same', bytes: new Uint8Array() },
                { name: 'same', bytes: new Uint8Array() },
            ]),
        ).rejects.toThrow('Unity runtime encode source name is duplicated: same')
    })

    test('AndroidとiOSが揃わないpair encodeを拒否する', async () => {
        await expect(
            encodeUnityRuntimeSourcePair({
                android: { sources: [] },
            }),
        ).rejects.toThrow('Unity runtime ios encode input is absent')
    })

    test('再decode後のobject bytes差を成功扱いしない', () => {
        const expected = managerWithObject(new Uint8Array([1, 2, 3]))
        const actual = managerWithObject(new Uint8Array([1, 2, 4]))

        expect(() => verifyUnityRuntimeEncodedManager(expected, actual, 'character')).toThrow(
            'Unity runtime encoded object differs: character',
        )
    })
})

function managerWithObject(bytes) {
    return {
        assetFiles: [
            {
                name: 'CAB-test',
                externals: [],
                objects: [
                    {
                        pathID: 1n,
                        classID: 1,
                        serialize: () => bytes,
                    },
                ],
            },
        ],
        bundleFile: null,
    }
}
