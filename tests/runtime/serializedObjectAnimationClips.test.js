import { expect, test } from 'bun:test'
import { ObjectRegistry } from '../../core/registry.js'
import {
    collectUnityRuntimeSerializedObjectAnimationClips,
    collectUnityRuntimeSourceAnimationClips,
} from '../../runtime/decodeUnityRuntimeScene.js'

ObjectRegistry.registerFallbackName(74, 'AnimationClip')

test('MonoBehaviourのTypeTreeが参照するAnimationClipをscene resourceとして収集する', () => {
    const clipAssetFile = { name: 'CAB-animation' }
    const clip = {
        pathID: 12n,
        name: 'Recorded',
        reader: { classID: 74, assetFile: clipAssetFile },
    }
    const fields = { clip: { m_FileID: 1, m_PathID: 12n } }
    const typeTree = {
        type: 'AnimationPlayableAsset',
        name: 'Base',
        children: [{ type: 'PPtr<$AnimationClip>', name: 'clip' }],
    }
    const info = {
        typeID: 0,
        readTypeTreeObject: () => fields,
    }
    const manager = {
        resolvePPtr: (_assetFile, fileId, pathId) =>
            fileId === 1 && pathId === 12n ? clip : null,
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

    expect([
        ...collectUnityRuntimeSerializedObjectAnimationClips([object]).keys(),
    ]).toEqual(['CAB-animation:12'])
})

test('階層を持たないモーションsourceのAnimationClipを収集する', () => {
    const clip = {
        pathID: 12n,
        reader: { assetFile: { name: 'CAB-motion' } },
    }
    const manager = {
        options: { name: 'mot_00_40004' },
        getObjectInfosByClass: (className) =>
            className === 'AnimationClip' ? [{ object: clip }] : [],
    }

    expect([
        ...collectUnityRuntimeSourceAnimationClips(
            [manager],
            ['mot_00_40004'],
        ).keys(),
    ]).toEqual(['CAB-motion:12'])
    expect(() =>
        collectUnityRuntimeSourceAnimationClips([manager], ['mot_00_00010']),
    ).toThrow('source must resolve exactly once')
})
