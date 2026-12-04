import { expect, test } from 'bun:test'
import { resolveUnityRuntimeAnimationClipObject } from '../../runtime/decodeUnityRuntimeAnimationClip.js'

test('AnimationClipを入力sourceと名前とPathIDで一意に選択する', () => {
    const selected = { name: 'motion' }
    const manager = {
        options: { name: 'android/motion' },
        getObjectInfosByClass(className) {
            expect(className).toBe('AnimationClip')
            return [
                { pathID: -7n, object: selected },
                { pathID: 8n, object: { name: 'other' } },
            ]
        },
    }

    expect(
        resolveUnityRuntimeAnimationClipObject([manager], {
            sourceName: 'android/motion',
            name: 'motion',
            pathId: '-7',
        }),
    ).toEqual({ manager, info: { pathID: -7n, object: selected }, clip: selected })
})

test('AnimationClipの曖昧な名前選択を拒否する', () => {
    const manager = {
        options: { name: 'generated/motion' },
        getObjectInfosByClass: () => [
            { pathID: 1n, object: { name: 'motion' } },
            { pathID: 2n, object: { name: 'motion' } },
        ],
    }

    expect(() =>
        resolveUnityRuntimeAnimationClipObject([manager], {
            sourceName: 'generated/motion',
            name: 'motion',
        }),
    ).toThrow('must resolve exactly once')
})
