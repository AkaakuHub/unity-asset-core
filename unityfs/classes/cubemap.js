import { Texture2D } from './texture2d.js'
import { decodeTexture2DMipmaps } from '../../decoders/drivers/Texture2DDecoder.js'

export class Cubemap extends Texture2D {
    async decodeFaces() {
        return decodeCubemapFaces(this)
    }
}

export async function decodeCubemapFaces(texture) {
    if (texture.imageCount !== 6 || texture.width !== texture.height ||
        !Number.isSafeInteger(texture.width) || texture.width <= 0 ||
        !Number.isSafeInteger(texture.mipCount) || texture.mipCount < 1 ||
        texture.mipCount > Math.floor(Math.log2(texture.width)) + 1) {
        throw new Error(`Cubemap dimensions are invalid: ${texture.name}`)
    }
    let data = texture.data
    if (!data || data.byteLength === 0) {
        const stream = texture.streamData
        data = stream && texture.reader?.assetFile?.context?.resolveResource(
            stream.path, stream.offset, stream.size,
        )
    }
    if (!(data instanceof Uint8Array) || data.byteLength === 0 || data.byteLength % 6 !== 0) {
        throw new Error(`Cubemap data byte length differs: ${texture.name}`)
    }
    const faces = []
    const faceByteLength = data.byteLength / 6
    for (let face = 0; face < 6; face++) {
        const offset = face * faceByteLength
        const mipmaps = await decodeTexture2DMipmaps(
            data.subarray(offset, offset + faceByteLength),
            texture.width, texture.height, texture.textureFormat, texture.mipCount,
            { version: texture._version },
        )
        for (const level of mipmaps) {
            if (level.rgba.byteLength !== level.width * level.height * 4) {
                throw new Error(`Cubemap RGBA byte length differs: ${texture.name}`)
            }
        }
        faces.push({ mipmaps })
    }
    return faces
}
