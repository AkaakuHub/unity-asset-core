import {
    unityRuntimeObjectClassName,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'
import { decodeTexture2D } from '../decoders/drivers/Texture2DDecoder.js'
import { flipRgbaRowsInPlace } from '../wasm/texture-codec/rgbaRows.js'
import { resolveTexture2DResource } from '../unityfs/classes/texture2d/reader.js'
import { TextureFormat } from '../unityfs/classes/texture2d/model.js'

function textureFormatId(textureFormat) {
    const id = Number(
        Object.keys(TextureFormat).find((key) => TextureFormat[key] === textureFormat),
    )
    if (!Number.isSafeInteger(id)) {
        throw new Error(`Unity Texture format is unsupported: ${textureFormat}`)
    }
    return id
}

export async function projectUnityRuntimeTexture(
    texture,
    { texturePayloadKind = 'rgba8' } = {},
) {
    if (unityRuntimeObjectClassName(texture) === 'Texture3D') {
        const assetFile = texture.reader?.assetFile
        const info = assetFile?.getObjectByPathID(texture.pathID)
        if (!info) throw new Error(`Unity Texture3D object info is absent: ${texture.pathID}`)
        return projectUnityRuntimeTexture3D(texture, info.readTypeTreeObject())
    }
    if (unityRuntimeObjectClassName(texture) === 'Cubemap') {
        const faces = await texture.decodeFaces()
        const levels = faces[0].mipmaps.map(({ width, height }, level) => {
            const rgba = new Uint8Array(width * height * 4 * 6)
            faces.forEach((face, index) => rgba.set(
                face.mipmaps[level].rgba, index * width * height * 4,
            ))
            return { width, height, rgba }
        })
        return {
            ...projectTextureMetadata(texture),
            dimension: 'cube',
            usageMode: texture.lightmapFormat,
            faceOrder: ['+x', '-x', '+y', '-y', '+z', '-z'],
            rgba: levels[0].rgba,
            mipmaps: levels.slice(1),
        }
    }
    const compressedPayloadKind = texture.textureFormat === 'ASTC_RGB_6x6'
        ? 'astc-rgb-6x6'
        : texture.textureFormat === 'ASTC_RGB_8x8'
            ? 'astc-rgb-8x8'
        : texture.textureFormat === 'ETC2_RGBA8'
            ? 'etc2-rgba8'
            : undefined
    if (
        texturePayloadKind === 'native-compressed' &&
        compressedPayloadKind === undefined &&
        isCompressedTextureFormat(texture.textureFormat)
    ) {
        throw new Error(
            `Unity compressed texture format is unsupported for ${texturePayloadKind}: ${texture.textureFormat}`,
        )
    }
    const compressedPayload =
        texturePayloadKind !== 'native-compressed' || compressedPayloadKind === undefined
            ? undefined
            : projectCompressedTexturePayload(
                resolveCompressedTextureData(texture),
                texture.width,
                texture.height,
                texture.mipCount,
                compressedPayloadKind,
            )
    const decodedMipmaps = compressedPayload === undefined
        ? await texture.decodeMipmaps()
        : []
    const levels = decodedMipmaps.map(({ width, height, rgba }) => ({
        width, height, rgba: flipRgbaRowsInPlace(rgba, width, height),
    }))
    return {
        ...projectTextureMetadata(texture),
        dimension: '2d',
        rgba: levels[0]?.rgba ?? new Uint8Array(),
        mipmaps: levels.slice(1),
        ...(compressedPayload !== undefined && compressedPayloadKind === 'astc-rgb-6x6'
            ? { astcRgb6x6Payload: compressedPayload }
            : {}),
        ...(compressedPayload !== undefined && compressedPayloadKind === 'astc-rgb-8x8'
            ? { astcRgb8x8Payload: compressedPayload }
            : {}),
        ...(compressedPayload !== undefined && compressedPayloadKind === 'etc2-rgba8'
            ? { etc2Rgba8Payload: compressedPayload }
            : {}),
    }
}

function resolveCompressedTextureData(texture) {
    resolveTexture2DResource(texture)
    return texture.data
}

function isCompressedTextureFormat(textureFormat) {
    return /^(?:ASTC_|ETC|DXT|BC|PVRTC|ATC|EAC)/u.test(textureFormat)
}

function projectCompressedTexturePayload(bytes, width, height, mipCount, kind) {
    const blockWidth = kind === 'astc-rgb-6x6' ? 6 : kind === 'astc-rgb-8x8' ? 8 : 4
    let expectedByteLength = 0
    for (let level = 0; level < mipCount; level += 1) {
        expectedByteLength += Math.ceil(Math.max(1, width >> level) / blockWidth) *
            Math.ceil(Math.max(1, height >> level) / blockWidth) * 16
    }
    if (!(bytes instanceof Uint8Array) || bytes.byteLength !== expectedByteLength)
        throw new Error(`Unity ${kind} texture payload size differs`)
    return bytes.slice()
}

function projectTextureMetadata(texture) {
    const serializedFileName = texture.reader.assetFile?.name
    if (typeof serializedFileName !== 'string' || serializedFileName.length === 0) {
        throw new Error(`Unity Texture ${texture.pathID} has no asset file name`)
    }
    return {
        id: `${serializedFileName}:${texture.pathID}`,
        sourceName: unityRuntimeObjectSourceName(texture),
        serializedFileName,
        pathId: unityRuntimeObjectPathId(texture),
        name: texture.name,
        width: texture.width,
        height: texture.height,
        mipCount: texture.mipCount,
        textureFormatId: textureFormatId(texture.textureFormat),
        textureFormat: texture.textureFormat,
        colorSpace: texture.colorSpace,
        filterMode: texture.textureSettings.filterMode,
        anisotropicFiltering: texture.textureSettings.anisotropicFiltering,
        mipBias: texture.textureSettings.mipBias,
        wrapU: texture.textureSettings.wrapU,
        wrapV: texture.textureSettings.wrapV,
        wrapW: texture.textureSettings.wrapW,
        streamingMipmaps: texture.streamingMipmaps,
    }
}

export async function projectUnityRuntimeTexture3D(texture, fields) {
    const name = fields.m_Name
    const width = fields.m_Width
    const height = fields.m_Height
    const depth = fields.m_Depth
    const mipCount = fields.m_MipCount
    const textureFormat = fields.m_Format
    const settings = fields.m_TextureSettings
    if (typeof name !== 'string' || name.length === 0) {
        throw new Error('Unity Texture3D name is invalid')
    }
    if (
        !Number.isSafeInteger(width) ||
        width <= 0 ||
        !Number.isSafeInteger(height) ||
        height <= 0 ||
        !Number.isSafeInteger(depth) ||
        depth <= 0
    ) {
        throw new Error(`Unity Texture3D dimensions are invalid: ${name}`)
    }
    if (textureFormat !== 134 || mipCount !== 1) {
        throw new Error(`Unity Texture3D encoding is unsupported: ${name}`)
    }
    if (!settings || typeof settings !== 'object') {
        throw new Error(`Unity Texture3D sampler is invalid: ${name}`)
    }
    const sliceSize = Math.ceil(width / 6) * Math.ceil(height / 6) * 16
    const data = resolveTexture3DData(texture, fields, name)
    if (data.byteLength !== sliceSize * depth) {
        throw new Error(`Unity Texture3D ASTC byte length differs: ${name}`)
    }
    const rgba = new Uint8Array(width * height * depth * 4)
    for (let slice = 0; slice < depth; slice++) {
        const decoded = await decodeTexture2D(
            data.subarray(slice * sliceSize, (slice + 1) * sliceSize),
            width,
            height,
            'ASTC_RGBA_6x6',
        )
        rgba.set(decoded, slice * width * height * 4)
    }
    const serializedFileName = texture.reader?.assetFile?.name
    if (typeof serializedFileName !== 'string' || serializedFileName.length === 0) {
        throw new Error(`Unity Texture3D ${texture.pathID} has no asset file name`)
    }
    return {
        dimension: '3d',
        depth,
        voxelOrder: 'x-y-z',
        id: `${serializedFileName}:${texture.pathID}`,
        sourceName: unityRuntimeObjectSourceName(texture),
        serializedFileName,
        pathId: unityRuntimeObjectPathId(texture),
        name,
        width,
        height,
        mipCount,
        textureFormatId: textureFormat,
        textureFormat: 'RGBA_ASTC6X6_UNorm',
        streamingMipmaps: false,
        colorSpace: fields.m_ColorSpace,
        filterMode: settings.m_FilterMode,
        anisotropicFiltering: settings.m_Aniso,
        mipBias: settings.m_MipBias,
        wrapU: settings.m_WrapU,
        wrapV: settings.m_WrapV,
        wrapW: settings.m_WrapW,
        rgba,
    }
}

function resolveTexture3DData(texture, fields, name) {
    const inline = fields['image data']
    if (inline instanceof Uint8Array && inline.byteLength > 0) return inline
    const stream = fields.m_StreamData
    if (!stream || typeof stream.path !== 'string' || stream.path.length === 0) {
        throw new Error(`Unity Texture3D image data is absent: ${name}`)
    }
    const data = texture.reader?.assetFile?.context?.resolveResource(
        stream.path,
        stream.offset,
        stream.size,
    )
    if (!(data instanceof Uint8Array)) {
        throw new Error(`Unity Texture3D resource is not loaded: ${stream.path}`)
    }
    return data
}
