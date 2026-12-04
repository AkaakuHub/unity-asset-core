import { describe, expect, test } from 'bun:test'
import { AssetManager } from '../../assetManager.js'
import { applyUnityRuntimeVideoClipReplacements } from '../../runtime/applyUnityRuntimeVideoClipReplacements.js'
import { LazyNodeFile } from '../../unityfs/bundleFile/index.js'

describe('Unity runtime VideoClip replacements', () => {
    test('専用resource全体とserialized sizeを同じ操作で置換する', () => {
        const resource = new Uint8Array([1, 2, 3, 4])
        const nodeFile = new LazyNodeFile(
            { offset: 0n, size: BigInt(resource.byteLength) },
            (offset, size) => resource.subarray(offset, offset + size),
        )
        let written = null
        const videoClip = {
            name: 'movie',
            externalResources: { source: 'CAB-test.resource', offset: 0, size: 4 },
            createExternalResourceSizeReplacement: (size) => new Uint8Array([size]),
        }
        const info = {
            pathID: 42n,
            className: 'VideoClip',
            get object() {
                return videoClip
            },
            writeRawObject: (bytes) => {
                written = bytes
            },
        }
        const manager = new AssetManager()
        manager.registerAssetFile({
            objects: [info],
            getObjectByPathID: (pathId) => pathId === 42n ? info : null,
        })
        manager.registerResourceFile('CAB-test.resource', nodeFile)
        const replacement = new Uint8Array([9, 8, 7, 6, 5])

        applyUnityRuntimeVideoClipReplacements(
            [{ source: { name: 'android' }, manager }],
            [{
                sourceName: 'android',
                videoClipPathId: '42',
                expectedName: 'movie',
                bytes: replacement,
            }],
        )

        expect(nodeFile.data).toEqual(replacement)
        expect(written).toEqual(new Uint8Array([replacement.byteLength]))
    })

    test('一部rangeだけを占有するresourceを拒否する', () => {
        const resource = new Uint8Array([1, 2, 3, 4])
        const manager = new AssetManager()
        const info = {
            pathID: 42n,
            className: 'VideoClip',
            object: {
                name: 'movie',
                externalResources: { source: 'CAB-test.resource', offset: 1, size: 3 },
            },
        }
        manager.registerAssetFile({
            objects: [info],
            getObjectByPathID: () => info,
        })
        manager.registerResourceFile('CAB-test.resource', resource)

        expect(() =>
            applyUnityRuntimeVideoClipReplacements(
                [{ source: { name: 'android' }, manager }],
                [{
                    sourceName: 'android',
                    videoClipPathId: '42',
                    expectedName: 'movie',
                    bytes: new Uint8Array([9, 8]),
                }],
            ),
        ).toThrow('Unity exclusive resource range differs')
    })
})
