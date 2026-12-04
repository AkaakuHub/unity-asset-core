import { updateSerializedMuscleClipSize } from './animationClip/serializedMuscleClipSize.js'

export function applyUnityRuntimeSerializedObjectReplacements(records, replacements) {
    if (replacements.length === 0) return
    const recordsByName = new Map(records.map((record) => [record.source.name, record]))
    const targets = new Set()
    for (const replacement of replacements) {
        validateReplacement(replacement)
        const target = `${replacement.sourceName}:${replacement.pathId}`
        if (targets.has(target)) {
            throw new Error(`Unity serialized object replacement target is duplicated: ${target}`)
        }
        targets.add(target)
        const record = recordsByName.get(replacement.sourceName)
        if (record === undefined) {
            throw new Error(`Unity serialized object replacement source is absent: ${replacement.sourceName}`)
        }
        const pathId = BigInt(replacement.pathId)
        const matches = record.manager.assetFiles.flatMap((assetFile) =>
            assetFile.objects.filter((info) => info.pathID === pathId),
        )
        if (matches.length !== 1) {
            throw new Error(`Unity serialized object replacement target must resolve exactly once: ${target}`)
        }
        const info = matches[0]
        if (info.className !== replacement.expectedClassName) {
            throw new Error(`Unity serialized object replacement class differs: ${target}`)
        }
        info.readTypeTreeObject()
        const fields = cloneSerializedValue(replacement.fields)
        if (replacement.expectedClassName === 'AnimationClip') {
            updateSerializedMuscleClipSize(info, fields)
        }
        info.writeTypeTreeObject(fields)
    }
}

function validateReplacement(replacement) {
    if (!replacement || typeof replacement !== 'object') {
        throw new TypeError('Unity serialized object replacement is invalid')
    }
    for (const field of ['sourceName', 'pathId', 'expectedClassName']) {
        if (typeof replacement[field] !== 'string' || replacement[field].length === 0) {
            throw new TypeError(`Unity serialized object replacement ${field} is required`)
        }
    }
    if (!/^-?(?:0|[1-9]\d*)$/.test(replacement.pathId)) {
        throw new TypeError('Unity serialized object replacement pathId is invalid')
    }
    if (!isSerializedValue(replacement.fields)) {
        throw new TypeError('Unity serialized object replacement fields are invalid')
    }
}

function isSerializedValue(value) {
    if (
        value === null
        || typeof value === 'boolean'
        || typeof value === 'string'
        || (typeof value === 'number' && Number.isFinite(value))
        || value instanceof Uint8Array
    ) return true
    if (Array.isArray(value)) return value.every(isSerializedValue)
    if (typeof value !== 'object') return false
    return Object.values(value).every(isSerializedValue)
}

function cloneSerializedValue(value) {
    if (value instanceof Uint8Array) return value.slice()
    if (Array.isArray(value)) return value.map(cloneSerializedValue)
    if (value === null || typeof value !== 'object') return value
    return Object.fromEntries(
        Object.entries(value).map(([key, child]) => [key, cloneSerializedValue(child)]),
    )
}
