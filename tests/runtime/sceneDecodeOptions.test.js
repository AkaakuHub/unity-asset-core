import { expect, test } from 'bun:test'
import { serializedObjectSelected } from '../../runtime/decodeUnityRuntimeScene.js'
import { validateUnityRuntimeSceneDecodeOptions } from '../../runtime/unityRuntimeSceneDecodeOptions.js'

test('ScriptableObject選択は生assembly名の.dllを正規化して比較する', () => {
    const object = {
        script: {
            object: {
                assemblyName: 'Core.dll',
                namespace: 'Example.Environment',
                className: 'EnvironmentSettings',
            },
        },
    }
    expect(serializedObjectSelected(object, {
        scripts: [{
            assemblyName: 'Core',
            namespace: 'Example.Environment',
            className: 'EnvironmentSettings',
        }],
    })).toBeTrue()
    expect(serializedObjectSelected(object, {
        scripts: [{
            assemblyName: 'Core',
            namespace: 'Example.Environment',
            className: 'Other',
        }],
    })).toBeFalse()
})

test('複数sceneのserialized object取得方針を必須にする', () => {
    expect(validateUnityRuntimeSceneDecodeOptions({ serializedObjects: 'none' })).toEqual({
        serializedObjects: 'none',
    })
    expect(
        validateUnityRuntimeSceneDecodeOptions({
            serializedObjects: {
                scripts: [
                    {
                        assemblyName: 'Example.Physics',
                        namespace: 'Example.Physics',
                        className: 'PreBuildScriptableObject',
                    },
                ],
            },
        }),
    ).toEqual({
        serializedObjects: {
            scripts: [
                {
                    assemblyName: 'Example.Physics',
                    namespace: 'Example.Physics',
                    className: 'PreBuildScriptableObject',
                },
            ],
        },
    })
    expect(() => validateUnityRuntimeSceneDecodeOptions({})).toThrow(
        'Unity runtime serialized object selection is invalid',
    )
    expect(() =>
        validateUnityRuntimeSceneDecodeOptions({
            serializedObjects: { scripts: [{ assemblyName: '', namespace: '', className: '' }] },
        }),
    ).toThrow('Unity runtime serialized object selection is invalid')
})
