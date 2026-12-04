function multiplyQuaternions(left, right) {
    return [
        left[3] * right[0] + left[0] * right[3] + left[1] * right[2] - left[2] * right[1],
        left[3] * right[1] - left[0] * right[2] + left[1] * right[3] + left[2] * right[0],
        left[3] * right[2] + left[0] * right[1] - left[1] * right[0] + left[2] * right[3],
        left[3] * right[3] - left[0] * right[0] - left[1] * right[1] - left[2] * right[2],
    ]
}

function rotateVector(rotation, value) {
    const rotated = multiplyQuaternions(
        multiplyQuaternions(rotation, [...value, 0]),
        [-rotation[0], -rotation[1], -rotation[2], rotation[3]],
    )
    return rotated.slice(0, 3)
}

export function projectUnityRuntimeWorldTransforms(nodes) {
    const nodesById = new Map(nodes.map((node) => [node.id, node]))
    const worldTransforms = new Map()
    const resolving = new Set()

    function project(node) {
        const cached = worldTransforms.get(node.id)
        if (cached) return cached
        if (resolving.has(node.id)) {
            throw new Error(`Unity runtime node hierarchy contains a cycle: ${node.id}`)
        }
        resolving.add(node.id)
        let transform = {
            position: node.position,
            rotation: node.rotation,
            scale: node.scale,
        }
        if (node.parentId !== null) {
            const parentNode = nodesById.get(node.parentId)
            if (!parentNode) {
                throw new Error(`Unity runtime parent node is absent: ${node.parentId}`)
            }
            const parent = project(parentNode)
            const scaledPosition = node.position.map((value, index) => value * parent.scale[index])
            const parentOffset = rotateVector(parent.rotation, scaledPosition)
            transform = {
                position: parent.position.map((value, index) => value + parentOffset[index]),
                rotation: multiplyQuaternions(parent.rotation, node.rotation),
                scale: node.scale.map((value, index) => value * parent.scale[index]),
            }
        }
        resolving.delete(node.id)
        worldTransforms.set(node.id, transform)
        return transform
    }

    for (const node of nodes) project(node)
    return worldTransforms
}
