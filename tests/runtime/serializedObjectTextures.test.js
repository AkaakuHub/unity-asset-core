import { expect, test } from 'bun:test'
import { ObjectRegistry } from '../../core/registry.js'
import { collectUnityRuntimeSerializedObjectTextures } from '../../runtime/decodeUnityRuntimeScene.js'

ObjectRegistry.registerFallbackName(28, 'Texture2D')

test('MonoBehaviourのTypeTreeが参照するTexture2Dをscene resourceとして収集する', () => {
    const textureAssetFile = { name: 'CAB-texture' }
    const texture = {
        pathID: 12n,
        name: 'TimelineTexture',
        reader: { classID: 28, assetFile: textureAssetFile },
    }
    const fields = { texture: { m_FileID: 1, m_PathID: 12n } }
    const typeTree = {
        type: 'RendererClip',
        name: 'Base',
        children: [{ type: 'PPtr<$Texture>', name: 'texture' }],
    }
    const info = {
        typeID: 0,
        readTypeTreeObject: () => fields,
    }
    const manager = {
        resolvePPtr: (_assetFile, fileId, pathId) =>
            fileId === 1 && pathId === 12n ? texture : null,
    }
    const assetFile = {
        name: 'CAB-timeline',
        context: manager,
        types: [{ tree: typeTree }],
        getObjectByPathID: () => info,
    }
    info.assetFile = assetFile
    const object = {
        pathID: 1n,
        reader: { classID: 114, assetFile },
    }

    expect([...collectUnityRuntimeSerializedObjectTextures([object]).keys()]).toEqual([
        'CAB-texture:12',
    ])
})
