import { describe, expect, spyOn, test } from 'bun:test'
import { registerClass } from '../../index.js'
import { ObjectRegistry } from '../../core/registry.js'
import { AssetParseError, ObjectInfo } from '../../unityfs/assetFile/model.js'

const testClassID = 2147483646

class FailingAsset {
    constructor() {
        throw new Error('invalid asset payload')
    }
}

describe('ObjectInfo', () => {
    test('preserves parser failures as typed errors', () => {
        registerClass(testClassID, 'FailingAsset', FailingAsset)
        const reader = {
            endian: 'little',
            read: () => new Uint8Array(),
            seek: () => undefined,
        }
        const objectInfo = new ObjectInfo(reader, 22, '2021.3.31f1', 13)
        objectInfo.classID = testClassID
        objectInfo.typeID = 0
        objectInfo.pathID = 42n
        objectInfo.offset = 0
        objectInfo.size = 0

        expect(() => objectInfo.object).toThrow(AssetParseError)
        expect(() => objectInfo.object).toThrow('Failed to parse FailingAsset at path ID 42')
    })

    test('does not report a registered fallback class as unknown', () => {
        const fallbackClassID = 2147483645
        ObjectRegistry.registerFallbackName(fallbackClassID, 'KnownFallbackClass')
        const warning = spyOn(console, 'warn').mockImplementation(() => undefined)
        const objectInfo = createEmptyObjectInfo(fallbackClassID)

        expect(objectInfo.object.classID).toBe(fallbackClassID)
        expect(warning).not.toHaveBeenCalled()
        warning.mockRestore()
    })

    test('reports an unregistered class ID as unknown', () => {
        const unknownClassID = 2147483644
        const warning = spyOn(console, 'warn').mockImplementation(() => undefined)
        const objectInfo = createEmptyObjectInfo(unknownClassID)

        expect(objectInfo.object.classID).toBe(unknownClassID)
        expect(warning).toHaveBeenCalledWith('unknown class ID:', unknownClassID)
        warning.mockRestore()
    })
})

function createEmptyObjectInfo(classID) {
    const reader = {
        endian: 'little',
        read: () => new Uint8Array(),
        seek: () => undefined,
    }
    const objectInfo = new ObjectInfo(reader, 22, '2021.3.31f1', 13)
    objectInfo.classID = classID
    objectInfo.typeID = 0
    objectInfo.pathID = 42n
    objectInfo.offset = 0
    objectInfo.size = 0
    return objectInfo
}
