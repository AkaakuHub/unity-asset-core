import { BinaryReader } from '../core/binaryStream.js'
import { getVertexFormatReader, getVertexSize } from '../unityfs/classes/mesh.js'
import {
    unityRuntimeObjectClassName,
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

function vector2(value, label) {
    if (!value) throw new Error(`Unity Sprite ${label} is absent`)
    return [value.x, value.y]
}

function vector4(value, label) {
    if (!value) throw new Error(`Unity Sprite ${label} is absent`)
    return [value.x, value.y, value.z, value.w]
}

function rect(value) {
    return { x: value.x, y: value.y, width: value.width, height: value.height }
}

function vertexChannel(sprite, channelIndex) {
    const vertexData = sprite.renderData.vertexData
    const channel = vertexData?.channels[channelIndex]
    const stream = channel ? vertexData.streams[channel.stream] : null
    if (!vertexData || !channel || !stream || channel.dimension < 2) {
        throw new Error(`Unity Sprite vertex channel is absent: ${sprite.name}/${channelIndex}`)
    }
    const reader = new BinaryReader(vertexData.data)
    reader.version = sprite.reader.version
    reader.endian = sprite.reader.endian
    const readValue = getVertexFormatReader(reader, channel.format)?.bind(reader)
    const componentSize = getVertexSize(channel.format, sprite.reader.version)
    if (!readValue || !componentSize) {
        throw new Error(`Unity Sprite vertex format is unsupported: ${sprite.name}/${channel.format}`)
    }
    const values = new Float32Array(vertexData.vertexCount * 2)
    for (let index = 0; index < vertexData.vertexCount; index++) {
        const offset = stream.offset + channel.offset + stream.stride * index
        reader.seek(offset)
        values[index * 2] = readValue()
        reader.seek(offset + componentSize)
        values[index * 2 + 1] = readValue()
    }
    return values
}

function indices(sprite) {
    const data = sprite.renderData.indexBuffer
    if (data.byteLength % 2 !== 0) {
        throw new Error(`Unity Sprite index buffer is invalid: ${sprite.name}`)
    }
    const reader = new BinaryReader(data)
    reader.endian = sprite.reader.endian
    return Uint32Array.from({ length: data.byteLength / 2 }, () => reader.readUInt16())
}

function settingsRaw(settings) {
    const packingModes = { Tight: 0, Rectangle: 1 }
    const packingRotations = { None: 0, FlipHorizontal: 1, FlipVertical: 2, Rotate180: 3, Rotate90: 4 }
    const meshTypes = { FullRect: 0, Tight: 1 }
    return (
        Number(settings.packed) |
        (packingModes[settings.packingMode] << 1) |
        (packingRotations[settings.packingRotation] << 2) |
        (meshTypes[settings.meshType] << 6)
    )
}

export function projectUnityRuntimeSceneSprite(sprite) {
    const { texture, renderData: packedRenderData } = resolveUnityRuntimeSpriteRenderData(sprite)
    const projectedIndices = indices(sprite)
    const positions = vertexChannel(sprite, 0)
    const uv = vertexChannel(sprite, 4)
    if (positions.length < 6 || uv.length !== positions.length || projectedIndices.length < 3) {
        throw new Error(`Unity Sprite geometry is invalid: ${sprite.name}`)
    }
    return {
        sprite: {
            id: unityRuntimeObjectId(sprite),
            sourceName: unityRuntimeObjectSourceName(sprite),
            serializedFileName: sprite.reader.assetFile.name,
            pathId: unityRuntimeObjectPathId(sprite),
            name: sprite.name,
            rect: rect(sprite.rect),
            border: vector4(sprite.border, 'border'),
            pivot: vector2(sprite.pivot, 'pivot'),
            pixelsPerUnit: sprite.pixelsToUnits,
            extrude: sprite.extrude,
            settingsRaw: settingsRaw(packedRenderData.settingsRaw ?? packedRenderData.settings),
            textureRect: rect(packedRenderData.textureRect),
            textureRectOffset: vector2(packedRenderData.textureRectOffset, 'texture rect offset'),
            atlasRectOffset: vector2(packedRenderData.atlasRectOffset, 'atlas rect offset'),
            positions,
            indices: projectedIndices,
            uv,
            textureId: unityRuntimeObjectId(texture),
        },
        texture,
    }
}

export function resolveUnityRuntimeSpriteRenderData(sprite) {
    const atlasData = resolveUnityRuntimeSpriteAtlasData(sprite)
    const texture = sprite.renderData.texture.object ?? atlasData?.texture.object
    if (!texture || unityRuntimeObjectClassName(texture) !== 'Texture2D') {
        throw new Error(`Unity Sprite Texture2D is unresolved: ${sprite.name}`)
    }
    return { texture, renderData: atlasData ?? sprite.renderData }
}

export function resolveUnityRuntimeSpriteAtlasData(sprite) {
    if (sprite.renderData.texture.object) return null
    const atlas = sprite.spriteAtlas?.object
    if (!atlas) return null
    const matches = atlas.renderDatas.filter(
        ({ renderDataKey }) =>
            renderDataKey.key === sprite.renderDataKey.key &&
            renderDataKey.value === sprite.renderDataKey.value,
    )
    if (matches.length !== 1) {
        throw new Error(`Unity Sprite atlas render data must resolve exactly once: ${sprite.name}`)
    }
    return matches[0].spriteAtlasData
}
