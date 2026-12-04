import { expect, test } from 'bun:test'
import { resolveExternalData } from '../../unityfs/utils.js'

test('bundle内resourceをAssetManagerから直接解決する', () => {
    const resource = new Uint8Array([10, 20, 30, 40])
    const object = {
        pathID: 7n,
        reader: {
            assetFile: {
                context: {
                    resolveResource: (path, offset, size) =>
                        path === 'mesh.resS' ? resource.subarray(offset, offset + size) : null,
                },
            },
        },
    }

    expect(
        resolveExternalData(object, { path: 'mesh.resS', offset: 1, size: 2 }),
    ).toEqual(new Uint8Array([20, 30]))
})
