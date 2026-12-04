import { describe, expect, test } from 'bun:test'
import { AssetDocument, AssetManager } from '../../index.js'
import { PPtr } from '../../unityfs/classes/pptr.js'

function createAssetFile(name, externals, objects) {
    return {
        name,
        externals,
        objects,
        getObjectByPathID(pathID) {
            return this.objects.find((object) => object.pathID === pathID) ?? null
        },
    }
}

function createPPtrReader(assetFile, fileID, pathID) {
    return {
        assetFile,
        fileVersion: 22,
        readInt32: () => fileID,
        readInt64: () => pathID,
    }
}

describe('AssetDocument', () => {
    test('resolves an external PPtr only inside the explicit document', () => {
        const targetObject = { name: 'target' }
        const sourceFile = createAssetFile(
            'CAB-source',
            [{ path: 'archive:/CAB-target/CAB-target' }],
            [],
        )
        const targetFile = createAssetFile('CAB-target', [], [{ pathID: 7n, object: targetObject }])
        const sourceManager = new AssetManager()
        const targetManager = new AssetManager()
        sourceManager.registerAssetFile(sourceFile)
        targetManager.registerAssetFile(targetFile)
        const document = new AssetDocument()
        document.addManager(sourceManager)
        document.addManager(targetManager)

        const pointer = new PPtr(createPPtrReader(sourceFile, 1, 7n))

        expect(pointer.object).toBe(targetObject)
        document.dispose()
    })

    test('does not search a different document', () => {
        const sourceFile = createAssetFile('CAB-source', [{ path: 'CAB-target' }], [])
        const targetFile = createAssetFile('CAB-target', [], [{ pathID: 7n, object: {} }])
        const sourceManager = new AssetManager()
        const targetManager = new AssetManager()
        sourceManager.registerAssetFile(sourceFile)
        targetManager.registerAssetFile(targetFile)
        const sourceDocument = new AssetDocument()
        const otherDocument = new AssetDocument()
        sourceDocument.addManager(sourceManager)
        otherDocument.addManager(targetManager)

        const pointer = new PPtr(createPPtrReader(sourceFile, 1, 7n))

        expect(() => pointer.object).toThrow('External asset is not loaded: CAB-target')
        sourceDocument.dispose()
        otherDocument.dispose()
    })
})
