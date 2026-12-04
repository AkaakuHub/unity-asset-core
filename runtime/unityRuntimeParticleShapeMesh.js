const meshShapeReferences = new Map([
    [6, ['mesh', 'm_Mesh']],
    [13, ['mesh-renderer', 'm_MeshRenderer']],
    [14, ['skinned-mesh-renderer', 'm_SkinnedMeshRenderer']],
])

export function selectUnityRuntimeParticleShapeMeshReference(shapeModule) {
    if (!shapeModule || typeof shapeModule !== 'object') {
        throw new TypeError('ParticleSystem ShapeModule is invalid')
    }
    if (!Number.isSafeInteger(shapeModule.type)) {
        throw new TypeError('ParticleSystem ShapeModule type is invalid')
    }
    const selection = meshShapeReferences.get(shapeModule.type)
    if (!selection) return null
    const [kind, propertyName] = selection
    const pointer = shapeModule[propertyName]
    if (!pointer || typeof pointer !== 'object') {
        throw new Error(`ParticleSystem ShapeModule ${propertyName} is absent`)
    }
    return { kind, pointer }
}
