const channelComponentSizes = [4, 2, 1, 1, 2, 2, 1, 1, 2, 2, 4, 4]

export function requireEmbeddedUnityMesh(tree, meshPathId) {
    const streamData = tree.m_StreamData
    if (!streamData || typeof streamData !== 'object' || streamData.path !== '') {
        throw new Error(`Unity Mesh stream data must be embedded: ${meshPathId}`)
    }
    const vertexData = tree.m_VertexData
    if (!vertexData || typeof vertexData !== 'object') {
        throw new Error(`Unity Mesh vertex data is invalid: ${meshPathId}`)
    }
    const vertexCount = vertexData.m_VertexCount
    const channels = vertexData.m_Channels
    const data = vertexData.m_DataSize
    if (
        !Number.isSafeInteger(vertexCount) ||
        vertexCount <= 0 ||
        !Array.isArray(channels) ||
        !(data instanceof Uint8Array)
    ) {
        throw new Error(`Unity Mesh vertex data is invalid: ${meshPathId}`)
    }
    return { vertexData, vertexCount, channels, data }
}

export function unityVertexStreamLayouts(channels, vertexCount) {
    if (channels.length === 0 || channels.some((channel) => !channel || typeof channel !== 'object')) {
        throw new Error('Unity Mesh channels are invalid')
    }
    const streamCount = Math.max(...channels.map(({ stream }) => stream)) + 1
    if (!Number.isSafeInteger(streamCount) || streamCount <= 0) {
        throw new Error('Unity Mesh streams are absent')
    }
    const layouts = []
    let offset = 0
    for (let stream = 0; stream < streamCount; stream += 1) {
        let stride = 0
        for (const channel of channels) {
            if (channel.stream !== stream || channel.dimension === 0) continue
            const dimension = channel.dimension & 0xf
            const componentSize = channelComponentSizes[channel.format]
            if (!Number.isSafeInteger(dimension) || dimension <= 0 || componentSize === undefined) {
                throw new Error('Unity Mesh channel format is unsupported')
            }
            stride += dimension * componentSize
        }
        if (stride <= 0) throw new Error(`Unity Mesh stream is empty: ${stream}`)
        layouts.push({ offset, stride })
        offset = align16(offset + vertexCount * stride)
    }
    return layouts
}

export function requireUnityFloatChannel(channels, index, dimension, optional = false) {
    const channel = channels[index]
    if (channel === undefined || channel.dimension === 0) {
        if (optional) return null
        throw new Error(`Unity Mesh channel is absent: ${index}`)
    }
    if (
        !channel ||
        typeof channel !== 'object' ||
        channel.format !== 0 ||
        (channel.dimension & 0xf) !== dimension ||
        !Number.isSafeInteger(channel.stream) ||
        channel.stream < 0 ||
        !Number.isSafeInteger(channel.offset) ||
        channel.offset < 0
    ) {
        throw new Error(`Unity Mesh channel must be Float${dimension}: ${index}`)
    }
    return { stream: channel.stream, offset: channel.offset, dimension }
}

export function relayoutUnityVertexStreams(layouts, vertexCount) {
    const result = []
    let offset = 0
    for (const { stride } of layouts) {
        result.push({ offset, stride })
        offset = align16(offset + vertexCount * stride)
    }
    return result
}

export function copyUnityVertexStreams(data, layouts, newLayouts, oldCount, copies) {
    const newCount = oldCount + copies.length
    const lastLayout = newLayouts.at(-1)
    const result = new Uint8Array(
        lastLayout === undefined ? 0 : align16(lastLayout.offset + newCount * lastLayout.stride),
    )
    layouts.forEach((layout, streamIndex) => {
        const newLayout = newLayouts[streamIndex]
        if (newLayout === undefined) throw new Error(`Unity Mesh stream layout is absent: ${streamIndex}`)
        const sourceEnd = layout.offset + oldCount * layout.stride
        if (sourceEnd > data.byteLength) throw new Error('Unity Mesh vertex stream exceeds data')
        result.set(data.subarray(layout.offset, sourceEnd), newLayout.offset)
        copies.forEach(({ sourceVertex }, copyIndex) => {
            if (!Number.isSafeInteger(sourceVertex) || sourceVertex < 0 || sourceVertex >= oldCount) {
                throw new Error(`Unity Mesh source vertex is invalid: ${sourceVertex}`)
            }
            const sourceOffset = layout.offset + sourceVertex * layout.stride
            const targetOffset = newLayout.offset + (oldCount + copyIndex) * newLayout.stride
            result.set(data.subarray(sourceOffset, sourceOffset + layout.stride), targetOffset)
        })
    })
    return result
}

