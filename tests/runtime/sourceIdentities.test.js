import { expect, test } from 'bun:test'
import { projectUnityRuntimeSourceIdentities } from '../../runtime/projectUnityRuntimeSourceIdentities.js'

test('projects each input source to its parsed CAB identity in source order', () => {
    expect(
        projectUnityRuntimeSourceIdentities(
            [{ name: 'root' }, { name: 'dependency' }],
            [
                { primaryAssetFile: { name: 'CAB-11111111111111111111111111111111' } },
                { primaryAssetFile: { name: 'CAB-22222222222222222222222222222222' } },
            ],
        ),
    ).toEqual([
        { name: 'root', cab: 'CAB-11111111111111111111111111111111' },
        { name: 'dependency', cab: 'CAB-22222222222222222222222222222222' },
    ])
})

test('rejects a source without a parsed CAB identity', () => {
    expect(() =>
        projectUnityRuntimeSourceIdentities([{ name: 'root' }], [{ primaryAssetFile: null }]),
    ).toThrow('Unity runtime source CAB is unavailable: root')
})
