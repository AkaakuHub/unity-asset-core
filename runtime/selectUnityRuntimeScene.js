const baseObjectCollectionKeys = [
    'nodes',
    'cameras',
    'lights',
    'serializedComponents',
    'serializedObjects',
    'animationClips',
    'animationPlayers',
    'mediaAssets',
    'meshes',
    'renderers',
    'particleSystems',
    'uiImages',
    'canvasScalers',
    'uiVerticalLayoutGroups',
    'uiTexts',
    'fonts',
    'tmpTexts',
    'tmpSpriteAtlases',
    'tmpFontAssets',
    'sprites',
    'materials',
    'textures',
]

export function selectUnityRuntimeScene(scene, selection, linkedObjectIds = [], extraObjectCollections = []) {
    if (!scene || scene.kind !== 'unity-runtime-scene') {
        throw new TypeError('Unity runtime scene selection requires a runtime scene')
    }
    const objectIds = validateStrings(selection?.objectIds, 'object IDs')
    const nodePaths = validateStrings(selection?.nodePaths, 'node paths')
    const nodePathPrefixes = validateStrings(selection?.nodePathPrefixes, 'node path prefixes')
    if (objectIds.length === 0 && nodePaths.length === 0 && nodePathPrefixes.length === 0) {
        throw new TypeError('Unity runtime scene selection requires an object ID or node path')
    }

    const objectCollectionKeys = [...baseObjectCollectionKeys, ...extraObjectCollections]
    const objectsById = new Map()
    for (const key of objectCollectionKeys) {
        for (const object of scene[key]) {
            if (typeof object.id !== 'string' || object.id.length === 0) {
                throw new Error(`Unity runtime scene ${key} object ID is invalid`)
            }
            const projections = objectsById.get(object.id) ?? []
            projections.push(object)
            objectsById.set(object.id, projections)
        }
    }

    const selectedIds = new Set()
    const componentNodeIds = new Set()
    for (const objectId of objectIds) {
        if (!objectsById.has(objectId)) {
            throw new Error(`Unity runtime scene selected object is absent: ${objectId}`)
        }
        selectedIds.add(objectId)
    }
    for (const path of nodePaths) {
        const matches = scene.nodes.filter((node) => node.path === path)
        if (matches.length === 0) {
            throw new Error(`Unity runtime scene selected node path is absent: ${path}`)
        }
        for (const node of matches) {
            selectedIds.add(node.id)
            componentNodeIds.add(node.id)
        }
    }
    for (const prefix of nodePathPrefixes) {
        const matches = scene.nodes.filter(({ path }) => path === prefix || path.startsWith(`${prefix}/`))
        if (matches.length === 0) {
            throw new Error(`Unity runtime scene selected node path is absent: ${prefix}`)
        }
        for (const node of matches) {
            selectedIds.add(node.id)
            componentNodeIds.add(node.id)
        }
    }

    let previousSize = -1
    while (previousSize !== selectedIds.size) {
        previousSize = selectedIds.size
        for (const objectId of [...selectedIds]) {
            for (const projection of objectsById.get(objectId)) {
                collectObjectReferences(projection, objectsById, selectedIds)
            }
        }
        for (const projections of objectsById.values()) {
            for (const object of projections) {
                if (typeof object.nodeId === 'string' && componentNodeIds.has(object.nodeId)) {
                    selectedIds.add(object.id)
                }
            }
        }
        for (const ids of linkedObjectIds) {
            if (ids.some((id) => selectedIds.has(id))) {
                addExistingIds(ids, objectsById, selectedIds)
            }
        }
        for (const rig of scene.humanoidRigs) {
            const rigIds = [
                rig.animatorNodeId,
                rig.avatarId,
                rig.rootNodeId,
                ...rig.bones.map(({ nodeId }) => nodeId),
            ]
            if (rigIds.some((id) => selectedIds.has(id))) {
                addExistingIds(rigIds, objectsById, selectedIds)
            }
        }
    }

    return {
        ...scene,
        ...Object.fromEntries(
            objectCollectionKeys.map((key) => [
                key,
                scene[key].filter(({ id }) => selectedIds.has(id)),
            ]),
        ),
        humanoidRigs: scene.humanoidRigs.filter((rig) =>
            selectedIds.has(rig.animatorNodeId) ||
            selectedIds.has(rig.avatarId) ||
            selectedIds.has(rig.rootNodeId) ||
            rig.bones.some(({ nodeId }) => selectedIds.has(nodeId)),
        ),
    }
}

function addExistingIds(ids, objectsById, selectedIds) {
    for (const id of ids) {
        if (objectsById.has(id)) selectedIds.add(id)
    }
}

function validateStrings(value, label) {
    if (value === undefined) return []
    if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string' || entry.length === 0)) {
        throw new TypeError(`Unity runtime scene selection ${label} are invalid`)
    }
    if (new Set(value).size !== value.length) {
        throw new TypeError(`Unity runtime scene selection ${label} are duplicated`)
    }
    return value
}

function collectObjectReferences(value, objectsById, selectedIds) {
    if (typeof value === 'string') {
        if (objectsById.has(value)) selectedIds.add(value)
        return
    }
    if (ArrayBuffer.isView(value) || value === null || typeof value !== 'object') return
    if (Array.isArray(value)) {
        for (const entry of value) collectObjectReferences(entry, objectsById, selectedIds)
        return
    }
    for (const entry of Object.values(value)) {
        collectObjectReferences(entry, objectsById, selectedIds)
    }
}
