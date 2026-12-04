function replaceIdentity(value, exactReplacements, cabReplacements) {
    if (typeof value === 'string') {
        const exact = exactReplacements.get(value)
        if (exact !== undefined) return { value: exact, changed: exact !== value }
        let replaced = value
        for (const [source, target] of cabReplacements) {
            replaced = replaced.replaceAll(source, target)
        }
        return { value: replaced, changed: replaced !== value }
    }
    if (value instanceof Uint8Array || value === null || typeof value !== 'object') {
        return { value, changed: false }
    }
    let changed = false
    if (Array.isArray(value)) {
        for (let index = 0; index < value.length; index += 1) {
            const replacement = replaceIdentity(value[index], exactReplacements, cabReplacements)
            if (!replacement.changed) continue
            value[index] = replacement.value
            changed = true
        }
        return { value, changed }
    }
    for (const key of Object.keys(value)) {
        const replacement = replaceIdentity(value[key], exactReplacements, cabReplacements)
        if (!replacement.changed) continue
        value[key] = replacement.value
        changed = true
    }
    return { value, changed }
}

export function applyUnityRuntimeIdentityChanges(records, identityChanges) {
    if (identityChanges.length === 0) return
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const changeBySourceName = new Map()
    const exactReplacements = new Map()
    const cabReplacements = new Map()
    const outputNames = new Set()
    const sourceCabByOutputCab = new Map()
    for (const change of identityChanges) {
        validateIdentityChange(change)
        if (changeBySourceName.has(change.sourceName)) {
            throw new Error(`Unity runtime identity source is duplicated: ${change.sourceName}`)
        }
        const record = recordByName.get(change.sourceName)
        if (record === undefined) {
            throw new Error(`Unity runtime identity source is absent: ${change.sourceName}`)
        }
        if (outputNames.has(change.outputName)) {
            throw new Error(`Unity runtime identity output name is duplicated: ${change.outputName}`)
        }
        const sourceCab = record.manager.primaryAssetFile?.name
        if (typeof sourceCab !== 'string' || sourceCab.length === 0) {
            throw new Error(`Unity runtime source CAB is unavailable: ${change.sourceName}`)
        }
        const existingSourceCab = sourceCabByOutputCab.get(change.outputCab)
        if (existingSourceCab !== undefined && existingSourceCab !== sourceCab) {
            throw new Error(`Unity runtime identity output CAB collides: ${change.outputCab}`)
        }
        const existingOutputCab = cabReplacements.get(sourceCab)
        if (existingOutputCab !== undefined && existingOutputCab !== change.outputCab) {
            throw new Error(`Unity runtime source CAB has multiple outputs: ${sourceCab}`)
        }
        changeBySourceName.set(change.sourceName, change)
        exactReplacements.set(change.sourceName, change.outputName)
        cabReplacements.set(sourceCab, change.outputCab)
        outputNames.add(change.outputName)
        sourceCabByOutputCab.set(change.outputCab, sourceCab)
    }
    if (changeBySourceName.size !== records.length) {
        const missing = records.find((record) => !changeBySourceName.has(record.source.name))
        throw new Error(`Unity runtime identity change is absent: ${missing?.source.name ?? 'unknown'}`)
    }
    for (const record of records) {
        const change = changeBySourceName.get(record.source.name)
        if (change === undefined) {
            throw new Error(`Unity runtime identity change is absent: ${record.source.name}`)
        }
        applyManagerIdentityChanges(record.manager, exactReplacements, cabReplacements, change.outputCab)
        record.outputName = change.outputName
    }
}

export function applyManagerIdentityChanges(manager, exactReplacements, cabReplacements, outputCab) {
    for (const assetFile of manager.assetFiles) {
        assetFile.name = replaceString(assetFile.name, exactReplacements, cabReplacements)
        for (const external of assetFile.externals) {
            external.path = replaceString(external.path, exactReplacements, cabReplacements)
        }
        for (const info of assetFile.objects) {
            const tree = info.readTypeTreeObject()
            const replacement = replaceIdentity(tree, exactReplacements, cabReplacements)
            if (replacement.changed) info.writeTypeTreeObject(replacement.value)
        }
    }
    if (manager.primaryAssetFile !== null) manager.primaryAssetFile.name = outputCab
    if (manager.bundleFile === null) return
    for (const file of manager.bundleFile.files) {
        file.node.path = replaceString(file.node.path, exactReplacements, cabReplacements)
    }
}

function replaceString(value, exactReplacements, cabReplacements) {
    if (typeof value !== 'string') return value
    return replaceIdentity(value, exactReplacements, cabReplacements).value
}

function validateIdentityChange(change) {
    if (!change || typeof change !== 'object') {
        throw new TypeError('Unity runtime identity change is invalid')
    }
    for (const field of ['sourceName', 'outputName', 'outputCab']) {
        if (typeof change[field] !== 'string' || change[field].length === 0) {
            throw new TypeError(`Unity runtime identity ${field} is required`)
        }
    }
}
