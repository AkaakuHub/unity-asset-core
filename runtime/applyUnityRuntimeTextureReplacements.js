import { BuildTarget } from '../unityfs/buildTarget.js'
import { encodeAstcRgb6x6MipChainTopLeft } from '../wasm/texture-codec/codec.js'

export async function applyUnityRuntimeTextureReplacements(records, replacements) {
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const targets = new Set()
    for (const replacement of replacements) {
        validateReplacement(replacement)
        const target = `${replacement.sourceName}:${replacement.texturePathId}`
        if (targets.has(target)) throw new Error(`Unity Texture2D replacement target is duplicated: ${target}`)
        targets.add(target)
        const record = recordByName.get(replacement.sourceName)
        if (record === undefined) {
            throw new Error(`Unity Texture2D replacement source is absent: ${replacement.sourceName}`)
        }
        await replaceTexture(record.manager, replacement)
    }
}

async function replaceTexture(manager, replacement) {
    const targetPlatform = manager.primaryAssetFile?.targetPlatform
    const expectedTargetPlatform = BuildTarget[replacement.expectedTargetPlatform]
    if (expectedTargetPlatform === undefined || targetPlatform !== expectedTargetPlatform) {
        throw new Error(`Unity Texture2D target platform differs: ${targetPlatform}`)
    }
    const pathId = BigInt(replacement.texturePathId)
    const objectInfo = manager.getObjectInfoByPathId(pathId)
    if (objectInfo?.className !== 'Texture2D') {
        throw new Error(`Unity Texture2D replacement target differs: ${pathId}`)
    }
    const texture = objectInfo.readTypeTreeObject()
    if (
        texture.m_Name !== replacement.expectedName ||
        texture.m_Width !== replacement.width ||
        texture.m_Height !== replacement.height ||
        texture.m_TextureFormat !== 50 ||
        texture.m_MipCount !== replacement.mipCount
    ) {
        throw new Error(`Unity Texture2D replacement metadata differs: ${pathId}`)
    }
    const stream = texture.m_StreamData
    if (
        !stream ||
        typeof stream !== 'object' ||
        typeof stream.path !== 'string' ||
        stream.path.length === 0 ||
        !isNonnegativeIntegerValue(stream.offset) ||
        !Number.isSafeInteger(stream.size) ||
        stream.size <= 0
    ) {
        throw new Error(`Unity Texture2D replacement stream is invalid: ${pathId}`)
    }

    const encoded = await encodeAstcRgb6x6MipChainTopLeft(
        replacement.rgba,
        replacement.width,
        replacement.height,
        replacement.mipCount,
    )
    if (encoded.byteLength !== stream.size) {
        throw new Error(`Unity Texture2D replacement stream size differs: ${pathId}`)
    }
    const existing = manager.resolveResource(stream.path, stream.offset, stream.size)
    if (!(existing instanceof Uint8Array) || existing.byteLength !== stream.size) {
        throw new Error(`Unity Texture2D replacement resource is absent: ${pathId}`)
    }
    if (existing.every((byte, index) => byte === encoded[index])) {
        throw new Error(`Unity Texture2D replacement does not change the resource: ${pathId}`)
    }
    manager.replaceResource(stream.path, stream.offset, stream.size, encoded)
}

function validateReplacement(replacement) {
    if (!replacement || typeof replacement !== 'object') {
        throw new TypeError('Unity Texture2D replacement is invalid')
    }
    for (const field of ['sourceName', 'texturePathId', 'expectedName']) {
        if (typeof replacement[field] !== 'string' || replacement[field].length === 0) {
            throw new TypeError(`Unity Texture2D replacement ${field} is required`)
        }
    }
    if (!/^-?(?:0|[1-9]\d*)$/u.test(replacement.texturePathId)) {
        throw new TypeError('Unity Texture2D replacement PathID is invalid')
    }
    for (const field of ['width', 'height', 'mipCount']) {
        if (!Number.isSafeInteger(replacement[field]) || replacement[field] <= 0) {
            throw new TypeError(`Unity Texture2D replacement ${field} is invalid`)
        }
    }
    if (!Number.isSafeInteger(replacement.expectedTargetPlatform)) {
        throw new TypeError('Unity Texture2D replacement target platform is invalid')
    }
    if (!(replacement.rgba instanceof Uint8Array)) {
        throw new TypeError('Unity Texture2D replacement RGBA is invalid')
    }
}

function isNonnegativeIntegerValue(value) {
    return (
        (typeof value === 'bigint' && value >= 0n) ||
        (Number.isSafeInteger(value) && value >= 0)
    )
}
