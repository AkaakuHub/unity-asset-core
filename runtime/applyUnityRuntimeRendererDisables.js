export function applyUnityRuntimeRendererDisables(records, rendererDisables) {
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const targets = new Set()
    for (const disable of rendererDisables) {
        validateRendererDisable(disable)
        const record = recordByName.get(disable.sourceName)
        if (record === undefined) {
            throw new Error(`Unity renderer disable source is absent: ${disable.sourceName}`)
        }
        const gameObjectPathId = parsePathId(disable.gameObjectPathId, 'GameObject')
        const target = `${disable.sourceName}:${gameObjectPathId}:${disable.componentSlotIndex}`
        if (targets.has(target)) {
            throw new Error(`Unity renderer disable target is duplicated: ${target}`)
        }
        targets.add(target)
        disableRenderer(record.manager, gameObjectPathId, disable.componentSlotIndex)
    }
}

function disableRenderer(manager, gameObjectPathId, componentSlotIndex) {
    const gameObjectInfo = manager.getObjectInfoByPathId(gameObjectPathId)
    if (gameObjectInfo?.className !== 'GameObject') {
        throw new Error(`Unity renderer disable GameObject differs: ${gameObjectPathId}`)
    }
    const gameObjectTree = gameObjectInfo.readTypeTreeObject()
    const components = gameObjectTree.m_Component
    if (!Array.isArray(components) || componentSlotIndex >= components.length) {
        throw new Error(`Unity renderer disable component slot differs: ${gameObjectPathId}`)
    }
    const pointer = components[componentSlotIndex]?.component
    if (!pointer || typeof pointer !== 'object' || pointer.m_FileID !== 0) {
        throw new Error(`Unity renderer disable component must be local: ${gameObjectPathId}`)
    }
    const rendererPathId = parseSerializedPathId(pointer.m_PathID, gameObjectPathId)
    const rendererInfo = manager.getObjectInfoByPathId(rendererPathId)
    if (rendererInfo?.className !== 'SkinnedMeshRenderer') {
        throw new Error(`Unity renderer disable component differs: ${rendererPathId}`)
    }
    const rendererTree = rendererInfo.readTypeTreeObject()
    if (![0, 1, false, true].includes(rendererTree.m_Enabled)) {
        throw new Error(`Unity renderer enabled flag is invalid: ${rendererPathId}`)
    }
    rendererTree.m_Enabled = false
    rendererInfo.writeTypeTreeObject(rendererTree)
}

function validateRendererDisable(disable) {
    if (!disable || typeof disable !== 'object') {
        throw new TypeError('Unity renderer disable is invalid')
    }
    if (typeof disable.sourceName !== 'string' || disable.sourceName.length === 0) {
        throw new TypeError('Unity renderer disable source name is required')
    }
    if (!Number.isSafeInteger(disable.componentSlotIndex) || disable.componentSlotIndex < 0) {
        throw new TypeError('Unity renderer disable component slot is invalid')
    }
}

function parsePathId(value, label) {
    if (typeof value !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(value)) {
        throw new TypeError(`Unity renderer disable ${label} PathID is invalid`)
    }
    return BigInt(value)
}

function parseSerializedPathId(value, gameObjectPathId) {
    if (typeof value === 'bigint') return value
    if (typeof value === 'string' && /^-?(?:0|[1-9]\d*)$/u.test(value)) return BigInt(value)
    throw new Error(`Unity renderer disable component PathID is invalid: ${gameObjectPathId}`)
}
