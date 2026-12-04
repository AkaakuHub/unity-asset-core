import { transformUnityMeshTriangles } from './mesh/transformUnityMeshTriangles.js'

export function applyUnityRuntimeMeshTriangleTransforms(records, transforms) {
    const recordByName = new Map(records.map((record) => [record.source.name, record]))
    const groupsByMesh = new Map()
    for (const transform of transforms) {
        validateTransform(transform)
        const target = `${transform.sourceName}:${transform.meshPathId}`
        const groups = groupsByMesh.get(target) ?? []
        groups.push(transform)
        groupsByMesh.set(target, groups)
    }
    for (const [target, groups] of groupsByMesh) {
        const first = groups[0]
        const record = recordByName.get(first.sourceName)
        if (record === undefined) throw new Error(`Unity Mesh transform source is absent: ${first.sourceName}`)
        const meshPathId = BigInt(first.meshPathId)
        const meshInfo = record.manager.getObjectInfoByPathId(meshPathId)
        if (meshInfo?.className !== 'Mesh') throw new Error(`Unity Mesh transform target differs: ${target}`)
        const tree = meshInfo.readTypeTreeObject()
        transformUnityMeshTriangles(tree, groups, meshPathId)
        meshInfo.writeTypeTreeObject(tree)
    }
}

function validateTransform(value) {
    if (!value || typeof value !== 'object') throw new TypeError('Unity Mesh transform is invalid')
    if (typeof value.sourceName !== 'string' || value.sourceName.length === 0) {
        throw new TypeError('Unity Mesh transform source name is required')
    }
    if (typeof value.meshPathId !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(value.meshPathId)) {
        throw new TypeError('Unity Mesh transform PathID is invalid')
    }
    if (!Number.isSafeInteger(value.subMeshIndex) || value.subMeshIndex < 0) {
        throw new TypeError('Unity Mesh transform sub-mesh is invalid')
    }
    if (
        !Array.isArray(value.triangleIndices) ||
        value.triangleIndices.length === 0 ||
        value.triangleIndices.some((index) => !Number.isSafeInteger(index) || index < 0) ||
        value.triangleIndices.some((index, offset) => offset > 0 && index <= value.triangleIndices[offset - 1])
    ) {
        throw new TypeError('Unity Mesh transform triangle indices are invalid')
    }
    validateVector(value.transform?.localPosition, ['x', 'y', 'z'], 'position')
    validateVector(value.transform?.localRotation, ['x', 'y', 'z', 'w'], 'rotation')
    validateVector(value.transform?.localScale, ['x', 'y', 'z'], 'scale')
    if (['x', 'y', 'z'].some((axis) => value.transform.localScale[axis] === 0)) {
        throw new TypeError('Unity Mesh transform scale must not be zero')
    }
    const rotation = value.transform.localRotation
    const rotationLength = Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w)
    if (Math.abs(rotationLength - 1) > 1e-4) {
        throw new TypeError('Unity Mesh transform rotation must be normalized')
    }
}

function validateVector(value, fields, label) {
    if (
        !value ||
        typeof value !== 'object' ||
        Object.keys(value).length !== fields.length ||
        fields.some((field) => typeof value[field] !== 'number' || !Number.isFinite(value[field]))
    ) {
        throw new TypeError(`Unity Mesh transform ${label} is invalid`)
    }
}
