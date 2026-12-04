import { BinaryWriter, BinaryReader } from '../../core/binaryStream.js'
import { FileType } from '../unityFile.js'
import { BundleFile, BundleFlags, CompressionType } from './model.js'
import { makeHashTable, compressBound, compressBlock } from '../../decoders/drivers/lz4.js'

export function serializeBundleFile(bundleFile) {
    if (typeof bundleFile.size === 'undefined') {
        console.error('Size required to serialize bundle')
    }
    let writer = new BinaryWriter(Number(bundleFile.size))
    writer.writeCString(bundleFile.magic)
    writer.writeUInt32(bundleFile.version)
    writer.writeCString(bundleFile.unityVersion)
    writer.writeCString(bundleFile.unityRevision)

    switch (bundleFile.magic) {
        case 'UnityFS':
            writer.write(serializeUnityFS(bundleFile))
    }

    return writer.getData()
}

function serializeUnityFS(bundleFile) {
    const newNodes = []
    let estimatedSize = 0
    for (let file of bundleFile.files) {
        estimatedSize += file.node ? Number(file.node.size) : 0
    }
    const blockData = new BinaryWriter(estimatedSize)
    for (let file of bundleFile.files) {
        let data = new Uint8Array(0)
        switch (file.type) {
            case FileType.Resource:
                data = file.data
                break
            case FileType.Bundle:
                data = new BundleFile(new BinaryReader(file.data)).serialize()
                break
            case FileType.Assets:
                data = file.serialize()
                break
        }
        newNodes.push({
            offset: BigInt(blockData.offset),
            size: BigInt(data.length),
            flags: file.node.flags,
            path: file.node.path,
        })
        blockData.write(data)
    }

    const uncompressedData = blockData.getData()
    const totalUncompressedSize = uncompressedData.length

    // Compress data blocks using LZ4 if original bundle used LZ4/LZ4HC
    const BLOCK_SIZE = 131072 // 128 KB
    const blocks = []
    const compressedBlocksWriter = new BinaryWriter(0)

    const useLZ4 = usesLz4DataBlocks(bundleFile.blockInfo)

    if (useLZ4) {
        const hashTab = makeHashTable()
        let processedSize = 0
        while (processedSize < totalUncompressedSize) {
            const blockSize = Math.min(BLOCK_SIZE, totalUncompressedSize - processedSize)
            const maxCompressedSize = compressBound(blockSize)
            const compBuf = new Uint8Array(maxCompressedSize)

            // Clear hashtable
            for (let i = 0; i < hashTab.length; i++) hashTab[i] = 0

            const compressedSize = compressBlock(uncompressedData, compBuf, processedSize, blockSize, hashTab)

            if (compressedSize > 0 && compressedSize < blockSize) {
                compressedBlocksWriter.write(compBuf.subarray(0, compressedSize))
                blocks.push({
                    uncompressedSize: blockSize,
                    compressedSize: compressedSize,
                    flags: 2, // CompressionType.LZ4
                })
            } else {
                compressedBlocksWriter.write(uncompressedData.subarray(processedSize, processedSize + blockSize))
                blocks.push({
                    uncompressedSize: blockSize,
                    compressedSize: blockSize,
                    flags: 0, // CompressionType.None
                })
            }
            processedSize += blockSize
        }
    } else {
        blocks.push({
            uncompressedSize: totalUncompressedSize,
            compressedSize: totalUncompressedSize,
            flags: 0,
        })
        compressedBlocksWriter.write(uncompressedData)
    }

    const blockInfoWriter = new BinaryWriter(0)
    blockInfoWriter.write(new Uint8Array(16)) // 16 bytes hash/padding

    blockInfoWriter.writeUInt32(blocks.length) // blockInfoCount
    for (let block of blocks) {
        blockInfoWriter.writeUInt32(block.uncompressedSize)
        blockInfoWriter.writeUInt32(block.compressedSize)
        blockInfoWriter.writeUInt16(block.flags)
    }

    blockInfoWriter.writeUInt32(newNodes.length) // nodeCount
    for (let node of newNodes) {
        blockInfoWriter.writeUInt64(node.offset)
        blockInfoWriter.writeUInt64(node.size)
        blockInfoWriter.writeUInt32(node.flags)
        blockInfoWriter.writeCString(node.path)
    }

    const blockInfoBytes = blockInfoWriter.getData()

    const headerWriter = new BinaryWriter(0)
    headerWriter.writeUInt64(BigInt(0)) // placeholder for size
    headerWriter.writeUInt32(blockInfoBytes.length) // compressedBlockInfoSize
    headerWriter.writeUInt32(blockInfoBytes.length) // uncompressedBlockInfoSize

    let copyFlags = new BundleFlags(bundleFile.flags.encode())
    copyFlags.compressionType = CompressionType.None // Keep blockInfo uncompressed
    headerWriter.writeUInt32(copyFlags.encode())

    if (bundleFile.version >= 7) {
        const absoluteStart =
            bundleFile.magic.length + 1 + 4 + bundleFile.unityVersion.length + 1 + bundleFile.unityRevision.length + 1
        const currentAbsolutePos = absoluteStart + headerWriter.offset
        const alignMod = currentAbsolutePos % 16
        const padding = alignMod !== 0 ? 16 - alignMod : 0
        if (padding > 0) {
            headerWriter.write(new Uint8Array(padding))
        }
    }
    const headerBytes = headerWriter.getData()

    const absoluteStart =
        bundleFile.magic.length +
        1 +
        4 +
        bundleFile.unityVersion.length +
        1 +
        bundleFile.unityRevision.length +
        1 +
        headerBytes.length +
        blockInfoBytes.length

    let blockPadding = 0
    if (bundleFile.version >= 7 && (copyFlags.encode() & 0x200) !== 0) {
        const alignMod = absoluteStart % 16
        blockPadding = alignMod !== 0 ? 16 - alignMod : 0
    }

    const totalSize = absoluteStart + blockPadding + compressedBlocksWriter.offset

    bundleFile.size = BigInt(totalSize)

    const sizeWriter = new BinaryWriter(8)
    sizeWriter.writeUInt64(BigInt(totalSize))
    headerBytes.set(sizeWriter.getData(), 0)

    const finalWriter = new BinaryWriter(
        headerBytes.length + blockInfoBytes.length + blockPadding + compressedBlocksWriter.offset,
    )
    finalWriter.write(headerBytes)
    finalWriter.write(blockInfoBytes)
    if (blockPadding > 0) {
        finalWriter.write(new Uint8Array(blockPadding))
    }
    finalWriter.write(compressedBlocksWriter.getData())
    return finalWriter.getData()
}

export function usesLz4DataBlocks(blockInfo) {
    return blockInfo.some(
        ({ flags }) =>
            flags.compressionType === CompressionType.LZ4 ||
            flags.compressionType === CompressionType.LZ4HC,
    )
}
