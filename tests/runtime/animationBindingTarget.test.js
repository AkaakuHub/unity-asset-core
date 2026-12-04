import { expect, test } from 'bun:test'
import '../../index.js'
import { projectUnityRuntimeAnimationBindingTargetManager } from '../../runtime/decodeUnityRuntimeAnimationBindingTarget.js'

test('Avatar TOSと共通Transform階層からbinding対象rendererを投影する', () => {
    const assetFile = { name: 'CAB-face', unityVersion: '2022.3.62f2' }
    const rootGameObject = object(assetFile, 1, 1, { name: 'Root', components: [] })
    const rootTransform = object(assetFile, 4, 2, {
        gameObject: pointer(rootGameObject),
        father: pointer(null),
        children: [],
    })
    rootGameObject.components.push(pointer(rootTransform))
    const faceGameObject = object(assetFile, 1, 3, { name: 'Face', components: [] })
    const faceTransform = object(assetFile, 4, 4, {
        gameObject: pointer(faceGameObject),
        father: pointer(rootTransform),
        children: [],
    })
    rootTransform.children.push(pointer(faceTransform))
    const mesh = object(assetFile, 43, 5, {
        name: 'FaceMesh',
        shapes: { channels: [{ name: 'Eye_Close' }, { name: 'Mouth_A' }] },
    })
    const renderer = object(assetFile, 137, 6, {
        gameObject: pointer(faceGameObject),
        mesh: pointer(mesh),
    })
    faceGameObject.components.push(pointer(faceTransform), pointer(renderer))
    const avatar = object(assetFile, 90, 7, {
        name: 'FaceAvatar',
        tos: [{ key: 123, value: 'Face' }],
    })
    const infos = [
        info('GameObject', rootGameObject),
        info('Transform', rootTransform),
        info('GameObject', faceGameObject),
        info('Transform', faceTransform),
        info('Mesh', mesh),
        info('SkinnedMeshRenderer', renderer),
        info('Avatar', avatar),
    ]
    const decoded = projectUnityRuntimeAnimationBindingTargetManager({
        assetFiles: [assetFile],
        getObjectInfos: () => infos,
        getMetadata: () => ({ targetPlatform: 'Android' }),
    })

    expect(decoded.avatar).toEqual({
        pathId: '7',
        name: 'FaceAvatar',
        tos: [{ hash: 123, path: 'Face' }],
    })
    expect(decoded.transforms).toEqual([
        { pathId: '2', path: '' },
        { pathId: '4', path: 'Face' },
    ])
    expect(decoded.renderers).toEqual([
        {
            pathId: '6',
            gameObjectPathId: '3',
            transformPathId: '4',
            relativePath: 'Face',
            mesh: {
                pathId: '5',
                name: 'FaceMesh',
                blendShapeChannels: ['Eye_Close', 'Mouth_A'],
            },
        },
    ])
})

function object(assetFile, classID, pathID, fields) {
    return { reader: { classID, assetFile }, pathID: BigInt(pathID), ...fields }
}

function pointer(target) {
    return {
        fileID: 0,
        pathID: target === null ? 0n : target.pathID,
        object: target,
    }
}

function info(className, value) {
    return {
        pathID: value.pathID,
        object: value,
        getClassName: () => className,
    }
}
