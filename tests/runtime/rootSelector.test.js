import { expect, test } from 'bun:test'
import { ObjectRegistry } from '../../core/registry.js'
import {
    resolveUnityRuntimeRootGameObject,
    resolveUnityRuntimeRootGameObjectGroups,
    resolveUnityRuntimeRootGameObjects,
} from '../../runtime/unityRuntimeRootSelector.js'

ObjectRegistry.registerFallbackName(1, 'GameObject')
ObjectRegistry.registerFallbackName(4, 'Transform')
ObjectRegistry.registerFallbackName(28, 'Texture2D')

function gameObject() {
    return { pathID: 1n, reader: { classID: 1 }, constructor: { name: 'a' } }
}

test('selects an internal GameObject by serialized file and PathID', () => {
    const root = gameObject()
    const manager = {
        assetFiles: [
            {
                name: 'level2',
                getObjectByPathID: (pathId) => (pathId === 11n ? { object: root } : null),
            },
        ],
    }

    expect(
        resolveUnityRuntimeRootGameObject([manager], {
            kind: 'object',
            assetName: 'SampleEffect',
            serializedFileName: 'level2',
            pathId: '11',
        }),
    ).toBe(root)
})

test('selects a named GameObject from one source without a container', () => {
    const root = gameObject()
    root.name = 'SamplePrefab'
    const manager = {
        options: { name: 'sample.prefab' },
        getObjectInfosByClass: (className) =>
            className === 'GameObject' ? [{ object: root }] : [],
    }

    expect(
        resolveUnityRuntimeRootGameObject([manager], {
            kind: 'named-object',
            assetName: 'SamplePrefab',
            sourceName: 'sample.prefab',
            objectName: 'SamplePrefab',
        }),
    ).toBe(root)
})

test('resolves explicitly included resources with the selected root', () => {
    const root = gameObject()
    const texture = { pathID: 21n, reader: { classID: 28 } }
    const manager = {
        assetFiles: [
            {
                name: 'level2',
                getObjectByPathID: (pathId) => (pathId === 11n ? { object: root } : null),
            },
            {
                name: 'resources.assets',
                getObjectByPathID: (pathId) => (pathId === 21n ? { object: texture } : null),
            },
        ],
    }

    const [selection] = resolveUnityRuntimeRootGameObjectGroups([manager], [
        {
            kind: 'object',
            assetName: 'sample.unity3d',
            serializedFileName: 'level2',
            pathId: '11',
            includedResources: [
                {
                    serializedFileName: 'resources.assets',
                    pathId: '21',
                    className: 'Texture2D',
                },
            ],
        },
    ])

    expect(selection.rootGameObjects).toEqual([root])
    expect(selection.includedResources).toEqual([texture])
})

test('selects a Component owner GameObject by serialized file and PathID', () => {
    const root = gameObject()
    const component = {
        pathID: 2n,
        reader: { classID: 114 },
        gameObject: { object: root },
    }
    const manager = {
        assetFiles: [
            {
                name: 'resources.assets',
                getObjectByPathID: (pathId) =>
                    pathId === component.pathID ? { object: component } : null,
            },
        ],
    }

    expect(
        resolveUnityRuntimeRootGameObject([manager], {
            kind: 'component',
            assetName: 'sample.unity3d',
            serializedFileName: 'resources.assets',
            pathId: '2',
        }),
    ).toBe(root)
})

test('rejects an ambiguous internal GameObject selector', () => {
    const root = gameObject()
    const manager = {
        assetFiles: [
            {
                name: 'level2',
                getObjectByPathID: () => ({ object: root }),
            },
            {
                name: 'level2',
                getObjectByPathID: () => ({ object: root }),
            },
        ],
    }

    expect(() =>
        resolveUnityRuntimeRootGameObject([manager], {
            kind: 'object',
            assetName: 'SampleOverlay',
            serializedFileName: 'level2',
            pathId: '12',
        }),
    ).toThrow('Unity root GameObject must resolve exactly once: SampleOverlay (2)')
})

test('selects multiple roots once in caller order', () => {
    const effect = gameObject()
    const overlay = gameObject()
    const manager = {
        assetFiles: [
            {
                name: 'level2',
                getObjectByPathID: (pathId) =>
                    new Map([
                        [11n, { object: effect }],
                        [12n, { object: overlay }],
                    ]).get(pathId) ?? null,
            },
        ],
    }

    expect(
        resolveUnityRuntimeRootGameObjects(
            [manager],
            [
                {
                    kind: 'object',
                    assetName: 'SampleOverlay',
                    serializedFileName: 'level2',
                    pathId: '12',
                },
                {
                    kind: 'object',
                    assetName: 'SampleEffect',
                    serializedFileName: 'level2',
                    pathId: '11',
                },
            ],
        ).map(({ rootGameObject }) => rootGameObject),
    ).toEqual([overlay, effect])
})

