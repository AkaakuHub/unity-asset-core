import { expect, test } from 'bun:test'
import { projectUnityRuntimeAnimatorRootManager } from '../../runtime/decodeUnityRuntimeAnimatorRoot.js'
import { projectUnityRuntimeAnimatorComponent } from '../../runtime/projectUnityRuntimeAnimatorComponent.js'

test('root Animatorの所有componentとAvatar外部参照を共通logicalへ投影する', () => {
    const externals = [
        { path: 'archive:/CAB-avatar/CAB-avatar' },
        { path: 'Library/unity default resources' },
    ]
    const infos = [
        info(1, 'AssetBundle', assetBundleTree()),
        info(2, 'GameObject', gameObjectTree('RootA', 6, 3)),
        info(3, 'Animator', animatorTree(2, { m_FileID: 1, m_PathID: -10 })),
        info(4, 'GameObject', gameObjectTree('RootB', 7, 5)),
        info(5, 'Animator', animatorTree(4, { m_FileID: 0, m_PathID: 8 })),
        info(6, 'Transform', {}),
        info(7, 'Transform', {}),
        info(8, 'Avatar', {}),
    ]
    const manager = {
        assetFiles: [{ name: 'CAB-root', unityVersion: '2022.3.62f2', externals }],
        getMetadata: () => ({ targetPlatform: 'Android' }),
        getObjectInfos: () => infos,
        getObjectInfosByClass: (className) =>
            infos.filter((value) => value.getClassName() === className),
    }

    const decoded = projectUnityRuntimeAnimatorRootManager(manager, [
        { type: 'Animator', pathId: '3' },
        { type: 'Animator', pathId: '5' },
    ])

    expect(decoded.serializedFileExternals).toEqual([
        {
            kind: 'archive',
            fileId: 1,
            externalPath: 'archive:/CAB-avatar/CAB-avatar',
            cabName: 'CAB-avatar',
        },
        {
            kind: 'built-in',
            fileId: 2,
            externalPath: 'Library/unity default resources',
        },
    ])
    expect(decoded.componentSelections.map((selection) => selection.ownerComponents)).toEqual([
        [
            { type: 'Transform', pointer: { fileId: 0, pathId: '6' } },
            { type: 'Animator', pointer: { fileId: 0, pathId: '3' } },
        ],
        [
            { type: 'Transform', pointer: { fileId: 0, pathId: '7' } },
            { type: 'Animator', pointer: { fileId: 0, pathId: '5' } },
        ],
    ])
    expect(decoded.logical.components[0].ownerComponents).toEqual([
        { type: 'Transform', pointer: { fileId: 0, pathId: '6' } },
        { type: 'Animator', identity: 'selectedAnimator' },
    ])
    expect(decoded.logical.components[0].avatarExternal).toEqual(
        decoded.serializedFileExternals[0],
    )
    expect(decoded.logical.components[1].avatarExternal).toBeNull()
})

test('root AnimatorのControllerがnullでなければ拒否する', () => {
    expect(() =>
        projectUnityRuntimeAnimatorComponent({
            ...animatorTree(2, { m_FileID: 0, m_PathID: 8 }),
            m_Controller: { m_FileID: 0, m_PathID: 9 },
        }),
    ).toThrow('controller must be null')
})

function info(pathId, className, tree) {
    return {
        pathID: BigInt(pathId),
        getClassName: () => className,
        readTypeTreeObject: () => tree,
    }
}

function pptr(pathId) {
    return { m_FileID: 0, m_PathID: pathId }
}

function gameObjectTree(name, transformPathId, animatorPathId) {
    return {
        m_Component: [
            { component: pptr(transformPathId) },
            { component: pptr(animatorPathId) },
        ],
        m_Layer: 0,
        m_Name: name,
        m_Tag: 0,
        m_IsActive: true,
    }
}

function animatorTree(ownerPathId, avatar) {
    return {
        m_GameObject: pptr(ownerPathId),
        m_Enabled: true,
        m_Avatar: avatar,
        m_Controller: pptr(0),
        m_CullingMode: 0,
        m_UpdateMode: 0,
        m_ApplyRootMotion: false,
        m_LinearVelocityBlending: false,
        m_StabilizeFeet: false,
        m_HasTransformHierarchy: true,
        m_AllowConstantClipSamplingOptimization: true,
        m_KeepAnimatorStateOnDisable: false,
        m_WriteDefaultValuesOnDisable: false,
    }
}

function assetBundleTree() {
    return {
        m_Name: 'root',
        m_PreloadTable: [],
        m_Container: [],
        m_MainAsset: { preloadIndex: 0, preloadSize: 0, asset: pptr(0) },
        m_RuntimeCompatibility: 1,
        m_AssetBundleName: 'root',
        m_Dependencies: ['avatar.asset'],
        m_IsStreamedSceneAssetBundle: false,
        m_ExplicitDataLayout: 0,
        m_PathFlags: 0,
        m_SceneHashes: [],
    }
}
