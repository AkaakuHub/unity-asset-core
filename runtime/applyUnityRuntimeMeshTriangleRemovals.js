export function applyUnityRuntimeMeshTriangleRemovals(records, removals) {
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const targets = new Set()
    for (const removal of removals) {
        validateRemoval(removal)
        const record = recordByName.get(removal.sourceName)
        if (record === undefined) {
            throw new Error(`Unity Mesh triangle removal source is absent: ${removal.sourceName}`)
        }
        const meshPathId = parsePathId(removal.meshPathId)
        const target = `${removal.sourceName}:${meshPathId}:${removal.subMeshIndex}`
        if (targets.has(target)) {
            throw new Error(`Unity Mesh triangle removal target is duplicated: ${target}`)
        }
        targets.add(target)
        removeTriangles(record.manager, meshPathId, removal)
    }
}

function removeTriangles(manager, meshPathId, removal) {
    const meshInfo = manager.getObjectInfoByPathId(meshPathId)
    if (meshInfo?.className !== 'Mesh') {
        throw new Error(`Unity Mesh triangle removal target differs: ${meshPathId}`)
    }
    const tree = meshInfo.readTypeTreeObject()
    const subMeshes = tree.m_SubMeshes
    const indexBuffer = tree.m_IndexBuffer
    const indexFormat = tree.m_IndexFormat
    if (!Array.isArray(subMeshes) || !(indexBuffer instanceof Uint8Array) || ![0, 1].includes(indexFormat)) {
        throw new Error(`Unity Mesh triangle data is invalid: ${meshPathId}`)
    }
    const subMesh = subMeshes[removal.subMeshIndex]
    if (!subMesh || typeof subMesh !== 'object') {
        throw new Error(`Unity Mesh triangle sub-mesh is absent: ${meshPathId}:${removal.subMeshIndex}`)
    }
    const firstByte = subMesh.firstByte
    const indexCount = subMesh.indexCount
    if (
        !Number.isSafeInteger(firstByte) ||
        firstByte < 0 ||
        !Number.isSafeInteger(indexCount) ||
        indexCount < 0 ||
        indexCount % 3 !== 0
    ) {
        throw new Error(`Unity Mesh triangle range is invalid: ${meshPathId}`)
    }
    const indexSize = indexFormat === 0 ? 2 : 4
    const byteCount = indexCount * indexSize
    if (firstByte + byteCount > indexBuffer.byteLength) {
        throw new Error(`Unity Mesh index buffer is truncated: ${meshPathId}`)
    }
    const triangleCount = indexCount / 3
    const lastRemoval = removal.triangleIndices.at(-1)
    if (lastRemoval === undefined || lastRemoval >= triangleCount) {
        throw new Error(`Unity Mesh triangle removal is outside sub-mesh: ${meshPathId}`)
    }
    const removed = new Set(removal.triangleIndices)
    const source = new DataView(indexBuffer.buffer, indexBuffer.byteOffset + firstByte, byteCount)
    let targetIndex = 0
    for (let triangleIndex = 0; triangleIndex < triangleCount; triangleIndex += 1) {
        if (removed.has(triangleIndex)) continue
        for (let corner = 0; corner < 3; corner += 1) {
            const sourceIndex = triangleIndex * 3 + corner
            const value =
                indexSize === 2
                    ? source.getUint16(sourceIndex * indexSize, true)
                    : source.getUint32(sourceIndex * indexSize, true)
            if (indexSize === 2) source.setUint16(targetIndex * indexSize, value, true)
            else source.setUint32(targetIndex * indexSize, value, true)
            targetIndex += 1
        }
    }
    subMesh.indexCount = targetIndex
    meshInfo.writeTypeTreeObject(tree)
}

function validateRemoval(removal) {
    if (!removal || typeof removal !== 'object') {
        throw new TypeError('Unity Mesh triangle removal is invalid')
    }
    if (typeof removal.sourceName !== 'string' || removal.sourceName.length === 0) {
        throw new TypeError('Unity Mesh triangle removal source name is required')
    }
    if (!Number.isSafeInteger(removal.subMeshIndex) || removal.subMeshIndex < 0) {
        throw new TypeError('Unity Mesh triangle removal sub-mesh is invalid')
    }
    const indices = removal.triangleIndices
    if (
        !Array.isArray(indices) ||
        indices.length === 0 ||
        indices.some((value) => !Number.isSafeInteger(value) || value < 0) ||
        indices.some((value, index) => index > 0 && value <= indices[index - 1])
    ) {
        throw new TypeError('Unity Mesh triangle removal indices are invalid')
    }
}

function parsePathId(value) {
    if (typeof value !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(value)) {
        throw new TypeError('Unity Mesh triangle removal PathID is invalid')
    }
    return BigInt(value)
}
