export function applyUnityRuntimeVideoClipReplacements(records, replacements) {
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const targets = new Set()
    for (const replacement of replacements) {
        validateReplacement(replacement)
        const target = `${replacement.sourceName}:${replacement.videoClipPathId}`
        if (targets.has(target)) {
            throw new Error(`Unity VideoClip replacement target is duplicated: ${target}`)
        }
        targets.add(target)
        const record = recordByName.get(replacement.sourceName)
        if (record === undefined) {
            throw new Error(`Unity VideoClip replacement source is absent: ${replacement.sourceName}`)
        }
        replaceVideoClip(record.manager, replacement)
    }
}

function replaceVideoClip(manager, replacement) {
    const pathId = BigInt(replacement.videoClipPathId)
    const info = manager.getObjectInfoByPathId(pathId)
    if (info?.className !== 'VideoClip') {
        throw new Error(`Unity VideoClip replacement target differs: ${pathId}`)
    }
    const videoClip = info.object
    if (videoClip.name !== replacement.expectedName) {
        throw new Error(`Unity VideoClip replacement name differs: ${pathId}`)
    }
    const stream = videoClip.externalResources
    if (
        !stream
        || typeof stream.source !== 'string'
        || stream.source.length === 0
        || !Number.isSafeInteger(stream.offset)
        || stream.offset < 0
        || !Number.isSafeInteger(stream.size)
        || stream.size <= 0
    ) {
        throw new Error(`Unity VideoClip replacement stream is invalid: ${pathId}`)
    }
    const existing = manager.resolveResource(stream.source, stream.offset, stream.size)
    if (!(existing instanceof Uint8Array) || existing.byteLength !== stream.size) {
        throw new Error(`Unity VideoClip replacement resource is absent: ${pathId}`)
    }
    if (
        existing.byteLength === replacement.bytes.byteLength
        && existing.every((byte, index) => byte === replacement.bytes[index])
    ) {
        throw new Error(`Unity VideoClip replacement does not change the resource: ${pathId}`)
    }
    manager.replaceExclusiveResource(
        stream.source,
        stream.offset,
        stream.size,
        replacement.bytes,
    )
    info.writeRawObject(
        videoClip.createExternalResourceSizeReplacement(replacement.bytes.byteLength),
    )
}

function validateReplacement(replacement) {
    if (!replacement || typeof replacement !== 'object') {
        throw new TypeError('Unity VideoClip replacement is invalid')
    }
    for (const field of ['sourceName', 'videoClipPathId', 'expectedName']) {
        if (typeof replacement[field] !== 'string' || replacement[field].length === 0) {
            throw new TypeError(`Unity VideoClip replacement ${field} is required`)
        }
    }
    if (!/^-?(?:0|[1-9]\d*)$/u.test(replacement.videoClipPathId)) {
        throw new TypeError('Unity VideoClip replacement PathID is invalid')
    }
    if (!(replacement.bytes instanceof Uint8Array) || replacement.bytes.byteLength === 0) {
        throw new TypeError('Unity VideoClip replacement bytes are invalid')
    }
}
