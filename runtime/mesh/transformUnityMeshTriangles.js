import {
    copyUnityVertexStreams,
    decodeUnitySubMeshIndices,
    encodeUnitySubMeshIndices,
    readUnityFloatChannel,
    relayoutUnityVertexStreams,
    requireEmbeddedUnityMesh,
    requireUnityFloatChannel,
    unityAabb,
    unityVertexStreamLayouts,
    vector3,
    writeUnityFloatChannel,
} from './unityMeshBuffers.js'

export function transformUnityMeshTriangles(tree, groups, meshPathId) {
    const { vertexData, vertexCount, channels, data } = requireEmbeddedUnityMesh(tree, meshPathId)
    const subMeshes = tree.m_SubMeshes
    const indexGroups = decodeUnitySubMeshIndices(subMeshes, tree.m_IndexBuffer, tree.m_IndexFormat)
    const layouts = unityVertexStreamLayouts(channels, vertexCount)
    const positionChannel = requireUnityFloatChannel(channels, 0, 3)
    const normalChannel = requireUnityFloatChannel(channels, 1, 3)
    const tangentChannel = requireUnityFloatChannel(channels, 2, 4, true)
    const copies = selectTriangleVertexCopies(groups, indexGroups, vertexCount)
    const newVertexCount = vertexCount + copies.length
    const newLayouts = relayoutUnityVertexStreams(layouts, newVertexCount)
    const newData = copyUnityVertexStreams(data, layouts, newLayouts, vertexCount, copies)

    copies.forEach(({ transform }, copyIndex) => {
        const vertex = vertexCount + copyIndex
        transformPosition(newData, newLayouts, positionChannel, vertex, transform)
        transformNormal(newData, newLayouts, normalChannel, vertex, transform)
        if (tangentChannel !== null) {
            transformTangent(newData, newLayouts, tangentChannel, vertex, transform)
        }
    })

    vertexData.m_VertexCount = newVertexCount
    vertexData.m_DataSize = newData
    duplicateBlendShapeVertices(tree, copies, vertexCount)
    encodeUnitySubMeshIndices(tree, subMeshes, indexGroups, newVertexCount)
    updateBounds(tree, subMeshes, indexGroups, newData, newLayouts, positionChannel, newVertexCount)
}

function selectTriangleVertexCopies(groups, indexGroups, oldVertexCount) {
    const copies = []
    const selectedTriangles = new Set()
    for (const group of groups) {
        const indices = indexGroups[group.subMeshIndex]
        if (indices === undefined) {
            throw new Error(`Unity Mesh transform sub-mesh is absent: ${group.subMeshIndex}`)
        }
        const triangleCount = indices.length / 3
        const lastTriangle = group.triangleIndices.at(-1)
        if (lastTriangle === undefined || lastTriangle >= triangleCount) {
            throw new Error(`Unity Mesh transform triangle is outside sub-mesh: ${group.subMeshIndex}`)
        }
        const triangleTargetPrefix = `${group.subMeshIndex}:`
        for (const triangle of group.triangleIndices) {
            const target = `${triangleTargetPrefix}${triangle}`
            if (selectedTriangles.has(target)) {
                throw new Error(`Unity Mesh transform triangle is duplicated: ${target}`)
            }
            selectedTriangles.add(target)
        }
        const sourceVertices = [...new Set(group.triangleIndices.flatMap((triangle) =>
            indices.slice(triangle * 3, triangle * 3 + 3),
        ))].sort((left, right) => left - right)
        if (sourceVertices.some((vertex) => vertex < 0 || vertex >= oldVertexCount)) {
            throw new Error(`Unity Mesh transform source vertex is outside data: ${group.subMeshIndex}`)
        }
        const mapping = new Map(
            sourceVertices.map((sourceVertex, offset) => [
                sourceVertex,
                oldVertexCount + copies.length + offset,
            ]),
        )
        copies.push(...sourceVertices.map((sourceVertex) => ({ sourceVertex, transform: group.transform })))
        for (const triangle of group.triangleIndices) {
            for (let corner = 0; corner < 3; corner += 1) {
                const offset = triangle * 3 + corner
                const replacement = mapping.get(indices[offset])
                if (replacement === undefined) throw new Error('Unity Mesh transform vertex mapping is absent')
                indices[offset] = replacement
            }
        }
    }
    return copies
}

function transformPosition(data, layouts, channel, vertex, transform) {
    const value = readUnityFloatChannel(data, layouts, channel, vertex)
    const scaled = componentMultiply(value, transform.localScale)
    writeUnityFloatChannel(data, layouts, channel, vertex, componentAdd(
        rotateVector(scaled, transform.localRotation),
        transform.localPosition,
    ))
}

function transformNormal(data, layouts, channel, vertex, transform) {
    const value = readUnityFloatChannel(data, layouts, channel, vertex)
    writeUnityFloatChannel(data, layouts, channel, vertex, normalize(rotateVector(
        componentDivide(value, transform.localScale),
        transform.localRotation,
    )))
}

