import { requireEmbeddedUnityMesh } from './mesh/unityMeshBuffers.js'

export function applyUnityRuntimeMeshReplacements(records, replacementRecords, replacements) {
    const targetByName = new Map(records.map((record) => [record.source.name, record]))
    const sourceByName = new Map(replacementRecords.map((record) => [record.source.name, record]))
    const meshTargets = new Set()
    const rendererTargets = new Set()
    for (const replacement of replacements) {
        validateReplacement(replacement)
        const meshTarget = `${replacement.targetSourceName}:${replacement.targetMeshPathId}`
        if (meshTargets.has(meshTarget)) throw new Error(`Unity Mesh replacement target is duplicated: ${meshTarget}`)
        meshTargets.add(meshTarget)
        const rendererTarget = `${replacement.targetRendererSourceName}:${replacement.targetRendererGameObjectPathId}:${replacement.targetRendererComponentSlotIndex}`
        if (rendererTargets.has(rendererTarget)) {
            throw new Error(`Unity renderer replacement target is duplicated: ${rendererTarget}`)
        }
        rendererTargets.add(rendererTarget)
        const targetRecord = targetByName.get(replacement.targetSourceName)
        const rendererRecord = targetByName.get(replacement.targetRendererSourceName)
        const sourceRecord = sourceByName.get(replacement.sourceName)
        if (targetRecord === undefined) throw new Error(`Unity Mesh replacement target source is absent: ${replacement.targetSourceName}`)
        if (rendererRecord === undefined) throw new Error(`Unity renderer replacement source is absent: ${replacement.targetRendererSourceName}`)
        if (sourceRecord === undefined) throw new Error(`Unity Mesh replacement input is absent: ${replacement.sourceName}`)
        replaceMesh(targetRecord.manager, sourceRecord.manager, replacement)
        replaceRenderer(rendererRecord.manager, replacement)
    }
}

function replaceMesh(targetManager, sourceManager, replacement) {
    const targetPathId = BigInt(replacement.targetMeshPathId)
    const sourcePathId = BigInt(replacement.sourceMeshPathId)
    const targetInfo = targetManager.getObjectInfoByPathId(targetPathId)
    const sourceInfo = sourceManager.getObjectInfoByPathId(sourcePathId)
    if (targetInfo?.className !== 'Mesh') throw new Error(`Unity Mesh replacement target differs: ${targetPathId}`)
    if (sourceInfo?.className !== 'Mesh') throw new Error(`Unity Mesh replacement input differs: ${sourcePathId}`)
    const targetTree = targetInfo.readTypeTreeObject()
    const sourceTree = sourceInfo.readTypeTreeObject()
    requireEmbeddedUnityMesh(targetTree, targetPathId)
    requireEmbeddedUnityMesh(sourceTree, sourcePathId)
    if (typeof targetTree.m_Name !== 'string' || targetTree.m_Name.length === 0) {
        throw new Error(`Unity Mesh replacement target name is invalid: ${targetPathId}`)
    }
    const bindPoses = sourceTree.m_BindPose
    const boneNameHashes = sourceTree.m_BoneNameHashes
    if (!Array.isArray(bindPoses) || bindPoses.length !== replacement.targetBones.length) {
        throw new Error(`Unity Mesh replacement bind pose count differs: ${sourcePathId}`)
    }
    if (!Array.isArray(boneNameHashes) || boneNameHashes.length !== replacement.targetBones.length) {
        throw new Error(`Unity Mesh replacement bone hash count differs: ${sourcePathId}`)
    }
    sourceTree.m_Name = targetTree.m_Name
    replaceBindPoses(bindPoses, replacement.targetBindPoses)
    sourceTree.m_BoneNameHashes = [...replacement.targetBoneNameHashes]
    targetInfo.writeTypeTreeObject(sourceTree)
}

