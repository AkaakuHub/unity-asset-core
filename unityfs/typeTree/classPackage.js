import { readModuleBytes } from '../../core/readModuleBytes.js'
import { getLzmaBlockWASM } from '../../wasm/wasmDecoders.js'
import { TypeTree } from './model.js'

const classPackageUrl = new URL('./unity-class-database.tpk', import.meta.url)
const releaseRootNodeFlag = 128

let packagePromise = null

class PackageReader {
    constructor(bytes) {
        this.bytes = bytes
        this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
        this.offset = 0
    }

    uint8() {
        return this.view.getUint8(this.offset++)
    }

    int8() {
        return this.view.getInt8(this.offset++)
    }

    uint16() {
        const value = this.view.getUint16(this.offset, true)
        this.offset += 2
        return value
    }

    int16() {
        const value = this.view.getInt16(this.offset, true)
        this.offset += 2
        return value
    }

    uint32() {
        const value = this.view.getUint32(this.offset, true)
        this.offset += 4
        return value
    }

    int32() {
        const value = this.view.getInt32(this.offset, true)
        this.offset += 4
        return value
    }

    uint64() {
        const value = this.view.getBigUint64(this.offset, true)
        this.offset += 8
        return value
    }

    bytesSlice(length) {
        const value = this.bytes.subarray(this.offset, this.offset + length)
        this.offset += length
        return value
    }

    string() {
        let length = 0
        let shift = 0
        while (true) {
            const byte = this.uint8()
            length |= (byte & 0x7f) << shift
            if ((byte & 0x80) === 0) break
            shift += 7
        }
        return new TextDecoder().decode(this.bytesSlice(length))
    }
}

function readVersionedClass(reader) {
    const name = reader.uint16()
    const base = reader.uint16()
    const flags = reader.int8()
    if ((flags & 64) !== 0) reader.uint16()
    const releaseRootNode = (flags & releaseRootNodeFlag) === 0 ? null : reader.uint16()
    return { name, base, flags, releaseRootNode }
}

function readClassInformation(reader) {
    const classId = reader.int32()
    const count = reader.int32()
    const versions = []
    for (let index = 0; index < count; index++) {
        const version = reader.uint64()
        versions.push({
            version,
            unityClass: reader.uint8() === 0 ? null : readVersionedClass(reader),
        })
    }
    return [classId, versions]
}

function readNode(reader) {
    const typeName = reader.uint16()
    const name = reader.uint16()
    const size = reader.int32()
    const version = reader.int16()
    const typeFlags = reader.int8()
    const metaFlag = reader.uint32()
    const childCount = reader.uint16()
    const children = Array.from({ length: childCount }, () => reader.uint16())
    return { typeName, name, size, version, typeFlags, metaFlag, children }
}

function decodeClassPackage(bytes) {
    const header = new PackageReader(bytes)
    if (header.uint32() !== 0x2a4b5054 || header.uint8() !== 1) {
        throw new Error('Unity class package header is invalid')
    }
    const compression = header.uint8()
    const dataType = header.uint8()
    header.uint8()
    header.uint32()
    const compressedSize = header.uint32()
    const uncompressedSize = header.uint32()
    if (compression !== 2 || dataType !== 0 || compressedSize !== bytes.byteLength - header.offset) {
        throw new Error('Unity class package encoding is unsupported')
    }
    return getLzmaBlockWASM().then((decoder) => {
        const decoded = decoder.decodeBlock(header.bytesSlice(compressedSize), uncompressedSize)
        if (!decoded || decoded.byteLength !== uncompressedSize) {
            throw new Error('Unity class package decompression failed')
        }
        const reader = new PackageReader(decoded.slice())
        reader.uint64()
        const versionCount = reader.int32()
        for (let index = 0; index < versionCount; index++) reader.uint64()
        const classCount = reader.int32()
        const classes = new Map(Array.from({ length: classCount }, () => readClassInformation(reader)))
        const commonVersionCount = reader.int32()
        for (let index = 0; index < commonVersionCount; index++) {
            reader.uint64()
            reader.uint8()
        }
        const commonStringCount = reader.int32()
        for (let index = 0; index < commonStringCount; index++) reader.uint16()
        const nodeCount = reader.int32()
        const nodes = Array.from({ length: nodeCount }, () => readNode(reader))
        const stringCount = reader.int32()
        const strings = Array.from({ length: stringCount }, () => reader.string())
        if (reader.offset !== decoded.byteLength) {
            throw new Error('Unity class package length differs')
        }
        return { classes, nodes, strings }
    })
}

function unityVersion(revision) {
    const match = /^(\d+)\.(\d+)\.(\d+)([a-z])(\d+)/u.exec(revision)
    if (!match) throw new Error(`Unity revision is unsupported: ${revision}`)
    const versionTypes = { a: 0, b: 1, c: 2, f: 3, p: 4, x: 5 }
    const versionType = versionTypes[match[4]]
    if (versionType === undefined) throw new Error(`Unity revision type is unsupported: ${revision}`)
    return (
        (BigInt(match[1]) << 48n) |
        (BigInt(match[2]) << 32n) |
        (BigInt(match[3]) << 16n) |
        (BigInt(versionType) << 8n) |
        BigInt(match[5])
    )
}

function versionedClass(entries, version, classId) {
    let selected = undefined
    for (const entry of entries) {
        if (entry.version > version) break
        selected = entry.unityClass
    }
    if (!selected || selected.releaseRootNode === null) {
        throw new Error(`Unity class package has no release tree: ${classId}`)
    }
    return selected
}

function typeTreeFromPackage(packageData, classId, revision, serializedFileVersion) {
    const entries = packageData.classes.get(classId)
    if (!entries) throw new Error(`Unity class package has no class: ${classId}`)
    const unityClass = versionedClass(entries, unityVersion(revision), classId)
    let nodeIndex = 0
    const projectNode = (sourceIndex, level) => {
        const source = packageData.nodes[sourceIndex]
        if (!source) throw new Error(`Unity class package node is absent: ${sourceIndex}`)
        const tree = new TypeTree(serializedFileVersion)
        tree.level = level
        tree.type = packageData.strings[source.typeName]
        tree.name = packageData.strings[source.name]
        tree.size = source.size
        tree.index = nodeIndex++
        tree.typeFlags = source.typeFlags
        tree.version = source.version
        tree.metaFlag = source.metaFlag
        tree.children = source.children.map((child) => projectNode(child, level + 1))
        return tree
    }
    return projectNode(unityClass.releaseRootNode, 0)
}

async function loadClassPackage() {
    if (!packagePromise) packagePromise = readModuleBytes(classPackageUrl).then(decodeClassPackage)
    return packagePromise
}

export async function installUnityClassPackageTypeTrees(managers, classIds) {
    const packageData = await loadClassPackage()
    for (const manager of managers) {
        for (const assetFile of manager.assetFiles) {
            if (assetFile.enableTypeTrees) continue
            for (const classId of classIds) {
                const reference = assetFile.getClass(classId)
                if (!reference) continue
                reference.externalTree = typeTreeFromPackage(
                    packageData,
                    classId,
                    assetFile.unityVersion,
                    assetFile.version,
                )
            }
        }
    }
}
