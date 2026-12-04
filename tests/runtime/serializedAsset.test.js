import { expect, test } from 'bun:test'
import { resolveUnityRuntimeSerializedAssetObject } from '../../runtime/decodeUnityRuntimeSerializedAsset.js'

function manager(name, entries) {
    return {
        options: { name },
        getObjectInfosByClass: () => [{ object: { container: entries } }],
    }
}

test('入力sourceのAssetBundle containerから単体serialized assetを一意に解決する', () => {
    const target = { name: 'CameraParams' }
    const managers = [
        manager('dependency', []),
        manager('camera-settings', [
            { key: 'camera-settings', value: { asset: { object: target } } },
        ]),
    ]

    expect(resolveUnityRuntimeSerializedAssetObject(managers, 'camera-settings')).toBe(target)
})

test('同名containerが複数なら単体serialized assetとして受理しない', () => {
    const entry = { key: 'setting', value: { asset: { object: {} } } }
    const managers = [manager('setting', [entry, entry])]

    expect(() => resolveUnityRuntimeSerializedAssetObject(managers, 'setting')).toThrow(
        'Unity runtime serialized asset must resolve exactly once: setting',
    )
})