function replaceRenderer(manager, replacement) {
    const gameObjectPathId = BigInt(replacement.targetRendererGameObjectPathId)
    const gameObjectInfo = manager.getObjectInfoByPathId(gameObjectPathId)
    if (gameObjectInfo?.className !== 'GameObject') {
        throw new Error(`Unity renderer replacement GameObject differs: ${gameObjectPathId}`)
    }
    const gameObjectTree = gameObjectInfo.readTypeTreeObject()
    const components = gameObjectTree.m_Component
    const rendererPointer = components?.[replacement.targetRendererComponentSlotIndex]?.component
    const rendererPathId = requireLocalPointer(rendererPointer, 'renderer component')
    const rendererInfo = manager.getObjectInfoByPathId(rendererPathId)
    if (rendererInfo?.className !== 'SkinnedMeshRenderer') {
        throw new Error(`Unity renderer replacement component differs: ${rendererPathId}`)
    }
    const rendererTree = rendererInfo.readTypeTreeObject()
    if (!Array.isArray(rendererTree.m_Bones) || rendererTree.m_Bones.length !== replacement.expectedTargetBoneCount) {
        throw new Error(`Unity renderer replacement bone count differs: ${rendererPathId}`)
    }
    const meshPointer = requirePointer(rendererTree.m_Mesh, 'renderer Mesh')
    if (meshPointer.pathId !== BigInt(replacement.targetMeshPathId)) {
        throw new Error(`Unity renderer replacement Mesh differs: ${rendererPathId}`)
    }
    requirePointer(rendererTree.m_RootBone, 'renderer root bone')
    rendererTree.m_Bones = replacement.targetBones.map(serializedPointer)
    rendererTree.m_RootBone = serializedPointer(replacement.targetRootBone)
    rendererInfo.writeTypeTreeObject(rendererTree)

    const transformInfos = components.flatMap(({ component }) => {
        const pointer = requirePointer(component, 'GameObject component')
        if (pointer.fileId !== 0) return []
        const info = manager.getObjectInfoByPathId(pointer.pathId)
        return info?.className === 'Transform' ? [info] : []
    })
    if (transformInfos.length !== 1) {
        throw new Error(`Unity renderer replacement Transform differs: ${gameObjectPathId}`)
    }
    const transformTree = transformInfos[0].readTypeTreeObject()
    transformTree.m_LocalPosition = { ...replacement.targetLocalTransform.localPosition }
    transformTree.m_LocalRotation = { ...replacement.targetLocalTransform.localRotation }
    transformTree.m_LocalScale = { ...replacement.targetLocalTransform.localScale }
    transformInfos[0].writeTypeTreeObject(transformTree)
}

function replaceBindPoses(bindPoses, replacements) {
    const fields = Array.from({ length: 16 }, (_, index) => `e${Math.floor(index / 4)}${index % 4}`)
    bindPoses.forEach((matrix, matrixIndex) => {
        if (!matrix || typeof matrix !== 'object' || fields.some((field) => typeof matrix[field] !== 'number')) {
            throw new Error(`Unity Mesh replacement bind pose is invalid: ${matrixIndex}`)
        }
        fields.forEach((field, valueIndex) => {
            matrix[field] = replacements[matrixIndex][valueIndex]
        })
    })
}

function serializedPointer(pointer) {
    return { m_FileID: pointer.fileId, m_PathID: BigInt(pointer.pathId) }
}

function requireLocalPointer(pointer, label) {
    const parsed = requirePointer(pointer, label)
    if (parsed.fileId !== 0) throw new Error(`Unity ${label} must be local`)
    return parsed.pathId
}

function requirePointer(pointer, label) {
    if (!pointer || typeof pointer !== 'object' || !Number.isSafeInteger(pointer.m_FileID) || pointer.m_FileID < 0) {
        throw new Error(`Unity ${label} PPtr is invalid`)
    }
    const pathId = parsePathIdValue(pointer.m_PathID)
    return { fileId: pointer.m_FileID, pathId }
}

