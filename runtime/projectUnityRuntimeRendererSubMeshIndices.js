function requireSubMeshIndex(value, label) {
    if (!Number.isSafeInteger(value) || value < 0) {
        throw new Error(`${label} is invalid`)
    }
    return value
}

export function projectUnityRuntimeRendererMeshVertexSpace(renderer) {
    if (renderer.staticBatchInfo?.subMeshCount > 0) return 'world'
    if ((renderer.subsetIndices?.length ?? 0) > 0) return 'world'
    return 'local'
}

export function projectUnityRuntimeRendererSubMeshIndices(
    renderer,
    materialCount,
    meshSubMeshCount,
) {
    requireSubMeshIndex(materialCount, 'Unity renderer Material count')
    requireSubMeshIndex(meshSubMeshCount, 'Unity Mesh sub-mesh count')
    const staticBatchInfo = renderer.staticBatchInfo
    let subMeshIndices
    if (staticBatchInfo) {
        const firstSubMesh = requireSubMeshIndex(
            staticBatchInfo.firstSubMesh,
            'Unity renderer static batch first sub-mesh',
        )
        const subMeshCount = requireSubMeshIndex(
            staticBatchInfo.subMeshCount,
            'Unity renderer static batch sub-mesh count',
        )
        if (subMeshCount > 0) {
            if (subMeshCount !== materialCount) {
                throw new Error('Unity renderer static batch range differs from Material slots')
            }
            subMeshIndices = Array.from(
                { length: subMeshCount },
                (_, index) => firstSubMesh + index,
            )
        }
    }
    if (!subMeshIndices && renderer.subsetIndices?.length > 0) {
        if (renderer.subsetIndices.length !== materialCount) {
            throw new Error('Unity renderer subset indices differ from Material slots')
        }
        subMeshIndices = renderer.subsetIndices.map((value) =>
            requireSubMeshIndex(value, 'Unity renderer subset index'),
        )
        if (new Set(subMeshIndices).size !== subMeshIndices.length) {
            throw new Error('Unity renderer subset indices are duplicated')
        }
    }
    if (!subMeshIndices && materialCount > 0 && meshSubMeshCount === 0) {
        throw new Error('Unity renderer Mesh has no sub-mesh for Material slots')
    }
    subMeshIndices ??= Array.from(
        { length: materialCount },
        (_, index) => Math.min(index, meshSubMeshCount - 1),
    )
    if (subMeshIndices.some((index) => index >= meshSubMeshCount)) {
        throw new Error('Unity renderer sub-mesh selection exceeds Mesh sub-mesh count')
    }
    return subMeshIndices
}

export function projectUnityRuntimeRendererMaterialSlots(renderer, meshSubMeshCount) {
    const subMeshIndices = projectUnityRuntimeRendererSubMeshIndices(
        renderer,
        renderer.materials.length,
        meshSubMeshCount,
    )
    return renderer.materials.flatMap((pointer, materialIndex) =>
        pointer.fileID === 0 && pointer.pathID === 0n
            ? []
            : [{ pointer, subMeshIndex: subMeshIndices[materialIndex] }],
    )
}
