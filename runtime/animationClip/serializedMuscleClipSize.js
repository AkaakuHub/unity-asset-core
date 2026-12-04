import { BinaryWriter } from '../../core/binaryStream.js'
import { writeTypeTreeDirect } from '../../unityfs/typeTree/index.js'

function muscleClipSize(info, fields) {
    const tree = info.assetFile.types[info.typeID]?.tree
    const nodes = tree && tree !== '(not present)'
        ? tree.children.filter((child) => child.name === 'm_MuscleClip')
        : []
    if (nodes.length !== 1 || !fields.m_MuscleClip) {
        throw new Error(`AnimationClip MuscleClip TypeTree is not exact: ${info.pathID}`)
    }
    const writer = new BinaryWriter(0, info._reader.endian)
    for (const node of tree.children) {
        if (!Object.hasOwn(fields, node.name)) {
            throw new Error(`AnimationClip TypeTree field is absent: ${node.name}`)
        }
        const start = writer.tell()
        writeTypeTreeDirect(info.assetFile, node, writer, fields[node.name])
        if (node === nodes[0]) return writer.tell() - start
    }
    throw new Error(`AnimationClip MuscleClip TypeTree is absent: ${info.pathID}`)
}

export function updateSerializedMuscleClipSize(info, fields) {
    fields.m_MuscleClipSize = muscleClipSize(info, fields)
}

export function verifySerializedMuscleClipSize(info) {
    const fields = info.readTypeTreeObject()
    if (fields.m_MuscleClipSize !== muscleClipSize(info, fields)) {
        throw new Error(`AnimationClip MuscleClip size differs: ${info.pathID}`)
    }
}
