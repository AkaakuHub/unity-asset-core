import { describe, expect, test } from 'bun:test'
import {
    requiredUnityComponentSlotIndex,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
    unityRuntimePPtr,
} from '../../runtime/unityRuntimeObjectSelector.js'

describe('Unity runtime object selectors', () => {
    test('同じscene objectから入力source名とPathIDとcomponent slotを投影する', () => {
        const renderer = object(-20n, 'root')
        const gameObject = {
            name: 'Body',
            components: [{ object: object(-10n, 'root') }, { object: renderer }],
        }

        expect(unityRuntimeObjectSourceName(renderer)).toBe('root')
        expect(unityRuntimeObjectPathId(renderer)).toBe('-20')
        expect(requiredUnityComponentSlotIndex(gameObject, renderer)).toBe(1)
    })

    test('同じcomponentが複数slotにある場合は曖昧なselectorを拒否する', () => {
        const renderer = object(20n, 'root')
        const gameObject = {
            name: 'Body',
            components: [{ object: renderer }, { object: renderer }],
        }

        expect(() => requiredUnityComponentSlotIndex(gameObject, renderer)).toThrow(
            'Body component slot is absent or ambiguous',
        )
    })

    test('解析済みPPtrのfile IDとPathIDを変更せず保持する', () => {
        expect(unityRuntimePPtr({ fileID: 3, pathID: -20n }, 'bone')).toEqual({
            fileId: 3,
            pathId: '-20',
        })
        expect(() => unityRuntimePPtr({ fileID: -1, pathID: 20n }, 'bone')).toThrow(
            'Unity bone PPtr is invalid',
        )
    })
})

function object(pathID, sourceName) {
    return {
        pathID,
        reader: {
            assetFile: {
                context: { options: { name: sourceName } },
            },
        },
    }
}
