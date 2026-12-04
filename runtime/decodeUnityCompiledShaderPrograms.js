import { decompressBlock } from '../decoders/drivers/lz4.js'
import { decodeUnityShaderPrograms } from './decodeUnityShaderPrograms.js'

export function decodeUnityCompiledShaderPrograms(shader, shaderPlatform, selectedProgramIndices) {
    const platformIndex = shader.platforms.indexOf(shaderPlatform)
    if (platformIndex < 0) {
        throw new Error(`Compiled shader platform is absent: ${shaderPlatform}`)
    }
    const decompressedSegments = shader.compressedLengths[platformIndex].map(
        (compressedLength, segmentIndex) => {
            const offset = shader.offsets[platformIndex][segmentIndex]
            const decompressedLength = shader.decompressedLengths[platformIndex][segmentIndex]
            const compressed = shader.compressedBlob.subarray(offset, offset + compressedLength)
            const decompressed = new Uint8Array(decompressedLength)
            decompressBlock(compressed, decompressed, 0, compressed.length, 0)
            return decompressed
        },
    )
    return decodeUnityShaderPrograms(decompressedSegments, shader.reader.version, selectedProgramIndices)
}

export {
    projectUnityRuntimeForwardShaderQueue,
    resolveUnityRuntimeSubShaderQueue,
} from './projectUnityRuntimeShaderRenderQueue.js'
