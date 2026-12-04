import { projectUnityRuntimeMaterial } from './projectUnityRuntimeMaterial.js'
import { projectUnityRuntimeShader } from './projectUnityRuntimeShader.js'
import { projectUnityRuntimeSpriteAtlas } from './projectUnityRuntimeSpriteAtlas.js'
import { projectUnityRuntimeSpriteAtlasBinary } from './projectUnityRuntimeSpriteAtlasBinary.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'
import { unityRuntimeObjectClassName } from './unityRuntimeObjectSelector.js'

export async function projectUnityRuntimeSpriteAtlasObject(spriteAsset) {
    const spriteAssetName = spriteAsset.name
    const objectInfo = spriteAsset.reader.assetFile.getObjectByPathID(spriteAsset.pathID)
    const serializedFields = objectInfo?.readTypeTreeObject()
    const structuredFields = hasStructuredSpriteAssetFields(spriteAsset.fields)
        ? spriteAsset.fields
        : hasStructuredSpriteAssetFields(serializedFields)
          ? serializedFields
          : null
    const binaryFields = serializedFields instanceof Uint8Array ? serializedFields : null
    if (structuredFields === null && binaryFields === null) {
        throw new Error(`Unity SpriteAsset serialized fields are invalid: ${spriteAssetName}`)
    }
    const references = binaryFields === null ? null : collectBinaryReferences(spriteAsset, binaryFields)
    const texture = binaryFields === null
        ? resolveTypeTreePointer(spriteAsset, structuredFields.spriteSheet, 'Texture2D')
        : requireSingleClass(references, 'Texture2D', spriteAssetName)
    if (unityRuntimeObjectClassName(texture) !== 'Texture2D') {
        throw new Error(`Unity SpriteAsset Texture2D is invalid: ${spriteAssetName}`)
    }
    const material = binaryFields === null
        ? resolveTypeTreePointer(spriteAsset, structuredFields.material, 'Material')
        : requireSingleClass(references, 'Material', spriteAssetName)
    if (unityRuntimeObjectClassName(material) !== 'Material') {
        throw new Error(`Unity SpriteAsset Material is invalid: ${spriteAssetName}`)
    }
    const mainTextures = material.savedProperties.texEnvs.filter(({ key }) => key === '_MainTex')
    if (mainTextures.length !== 1 || mainTextures[0].value.texture.object !== texture) {
        throw new Error(`Unity SpriteAsset Material texture is unresolved: ${spriteAssetName}`)
    }
    const shader = material.shader.object
    if (!shader || unityRuntimeObjectClassName(shader) !== 'Shader') {
        throw new Error(`Unity SpriteAsset Shader is unresolved: ${spriteAssetName}`)
    }
    const projected = binaryFields === null
        ? projectUnityRuntimeSpriteAtlas(structuredFields, {}, {}, {})
        : projectUnityRuntimeSpriteAtlasBinary(
              binaryFields,
              requireReferenceOffset(references, texture),
          )
    return {
        ...projected,
        texture: await projectUnityRuntimeTexture(texture),
        material: projectUnityRuntimeMaterial(material),
        shader: projectUnityRuntimeShader(shader),
    }
}

function hasStructuredSpriteAssetFields(value) {
    return (
        value &&
        typeof value === 'object' &&
        !(value instanceof Uint8Array) &&
        Array.isArray(value.m_SpriteCharacterTable) &&
        Array.isArray(value.m_SpriteGlyphTable)
    )
}

function collectBinaryReferences(owner, fields) {
    const view = new DataView(fields.buffer, fields.byteOffset, fields.byteLength)
    const references = []
    for (let offset = 0; offset + 12 <= fields.byteLength; offset += 4) {
        const fileId = view.getInt32(offset, true)
        const pathId = view.getBigInt64(offset + 4, true)
        if (pathId === 0n || fileId < 0 || fileId > owner.reader.assetFile.externals.length) continue
        const object = owner.reader.assetFile.context.resolvePPtr(
            owner.reader.assetFile,
            fileId,
            pathId,
        )
        if (object) references.push({ offset, object })
    }
    return references
}

function requireSingleClass(references, className, spriteAssetName) {
    const matches = new Map()
    for (const reference of references) {
        if (unityRuntimeObjectClassName(reference.object) === className) {
            matches.set(reference.object, reference.object)
        }
    }
    if (matches.size !== 1) {
        throw new Error(`Unity SpriteAsset ${className} is ambiguous: ${spriteAssetName}`)
    }
    return [...matches.values()][0]
}

function requireReferenceOffset(references, object) {
    const matches = references.filter((reference) => reference.object === object)
    if (matches.length !== 1) {
        throw new Error('Unity SpriteAsset Texture2D pointer offset is ambiguous')
    }
    return matches[0].offset
}

function resolveTypeTreePointer(owner, pointer, label) {
    const fileId = pointer?.m_FileID
    const pathId = pointer?.m_PathID
    if (!Number.isInteger(fileId) || (typeof pathId !== 'bigint' && typeof pathId !== 'string')) {
        throw new Error(`Unity SpriteAsset ${label} pointer is invalid`)
    }
    const object = owner.reader.assetFile.context.resolvePPtr(
        owner.reader.assetFile,
        fileId,
        BigInt(pathId),
    )
    if (!object) throw new Error(`Unity SpriteAsset ${label} is unresolved`)
    return object
}
