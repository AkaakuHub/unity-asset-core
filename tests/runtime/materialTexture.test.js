import { describe, expect, test } from 'bun:test'
import { registerDefaultClasses } from '../../core/registerDefaultClasses.js'
import {
    hasUnityRuntimeTextureImageData,
    resolveUnityRuntimeSampledTexture,
} from '../../runtime/unityRuntimeMaterialTexture.js'

registerDefaultClasses()

function pointer(classID) {
    const object = { pathID: 42n, reader: { classID } }
    return { fileID: 1, pathID: 42n, object }
}

describe('Unity runtime Material texture', () => {
    test('Texture2Dをsample対象として返す', () => {
        const texture = pointer(28)
        expect(resolveUnityRuntimeSampledTexture(texture, 'Material texture')).toBe(
            texture.object,
        )
    })

    test('Texture3Dをsample対象として返す', () => {
        const texture = pointer(117)
        expect(resolveUnityRuntimeSampledTexture(texture, 'Material texture')).toBe(
            texture.object,
        )
    })

    test('RenderTextureを非sample対象として返す', () => {
        expect(resolveUnityRuntimeSampledTexture(pointer(84), 'Material texture')).toBeNull()
    })

    test('未解決の非null PPtrを拒否する', () => {
        expect(() =>
            resolveUnityRuntimeSampledTexture(
                { fileID: 1, pathID: 42n, object: null },
                'Material texture',
            ),
        ).toThrow('Material texture points to a missing Unity object')
    })
})

test('zero-size Texture2Dを画像dataとして扱わない', () => {
    expect(
        hasUnityRuntimeTextureImageData({
            ...pointer(28).object,
            width: 0,
            height: 0,
        }),
    ).toBe(false)
    expect(
        hasUnityRuntimeTextureImageData({
            ...pointer(28).object,
            width: 512,
            height: 512,
        }),
    ).toBe(true)
})

test('TypeTreeで復号するTexture3Dを画像dataとして扱う', () => {
    expect(hasUnityRuntimeTextureImageData(pointer(117).object)).toBe(true)
})
