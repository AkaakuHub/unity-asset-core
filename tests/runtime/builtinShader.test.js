import { expect, test } from 'bun:test'
import {
    resolveUnityBuiltinShaderName,
    resolveUnityShaderName,
} from '../../runtime/unityBuiltinShader.js'

const assetFile = {
    externals: [{ path: 'Resources/unity_builtin_extra' }],
}

test('verified Unity 2022 built-in Shader PathIDを名前へ解決する', () => {
    expect(resolveUnityBuiltinShaderName(assetFile, { fileID: 1, pathID: 10752n })).toBe(
        'Unlit/Texture',
    )
    expect(resolveUnityBuiltinShaderName(assetFile, { fileID: 1, pathID: 10753n })).toBe(
        'Sprites/Default',
    )
    expect(resolveUnityBuiltinShaderName(assetFile, { fileID: 1, pathID: 10757n })).toBe(
        'Sprites/Mask',
    )
    expect(resolveUnityBuiltinShaderName(assetFile, { fileID: 1, pathID: 10770n })).toBe(
        'UI/Default',
    )
})

test('未検証のbuilt-in Shader PathIDを受理しない', () => {
    expect(() =>
        resolveUnityBuiltinShaderName(assetFile, { fileID: 1, pathID: 6n }),
    ).toThrow('Unity built-in Shader PathID is unsupported: 6')
})

test('外部Shaderオブジェクトをbuilt-in Shaderより先に解決する', () => {
    const pointer = {
        fileID: 1,
        pathID: -4294967297n,
        object: { name: '', parsedForm: { name: 'Example/Lit' } },
    }

    expect(resolveUnityShaderName({ externals: [{ path: 'archive:/CAB-shader/CAB-shader' }] }, pointer)).toBe(
        'Example/Lit',
    )
})

test('built-in Shaderを外部assetの読込なしで解決する', () => {
    const pointer = {
        fileID: 1,
        pathID: 10753n,
        get object() {
            throw new Error('built-in Shaderを外部assetとして解決してはいけない')
        },
    }

    expect(resolveUnityShaderName(assetFile, pointer)).toBe('Sprites/Default')
})