export function decodeUnitySubMeshIndices(subMeshes, indexBuffer, indexFormat) {
    if (!Array.isArray(subMeshes) || !(indexBuffer instanceof Uint8Array) || ![0, 1].includes(indexFormat)) {
        throw new Error('Unity Mesh index data is invalid')
    }
    const indexSize = indexFormat === 0 ? 2 : 4
    const view = new DataView(indexBuffer.buffer, indexBuffer.byteOffset, indexBuffer.byteLength)
    return subMeshes.map((subMesh, subMeshIndex) => {
        const firstByte = subMesh?.firstByte
        const indexCount = subMesh?.indexCount
        if (
            !Number.isSafeInteger(firstByte) ||
            firstByte < 0 ||
            !Number.isSafeInteger(indexCount) ||
            indexCount < 0 ||
            indexCount % 3 !== 0 ||
            firstByte + indexCount * indexSize > indexBuffer.byteLength
        ) {
            throw new Error(`Unity Mesh sub-mesh index range is invalid: ${subMeshIndex}`)
        }
        return Array.from({ length: indexCount }, (_, index) =>
            indexSize === 2
                ? view.getUint16(firstByte + index * indexSize, true)
                : view.getUint32(firstByte + index * indexSize, true),
        )
    })
}

export function encodeUnitySubMeshIndices(tree, subMeshes, indexGroups, vertexCount) {
    const indexFormat = vertexCount <= 65535 ? 0 : 1
    const indexSize = indexFormat === 0 ? 2 : 4
    const byteLength = indexGroups.reduce((total, indices) => total + indices.length * indexSize, 0)
    const buffer = new Uint8Array(byteLength)
    const view = new DataView(buffer.buffer)
    let byteOffset = 0
    indexGroups.forEach((indices, subMeshIndex) => {
        const subMesh = subMeshes[subMeshIndex]
        if (!subMesh || typeof subMesh !== 'object') {
            throw new Error(`Unity Mesh sub-mesh is absent: ${subMeshIndex}`)
        }
        subMesh.firstByte = byteOffset
        subMesh.indexCount = indices.length
        for (const value of indices) {
            if (!Number.isSafeInteger(value) || value < 0 || value >= vertexCount) {
                throw new Error(`Unity Mesh index is outside vertex data: ${value}`)
            }
            if (indexSize === 2) view.setUint16(byteOffset, value, true)
            else view.setUint32(byteOffset, value, true)
            byteOffset += indexSize
        }
    })
    tree.m_IndexFormat = indexFormat
    tree.m_IndexBuffer = buffer
}

export function readUnityFloatChannel(data, layouts, channel, vertex) {
    const layout = layouts[channel.stream]
    if (layout === undefined) throw new Error(`Unity Mesh channel stream is absent: ${channel.stream}`)
    const offset = layout.offset + vertex * layout.stride + channel.offset
    if (offset + channel.dimension * 4 > data.byteLength) {
        throw new Error(`Unity Mesh channel exceeds vertex data: ${vertex}`)
    }
    const view = new DataView(data.buffer, data.byteOffset + offset, channel.dimension * 4)
    return Array.from({ length: channel.dimension }, (_, index) => view.getFloat32(index * 4, true))
}

export function writeUnityFloatChannel(data, layouts, channel, vertex, values) {
    const layout = layouts[channel.stream]
    if (layout === undefined || values.length !== channel.dimension) {
        throw new Error(`Unity Mesh channel write is invalid: ${channel.stream}`)
    }
    const offset = layout.offset + vertex * layout.stride + channel.offset
    if (offset + channel.dimension * 4 > data.byteLength) {
        throw new Error(`Unity Mesh channel exceeds vertex data: ${vertex}`)
    }
    const view = new DataView(data.buffer, data.byteOffset + offset, channel.dimension * 4)
    values.forEach((value, index) => view.setFloat32(index * 4, value, true))
}

export function unityAabb(points) {
    if (points.length === 0) {
        return { m_Center: vector3([0, 0, 0]), m_Extent: vector3([0, 0, 0]) }
    }
    const minimum = [0, 1, 2].map((axis) => Math.min(...points.map((point) => point[axis])))
    const maximum = [0, 1, 2].map((axis) => Math.max(...points.map((point) => point[axis])))
    return {
        m_Center: vector3(minimum.map((value, axis) => (value + maximum[axis]) / 2)),
        m_Extent: vector3(minimum.map((value, axis) => (maximum[axis] - value) / 2)),
    }
}

export function vector3(values) {
    return { x: values[0], y: values[1], z: values[2] }
}

function align16(value) {
    return (value + 15) & ~15
}