test('rejects duplicate roots before projecting the same scene twice', () => {
    const root = gameObject()
    const manager = {
        assetFiles: [
            {
                name: 'level2',
                getObjectByPathID: () => ({ object: root }),
            },
        ],
    }
    const selector = {
        kind: 'object',
        assetName: 'SampleOverlay',
        serializedFileName: 'level2',
        pathId: '12',
    }

    expect(() => resolveUnityRuntimeRootGameObjects([manager], [selector, selector])).toThrow(
        'Unity runtime root selector is duplicated: SampleOverlay',
    )
})

test('selects every top-level GameObject from a scene asset', () => {
    const first = gameObject()
    const second = { ...gameObject(), pathID: 2n }
    const child = { ...gameObject(), pathID: 3n }
    first.name = 'Camera'
    second.name = 'Stage'
    child.name = 'Child'
    first.components = [{ object: transform(null) }]
    second.components = [{ object: transform(null) }]
    child.components = [{ object: transform(second.components[0].object) }]
    const manager = {
        options: { name: 'example_scene' },
        getObjectInfosByClass: (className) => {
            if (className === 'AssetBundle') {
                return [
                    {
                        object: {
                            container: [
                                {
                                    key: 'Assets/Scenes/example_scene.unity',
                                    value: { asset: { fileID: 0, pathID: 0n } },
                                },
                            ],
                        },
                    },
                ]
            }
            if (className === 'GameObject') {
                return [first, second, child].map((object) => ({ object }))
            }
            return []
        },
    }

    const [group] = resolveUnityRuntimeRootGameObjectGroups(
        [manager],
        [{ kind: 'asset', assetName: 'example_scene' }],
    )

    expect(group.rootGameObjects).toEqual([first, second])
})

test('selects every top-level GameObject from a serialized player scene', () => {
    const first = gameObject()
    const second = { ...gameObject(), pathID: 2n }
    const child = { ...gameObject(), pathID: 3n }
    first.name = 'Camera'
    second.name = 'SampleSceneRoot'
    child.name = 'Child'
    first.components = [{ object: transform(null) }]
    second.components = [{ object: transform(null) }]
    child.components = [{ object: transform(second.components[0].object) }]
    const level3 = { name: 'level3' }
    const manager = {
        getObjectInfosByClass: (className) =>
            className === 'GameObject'
                ? [first, second, child].map((object) => ({ assetFile: level3, object }))
                : [],
    }

    const [group] = resolveUnityRuntimeRootGameObjectGroups(
        [manager],
        [
            {
                kind: 'scene',
                assetName: 'level3',
                serializedFileName: 'level3',
            },
        ],
    )

    expect(group.rootGameObjects).toEqual([first, second])
})

test('includes an explicit prefab root with a serialized player scene', () => {
    const sceneRoot = gameObject()
    const prefabRoot = { ...gameObject(), pathID: 2n }
    sceneRoot.name = 'SampleSceneRoot'
    prefabRoot.name = 'SamplePanel'
    sceneRoot.components = [{ object: transform(null) }]
    prefabRoot.components = [{ object: transform(null) }]
    const level3 = { name: 'level3' }
    const resources = {
        name: 'resources.assets',
        getObjectByPathID: (pathId) =>
            pathId === prefabRoot.pathID ? { object: prefabRoot } : null,
    }
    const manager = {
        assetFiles: [resources],
        getObjectInfosByClass: (className) =>
            className === 'GameObject' ? [{ assetFile: level3, object: sceneRoot }] : [],
    }

    const [group] = resolveUnityRuntimeRootGameObjectGroups(
        [manager],
        [
            {
                kind: 'scene',
                assetName: 'sample.unity3d',
                serializedFileName: 'level3',
                includedRoots: [
                    {
                        kind: 'object',
                        serializedFileName: 'resources.assets',
                        pathId: '2',
                    },
                ],
            },
        ],
    )

    expect(group.rootGameObjects).toEqual([sceneRoot, prefabRoot])
})

function transform(father) {
    return {
        pathID: 10n,
        reader: { classID: 4 },
        father: { object: father },
        constructor: { name: 'Transform' },
    }
}
