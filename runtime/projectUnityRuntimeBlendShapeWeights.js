export function projectUnityRuntimeBlendShapeWeights(renderer, mesh) {
    const shapeCount = mesh.shapes?.channels?.length ?? 0
    if (renderer.blendShapeWeights.length > shapeCount) {
        throw new Error(
            `Unity renderer blend shape weight count exceeds Mesh: ${renderer.blendShapeWeights.length}/${shapeCount}`,
        )
    }
    const weights = new Float32Array(shapeCount)
    weights.set(renderer.blendShapeWeights)
    return weights
}