function transformTangent(data, layouts, channel, vertex, transform) {
    const value = readUnityFloatChannel(data, layouts, channel, vertex)
    const transformed = normalize(rotateVector(
        componentMultiply(value, transform.localScale),
        transform.localRotation,
    ))
    writeUnityFloatChannel(data, layouts, channel, vertex, [...transformed, value[3]])
}

function duplicateBlendShapeVertices(tree, copies, oldVertexCount) {
    const shapes = tree.m_Shapes
    const frames = shapes?.shapes
    const vertices = shapes?.vertices
    if (!shapes || typeof shapes !== 'object' || !Array.isArray(frames) || !Array.isArray(vertices)) {
        throw new Error('Unity Mesh blend shape data is invalid')
    }
    const rebuilt = []
    for (const frame of frames) {
        if (
            !frame ||
            typeof frame !== 'object' ||
            !Number.isSafeInteger(frame.firstVertex) ||
            frame.firstVertex < 0 ||
            !Number.isSafeInteger(frame.vertexCount) ||
            frame.vertexCount < 0 ||
            frame.firstVertex + frame.vertexCount > vertices.length
        ) {
            throw new Error('Unity Mesh blend shape frame is invalid')
        }
        const frameVertices = vertices.slice(frame.firstVertex, frame.firstVertex + frame.vertexCount)
        const vertexByIndex = new Map(frameVertices.map((vertex) => [vertex?.index, vertex]))
        frame.firstVertex = rebuilt.length
        rebuilt.push(...frameVertices)
        copies.forEach(({ sourceVertex, transform }, copyIndex) => {
            const source = vertexByIndex.get(sourceVertex)
            if (!source || typeof source !== 'object') return
            const duplicate = structuredClone(source)
            duplicate.index = oldVertexCount + copyIndex
            duplicate.vertex = vector3(rotateVector(
                componentMultiply(objectVector(duplicate.vertex), transform.localScale),
                transform.localRotation,
            ))
            duplicate.normal = vector3(rotateVector(
                componentDivide(objectVector(duplicate.normal), transform.localScale),
                transform.localRotation,
            ))
            duplicate.tangent = vector3(rotateVector(
                componentMultiply(objectVector(duplicate.tangent), transform.localScale),
                transform.localRotation,
            ))
            rebuilt.push(duplicate)
        })
        frame.vertexCount = rebuilt.length - frame.firstVertex
    }
    shapes.vertices = rebuilt
}

function updateBounds(tree, subMeshes, indexGroups, data, layouts, positionChannel, vertexCount) {
    const positions = Array.from({ length: vertexCount }, (_, vertex) =>
        readUnityFloatChannel(data, layouts, positionChannel, vertex),
    )
    tree.m_LocalAABB = unityAabb(positions)
    indexGroups.forEach((indices, subMeshIndex) => {
        const subMesh = subMeshes[subMeshIndex]
        if (!subMesh || typeof subMesh !== 'object') {
            throw new Error(`Unity Mesh sub-mesh is absent: ${subMeshIndex}`)
        }
        const unique = [...new Set(indices)].sort((left, right) => left - right)
        subMesh.firstVertex = unique[0] ?? 0
        subMesh.vertexCount = unique.length === 0 ? 0 : unique.at(-1) - unique[0] + 1
        subMesh.localAABB = unityAabb(unique.map((index) => positions[index]))
    })
}

function objectVector(value) {
    if (!value || typeof value !== 'object') throw new Error('Unity Mesh blend shape vector is invalid')
    const result = [value.x, value.y, value.z]
    if (result.some((component) => typeof component !== 'number' || !Number.isFinite(component))) {
        throw new Error('Unity Mesh blend shape vector is invalid')
    }
    return result
}

function rotateVector([x, y, z], { x: qx, y: qy, z: qz, w: qw }) {
    const tx = 2 * (qy * z - qz * y)
    const ty = 2 * (qz * x - qx * z)
    const tz = 2 * (qx * y - qy * x)
    return [
        x + qw * tx + qy * tz - qz * ty,
        y + qw * ty + qz * tx - qx * tz,
        z + qw * tz + qx * ty - qy * tx,
    ]
}

function normalize(value) {
    const length = Math.hypot(...value.slice(0, 3))
    return length === 0 ? value.slice(0, 3) : value.slice(0, 3).map((component) => component / length)
}

function componentMultiply(value, vector) {
    return [value[0] * vector.x, value[1] * vector.y, value[2] * vector.z]
}

function componentDivide(value, vector) {
    return [value[0] / vector.x, value[1] / vector.y, value[2] / vector.z]
}

function componentAdd(value, vector) {
    return [value[0] + vector.x, value[1] + vector.y, value[2] + vector.z]
}
