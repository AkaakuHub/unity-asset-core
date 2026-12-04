import { parseUnityFile } from '../parseUnityFile.js'
import { installUnityClassPackageTypeTrees } from '../unityfs/typeTree/classPackage.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'
import { applyUnityRuntimeIdentityChanges } from './applyUnityRuntimeIdentityChanges.js'
import { applyUnityRuntimeMeshTriangleRemovals } from './applyUnityRuntimeMeshTriangleRemovals.js'
import { applyUnityRuntimeMeshTriangleTransforms } from './applyUnityRuntimeMeshTriangleTransforms.js'
import { applyUnityRuntimeMeshReplacements } from './applyUnityRuntimeMeshReplacements.js'
import { applyUnityRuntimeRendererDisables } from './applyUnityRuntimeRendererDisables.js'
import { applyUnityRuntimeSerializedObjectReplacements } from './applyUnityRuntimeSerializedObjectReplacements.js'
import { applyUnityRuntimeTextureReplacements } from './applyUnityRuntimeTextureReplacements.js'
import { applyUnityRuntimeVideoClipReplacements } from './applyUnityRuntimeVideoClipReplacements.js'
import { verifySerializedMuscleClipSize } from './animationClip/serializedMuscleClipSize.js'

export async function encodeUnityRuntimeSources(sources, options = {}) {
    await initializeUnityWasmDecoders()
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('Unity runtime encode requires at least one source')
    }
    const names = new Set()
    for (const { name, bytes } of sources) {
        if (typeof name !== 'string' || name.length === 0) {
            throw new TypeError('Unity runtime encode source name is required')
        }
        if (names.has(name)) {
            throw new Error(`Unity runtime encode source name is duplicated: ${name}`)
        }
        names.add(name)
        if (!(bytes instanceof Uint8Array)) {
            throw new TypeError(`Unity runtime encode source bytes are invalid: ${name}`)
        }
    }
    const records = sources.map(({ name, bytes }) => {
        const manager = parseUnityFile(bytes, { name })
        return { source: { name, bytes }, outputName: name, manager }
    })
    const replacementSources = options.replacementSources ?? []
    if (!Array.isArray(replacementSources)) {
        throw new TypeError('Unity runtime replacement sources must be an array')
    }
    const replacementNames = new Set()
    const replacementRecords = replacementSources.map(({ name, bytes }) => {
        if (typeof name !== 'string' || name.length === 0 || replacementNames.has(name)) {
            throw new TypeError(`Unity runtime replacement source name is invalid: ${name}`)
        }
        if (!(bytes instanceof Uint8Array)) {
            throw new TypeError(`Unity runtime replacement source bytes are invalid: ${name}`)
        }
        replacementNames.add(name)
        return { source: { name, bytes }, manager: parseUnityFile(bytes, { name }) }
    })
    try {
        const identityChanges = options.identityChanges ?? []
        if (!Array.isArray(identityChanges)) {
            throw new TypeError('Unity runtime identity changes must be an array')
        }
        const rendererDisables = options.rendererDisables ?? []
        if (!Array.isArray(rendererDisables)) {
            throw new TypeError('Unity runtime renderer disables must be an array')
        }
        const meshTriangleRemovals = options.meshTriangleRemovals ?? []
        if (!Array.isArray(meshTriangleRemovals)) {
            throw new TypeError('Unity runtime Mesh triangle removals must be an array')
        }
        const meshTriangleTransforms = options.meshTriangleTransforms ?? []
        if (!Array.isArray(meshTriangleTransforms)) {
            throw new TypeError('Unity runtime Mesh triangle transforms must be an array')
        }
        const meshReplacements = options.meshReplacements ?? []
        if (!Array.isArray(meshReplacements)) {
            throw new TypeError('Unity runtime Mesh replacements must be an array')
        }
        const textureReplacements = options.textureReplacements ?? []
        if (!Array.isArray(textureReplacements)) {
            throw new TypeError('Unity runtime Texture2D replacements must be an array')
        }
        const serializedObjectReplacements = options.serializedObjectReplacements ?? []
        if (!Array.isArray(serializedObjectReplacements)) {
            throw new TypeError('Unity runtime serialized object replacements must be an array')
        }
        const videoClipReplacements = options.videoClipReplacements ?? []
        if (!Array.isArray(videoClipReplacements)) {
            throw new TypeError('Unity runtime VideoClip replacements must be an array')
        }
        const serializedClassIds = serializedObjectReplacements.some(
            (replacement) => replacement.expectedClassName === 'AnimationClip',
        ) ? [74] : []
        if (serializedClassIds.length > 0) {
            await installUnityClassPackageTypeTrees(records.map((record) => record.manager), serializedClassIds)
        }
        applyUnityRuntimeRendererDisables(records, rendererDisables)
        applyUnityRuntimeMeshTriangleRemovals(records, meshTriangleRemovals)
        applyUnityRuntimeMeshTriangleTransforms(records, meshTriangleTransforms)
        applyUnityRuntimeMeshReplacements(records, replacementRecords, meshReplacements)
        await applyUnityRuntimeTextureReplacements(records, textureReplacements)
        applyUnityRuntimeVideoClipReplacements(records, videoClipReplacements)
        applyUnityRuntimeSerializedObjectReplacements(records, serializedObjectReplacements)
        applyUnityRuntimeIdentityChanges(records, identityChanges)
        const outputs = []
        for (const { outputName, manager } of records) {
            const serialized = manager.bundleFile?.serialize() ?? manager.primaryAssetFile?.serialize()
            if (!(serialized instanceof Uint8Array)) {
                throw new Error(`Unity runtime source cannot be serialized: ${outputName}`)
            }
            const decoded = parseUnityFile(serialized, { name: outputName })
            try {
                if (serializedClassIds.length > 0) {
                    await installUnityClassPackageTypeTrees([decoded], serializedClassIds)
                }
                verifyUnityRuntimeEncodedManager(manager, decoded, outputName)
            } finally {
                decoded.dispose()
            }
            outputs.push({ name: outputName, bytes: serialized })
        }
        return outputs
    } finally {
        for (const { manager } of records) manager.dispose()
        for (const { manager } of replacementRecords) manager.dispose()
    }
}

