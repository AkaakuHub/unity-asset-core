import { BinaryReader } from '../core/binaryReader.js'
import { ShaderGpuProgramType } from '../unityfs/classes/shader.js'

export function decodeUnityShaderPrograms(
    decompressedSegments,
    unityVersion,
    selectedProgramIndices,
) {
    const indexReader = new BinaryReader(decompressedSegments[0], 'little')
    const programCount = indexReader.readInt32()
    const includesSegmentIndex =
        unityVersion[0] > 2019 ||
        (unityVersion[0] === 2019 && unityVersion[1] >= 3)
    const entries = Array.from({ length: programCount }, () => ({
        offset: indexReader.readInt32(),
        length: indexReader.readInt32(),
        segmentIndex: includesSegmentIndex ? indexReader.readInt32() : 0,
    }))

    return entries.flatMap((entry, programIndex) => {
        if (
            selectedProgramIndices !== undefined &&
            !selectedProgramIndices.has(programIndex)
        ) {
            return []
        }
        const segment = decompressedSegments[entry.segmentIndex]
        if (segment === undefined) {
            throw new Error(
                `Compiled shader program segment is absent: index=${programIndex}, segment=${entry.segmentIndex}`,
            )
        }
        return [decodeUnityShaderSubProgram(segment, entry, programIndex)]
    })
}

function decodeUnityShaderSubProgram(bytes, entry, programIndex) {
    const reader = new BinaryReader(bytes, 'little')
    const end = entry.offset + entry.length
    if (entry.offset < 0 || entry.length < 0 || end > reader.size) {
        throw new Error(
            `Compiled shader program entry is out of bounds: index=${programIndex}, segment=${entry.segmentIndex}, offset=${entry.offset}, length=${entry.length}, size=${reader.size}`,
        )
    }
    reader.seek(entry.offset)
    const version = reader.readInt32()
    const programType = ShaderGpuProgramType[reader.readInt32()]
    reader.seek(12, 1)
    if (version >= 201608170) reader.seek(4, 1)
    const keywordCount = reader.readInt32()
    if (keywordCount < 0 || keywordCount > entry.length / 4) {
        throw new Error(
            `Compiled shader keyword count is invalid: index=${programIndex}, segment=${entry.segmentIndex}, offset=${entry.offset}, version=${version}, type=${String(programType)}, position=${reader.tell()}, keywordCount=${keywordCount}, entryEnd=${end}, bytes=${toHex(bytes.subarray(entry.offset, Math.min(end, entry.offset + 64)))}`,
        )
    }
    const keywords = []
    for (let index = 0; index < keywordCount; index += 1) {
        try {
            keywords.push(reader.readAlignedString())
        } catch (error) {
            throw new Error(
                `Compiled shader keyword is invalid: index=${programIndex}, segment=${entry.segmentIndex}, keywordIndex=${index}, offset=${entry.offset}, version=${version}, type=${String(programType)}, position=${reader.tell()}, entryEnd=${end}, bytes=${toHex(bytes.subarray(entry.offset, Math.min(end, entry.offset + 64)))}`,
                { cause: error },
            )
        }
    }
    if (version >= 201806140 && version < 202012090) {
        const localKeywordCount = reader.readInt32()
        for (let index = 0; index < localKeywordCount; index += 1) {
            keywords.push(reader.readAlignedString())
        }
    }
    if (reader.tell() === end) {
        return createDecodedProgram(entry, programIndex, programType, keywords, '')
    }
    const byteCodeLength = reader.readInt32()
    if (byteCodeLength < 0 || reader.tell() + byteCodeLength > end) {
        throw new Error(
            `Compiled shader program bytecode is out of bounds: index=${programIndex}, segment=${entry.segmentIndex}, offset=${entry.offset}, version=${version}, type=${String(programType)}, position=${reader.tell()}, byteCodeLength=${byteCodeLength}, entryEnd=${end}, size=${reader.size}`,
        )
    }
    const byteCode = reader.read(byteCodeLength)
    return createDecodedProgram(
        entry,
        programIndex,
        programType,
        keywords,
        programType === 'MetalVS' || programType === 'MetalFS'
            ? decodeMetalProgram(byteCode)
            : isTextShaderProgram(programType)
            ? new TextDecoder().decode(byteCode)
            : null,
    )
}

function decodeMetalProgram(bytes) {
    if (bytes.length < 8 || new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0, true) !== 0xf00dcafe)
        throw new Error('Metal shader program header is unsupported')
    const entryPointOffset = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(4, true)
    if (entryPointOffset < 8 || entryPointOffset >= bytes.length) throw new Error('Metal shader entry point offset is invalid')
    const terminator = bytes.indexOf(0, entryPointOffset)
    if (terminator < 0) throw new Error('Metal shader entry point terminator is absent')
    const decoder = new TextDecoder('utf-8', { fatal: true })
    const entryPoint = decoder.decode(bytes.subarray(entryPointOffset, terminator))
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(entryPoint)) throw new Error('Metal shader entry point is invalid')
    return decoder.decode(bytes.subarray(terminator + 1)).replace(/\0+$/, '')
}

function toHex(bytes) {
    return [...bytes]
        .map((value) => value.toString(16).padStart(2, '0'))
        .join('')
}

function createDecodedProgram(entry, programIndex, programType, keywords, code) {
    return {
        segmentIndex: entry.segmentIndex,
        programIndex,
        programType,
        keywords,
        code,
    }
}

function isTextShaderProgram(programType) {
    return new Set([
        'GLLegacy',
        'GLES31AEP',
        'GLES31',
        'GLES3',
        'GLES',
        'GLCore32',
        'GLCore41',
        'GLCore43',
    ]).has(programType)
}
