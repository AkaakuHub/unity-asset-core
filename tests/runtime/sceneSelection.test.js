import { expect, test } from 'bun:test'
import { selectUnityRuntimeScene } from '../../runtime/selectUnityRuntimeScene.js'

test('selects a node subtree with attached components and referenced resources', () => {
    const scene = runtimeScene()
    const selected = selectUnityRuntimeScene(scene, {
        nodePathPrefixes: ['Root/Panel'],
    }, [], ['extraComponents'])

    expect(selected.nodes.map(({ id }) => id)).toEqual(['level:1', 'level:2'])
    expect(selected.uiImages.map(({ id }) => id)).toEqual(['level:20'])
    expect(selected.extraComponents.map(({ id }) => id)).toEqual(['level:25'])
    expect(selected.uiTexts.map(({ id }) => id)).toEqual(['level:27'])
    expect(selected.fonts.map(({ id }) => id)).toEqual(['shared:36'])
    expect(selected.tmpTexts.map(({ id }) => id)).toEqual(['level:21'])
    expect(selected.tmpSpriteAtlases.map(({ id }) => id)).toEqual(['shared:33'])
    expect(selected.serializedComponents.map(({ id }) => id)).toEqual(['level:22'])
    expect(selected.particleSystems.map(({ id }) => id)).toEqual(['level:22'])
    expect(selected.sprites.map(({ id }) => id)).toEqual(['shared:30'])
    expect(selected.materials.map(({ id }) => id)).toEqual(['shared:31', 'shared:34'])
    expect(selected.textures.map(({ id }) => id)).toEqual(['shared:32', 'shared:35'])
    expect(selected.humanoidRigs).toHaveLength(1)
})

test('selects an object and its forward reference closure', () => {
    const scene = runtimeScene()
    const selected = selectUnityRuntimeScene({
        ...scene,
        humanoidRigs: [],
    }, {
        objectIds: ['level:40'],
    })

    expect(selected.animationPlayers.map(({ id }) => id)).toEqual(['level:40'])
    expect(selected.animationClips.map(({ id }) => id)).toEqual(['shared:41'])
    expect(selected.nodes.map(({ id }) => id)).toEqual(['level:1', 'level:2'])
    expect(selected.uiImages).toEqual([])
    expect(selected.serializedComponents).toEqual([])
})

test('selects an exact node without including its descendants', () => {
    const scene = runtimeScene()
    const selected = selectUnityRuntimeScene({
        ...scene,
        humanoidRigs: [],
    }, {
        nodePaths: ['Root'],
    })

    expect(selected.nodes.map(({ id }) => id)).toEqual(['level:1'])
    expect(selected.uiImages).toEqual([])
})

test('includes linked objects and their references when one object is selected', () => {
    const selected = selectUnityRuntimeScene(
        runtimeScene(),
        { objectIds: ['level:20'] },
        [['level:20', 'level:28']],
    )
    expect(selected.uiTexts.map(({ id }) => id)).toEqual(['level:28'])
    expect(selected.fonts.map(({ id }) => id)).toEqual(['shared:37'])
})

test('rejects an unknown selection instead of returning an empty scene', () => {
    expect(() =>
        selectUnityRuntimeScene(runtimeScene(), {
            objectIds: ['missing:1'],
        }),
    ).toThrow('Unity runtime scene selected object is absent: missing:1')
})

function runtimeScene() {
    const empty = []
    return {
        kind: 'unity-runtime-scene',
        rootAssetName: 'Root',
        sources: [],
        rootNodeId: 'level:1',
        nodes: [
            { id: 'level:1', parentId: null, path: 'Root' },
            { id: 'level:2', parentId: 'level:1', path: 'Root/Panel' },
            { id: 'level:3', parentId: 'level:1', path: 'Root/Unused' },
        ],
        cameras: empty,
        lights: empty,
        renderSettings: null,
        serializedComponents: [
            { id: 'level:22', nodeId: 'level:2', fields: new Uint8Array([1]) },
            { id: 'level:23', nodeId: 'level:3', fields: new Uint8Array([2]) },
        ],
        externalReferences: empty,
        serializedObjects: empty,
        animationClips: [{ id: 'shared:41' }],
        animationPlayers: [
            { id: 'level:40', nodeId: 'level:2', tracks: [{ clipId: 'shared:41' }] },
        ],
        mediaAssets: empty,
        meshes: empty,
        renderers: empty,
        particleSystems: [{ id: 'level:22', nodeId: 'level:2', shapeMeshId: null }],
        uiImages: [
            { id: 'level:20', nodeId: 'level:2', spriteId: 'shared:30' },
            { id: 'level:24', nodeId: 'level:3', spriteId: null },
        ],
        extraComponents: [
            { id: 'level:25', nodeId: 'level:2', targetGraphicId: 'level:20' },
            { id: 'level:26', nodeId: 'level:3', targetGraphicId: 'level:24' },
        ],
        uiVerticalLayoutGroups: empty,
        canvasScalers: empty,
        uiTexts: [
            { id: 'level:27', nodeId: 'level:2', fontAssetId: 'shared:36' },
            { id: 'level:28', nodeId: 'level:3', fontAssetId: 'shared:37' },
        ],
        fonts: [{ id: 'shared:36' }, { id: 'shared:37' }],
        tmpTexts: [
            {
                id: 'level:21',
                nodeId: 'level:2',
                materialId: 'shared:31',
                spriteAssetId: 'shared:33',
            },
        ],
        tmpSpriteAtlases: [
            {
                id: 'shared:33',
                materialId: 'shared:34',
                textureId: 'shared:35',
            },
        ],
        tmpFontAssets: empty,
        sprites: [{ id: 'shared:30', textureId: 'shared:32' }],
        materials: [
            { id: 'shared:31', textureProperties: [] },
            {
                id: 'shared:34',
                textureProperties: [{ textureId: 'shared:35' }],
            },
        ],
        textures: [
            { id: 'shared:32', rgba: new Uint8Array([3]) },
            { id: 'shared:35', rgba: new Uint8Array([4]) },
        ],
        humanoidRigs: [
            {
                animatorNodeId: 'level:2',
                avatarId: 'shared:50',
                rootNodeId: 'level:1',
                bones: [{ nodeId: 'level:2' }],
            },
            {
                animatorNodeId: 'level:3',
                avatarId: 'shared:51',
                rootNodeId: 'level:3',
                bones: [],
            },
        ],
    }
}