function validateReplacement(value) {
    if (!value || typeof value !== 'object') throw new TypeError('Unity Mesh replacement is invalid')
    for (const field of ['targetSourceName', 'targetMeshPathId', 'targetRendererSourceName', 'targetRendererGameObjectPathId', 'sourceName', 'sourceMeshPathId']) {
        if (typeof value[field] !== 'string' || value[field].length === 0) {
            throw new TypeError(`Unity Mesh replacement ${field} is required`)
        }
    }
    for (const field of ['targetMeshPathId', 'targetRendererGameObjectPathId', 'sourceMeshPathId']) parsePathId(value[field], field)
    if (!Number.isSafeInteger(value.targetRendererComponentSlotIndex) || value.targetRendererComponentSlotIndex < 0) {
        throw new TypeError('Unity Mesh replacement renderer component slot is invalid')
    }
    if (!Number.isSafeInteger(value.expectedTargetBoneCount) || value.expectedTargetBoneCount <= 0) {
        throw new TypeError('Unity Mesh replacement target bone count is invalid')
    }
    validateTransform(value.targetLocalTransform)
    validateInputPointer(value.targetRootBone, 'root bone')
    if (!Array.isArray(value.targetBones) || value.targetBones.length === 0) {
        throw new TypeError('Unity Mesh replacement target bones are required')
    }
    value.targetBones.forEach((pointer) => validateInputPointer(pointer, 'bone'))
    if (!value.targetBones.some((pointer) => pointer.fileId === value.targetRootBone.fileId && pointer.pathId === value.targetRootBone.pathId)) {
        throw new TypeError('Unity Mesh replacement root bone is absent from bones')
    }
    if (
        !Array.isArray(value.targetBoneNameHashes) ||
        value.targetBoneNameHashes.length !== value.targetBones.length ||
        value.targetBoneNameHashes.some((hash) => !Number.isSafeInteger(hash) || hash < 0 || hash > 0xffff_ffff)
    ) {
        throw new TypeError('Unity Mesh replacement bone hashes differ')
    }
    if (
        !Array.isArray(value.targetBindPoses) ||
        value.targetBindPoses.length !== value.targetBones.length ||
        value.targetBindPoses.some((matrix) => !Array.isArray(matrix) || matrix.length !== 16 || matrix.some((number) => typeof number !== 'number' || !Number.isFinite(number)))
    ) {
        throw new TypeError('Unity Mesh replacement bind poses differ')
    }
}

function validateTransform(transform) {
    for (const [field, keys] of [['localPosition', ['x', 'y', 'z']], ['localRotation', ['x', 'y', 'z', 'w']], ['localScale', ['x', 'y', 'z']]]) {
        const value = transform?.[field]
        if (!value || typeof value !== 'object' || Object.keys(value).length !== keys.length || keys.some((key) => typeof value[key] !== 'number' || !Number.isFinite(value[key]))) {
            throw new TypeError(`Unity Mesh replacement ${field} is invalid`)
        }
    }
}

function validateInputPointer(pointer, label) {
    if (!pointer || typeof pointer !== 'object' || !Number.isSafeInteger(pointer.fileId) || pointer.fileId < 0) {
        throw new TypeError(`Unity Mesh replacement ${label} is invalid`)
    }
    if (parsePathId(pointer.pathId, label) === 0n) {
        throw new TypeError(`Unity Mesh replacement ${label} must not be null`)
    }
}

function parsePathId(value, label) {
    if (typeof value !== 'string' || !/^-?(?:0|[1-9]\d*)$/u.test(value)) {
        throw new TypeError(`Unity Mesh replacement ${label} PathID is invalid`)
    }
    return BigInt(value)
}

function parsePathIdValue(value) {
    if (typeof value === 'bigint') return value
    if (typeof value === 'string' && /^-?(?:0|[1-9]\d*)$/u.test(value)) return BigInt(value)
    throw new Error('Unity PPtr PathID is invalid')
}