export function verifyUnityRuntimeEncodedManager(expected, actual, sourceName) {
    verifyAssetFiles(expected.assetFiles, actual.assetFiles, sourceName)
    verifyBundleFiles(expected.bundleFile?.files ?? null, actual.bundleFile?.files ?? null, sourceName)
}

function verifyAssetFiles(expectedFiles, actualFiles, sourceName) {
    if (expectedFiles.length !== actualFiles.length) {
        throw new Error(`Unity runtime encoded asset file count differs: ${sourceName}`)
    }
    for (let fileIndex = 0; fileIndex < expectedFiles.length; fileIndex += 1) {
        const expected = expectedFiles[fileIndex]
        const actual = actualFiles[fileIndex]
        if (expected === undefined || actual === undefined || expected.name !== actual.name) {
            throw new Error(`Unity runtime encoded asset file identity differs: ${sourceName}`)
        }
        if (expected.externals.length !== actual.externals.length) {
            throw new Error(`Unity runtime encoded external count differs: ${sourceName}`)
        }
        for (let index = 0; index < expected.externals.length; index += 1) {
            const expectedExternal = expected.externals[index]
            const actualExternal = actual.externals[index]
            if (!sameExternal(expectedExternal, actualExternal)) {
                throw new Error(`Unity runtime encoded external differs: ${sourceName}`)
            }
        }
        if (expected.objects.length !== actual.objects.length) {
            throw new Error(`Unity runtime encoded object count differs: ${sourceName}`)
        }
        for (let index = 0; index < expected.objects.length; index += 1) {
            const expectedObject = expected.objects[index]
            const actualObject = actual.objects[index]
            if (
                expectedObject === undefined ||
                actualObject === undefined ||
                expectedObject.pathID !== actualObject.pathID ||
                expectedObject.classID !== actualObject.classID ||
                !sameBytes(expectedObject.serialize(), actualObject.serialize())
            ) {
                throw new Error(`Unity runtime encoded object differs: ${sourceName}`)
            }
            if (
                expectedObject.className === 'AnimationClip'
                && typeof expectedObject.writableTypeTreeObject !== 'undefined'
            ) {
                verifySerializedMuscleClipSize(actualObject)
            }
        }
    }
}

function verifyBundleFiles(expectedFiles, actualFiles, sourceName) {
    if (expectedFiles === null || actualFiles === null) {
        if (expectedFiles !== actualFiles) {
            throw new Error(`Unity runtime encoded bundle structure differs: ${sourceName}`)
        }
        return
    }
    if (expectedFiles.length !== actualFiles.length) {
        throw new Error(`Unity runtime encoded bundle file count differs: ${sourceName}`)
    }
    for (let index = 0; index < expectedFiles.length; index += 1) {
        const expected = expectedFiles[index]
        const actual = actualFiles[index]
        if (
            expected === undefined ||
            actual === undefined ||
            expected.node.path !== actual.node.path ||
            !sameBytes(expected.serialize(), actual.serialize())
        ) {
            throw new Error(`Unity runtime encoded bundle file differs: ${sourceName}`)
        }
    }
}

function sameExternal(expected, actual) {
    if (expected === undefined || actual === undefined) return false
    return (
        expected.path === actual.path &&
        expected.type === actual.type &&
        sameOptionalBytes(expected.guid, actual.guid)
    )
}

function sameOptionalBytes(expected, actual) {
    if (expected === undefined || actual === undefined) return expected === actual
    return sameBytes(expected, actual)
}

function sameBytes(expected, actual) {
    if (expected.byteLength !== actual.byteLength) return false
    for (let index = 0; index < expected.byteLength; index += 1) {
        if (expected[index] !== actual[index]) return false
    }
    return true
}

export async function encodeUnityRuntimeSourcePair(platforms) {
    if (!platforms || typeof platforms !== 'object') {
        throw new TypeError('Unity runtime platform pair is invalid')
    }
    const [android, ios] = await Promise.all(
        ['android', 'ios'].map(async (platform) => {
            const input = platforms[platform]
            if (!input || typeof input !== 'object') {
                throw new TypeError(`Unity runtime ${platform} encode input is absent`)
            }
            return encodeUnityRuntimeSources(input.sources, input.options)
        }),
    )
    return { android, ios }
}
