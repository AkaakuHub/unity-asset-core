import { unityCompiledHumanBodyPartNames } from './unityCompiledHumanBodyParts.js'

const unityLeftHandBoneNames = [
    'LeftThumbProximal',
    'LeftThumbIntermediate',
    'LeftThumbDistal',
    'LeftIndexProximal',
    'LeftIndexIntermediate',
    'LeftIndexDistal',
    'LeftMiddleProximal',
    'LeftMiddleIntermediate',
    'LeftMiddleDistal',
    'LeftRingProximal',
    'LeftRingIntermediate',
    'LeftRingDistal',
    'LeftLittleProximal',
    'LeftLittleIntermediate',
    'LeftLittleDistal',
]

const unityRightHandBoneNames = [
    'RightThumbProximal',
    'RightThumbIntermediate',
    'RightThumbDistal',
    'RightIndexProximal',
    'RightIndexIntermediate',
    'RightIndexDistal',
    'RightMiddleProximal',
    'RightMiddleIntermediate',
    'RightMiddleDistal',
    'RightRingProximal',
    'RightRingIntermediate',
    'RightRingDistal',
    'RightLittleProximal',
    'RightLittleIntermediate',
    'RightLittleDistal',
]

function tuple3(value) {
    return [value.x, value.y, value.z]
}

function tuple4(value) {
    return [value.x, value.y, value.z, value.w]
}

export function projectUnityHumanoidRig({
    animatorNodeId,
    animatorPath,
    avatarId,
    avatar,
    nodeIdByPath,
}) {
    const human = avatar.avatar.human
    const skeleton = human.skeleton
    if (human.humanBoneIndex.length !== unityCompiledHumanBodyPartNames.length) {
        throw new Error('Unity humanoid bone index count differs')
    }
    const tosPathById = new Map(avatar.tos.map(({ key, value }) => [key, value]))
    const indexedBones = [
        ...human.humanBoneIndex.map((skeletonIndex, humanBoneIndex) => ({
            humanName: unityCompiledHumanBodyPartNames[humanBoneIndex],
            skeletonIndex,
        })),
        ...human.leftHand.handBoneIndex.map((skeletonIndex, handBoneIndex) => ({
            humanName: unityLeftHandBoneNames[handBoneIndex],
            skeletonIndex,
        })),
        ...human.rightHand.handBoneIndex.map((skeletonIndex, handBoneIndex) => ({
            humanName: unityRightHandBoneNames[handBoneIndex],
            skeletonIndex,
        })),
    ]
    const bones = indexedBones.flatMap(({ humanName, skeletonIndex }, humanBoneIndex) => {
        if (skeletonIndex < 0) return []
        if (!humanName) {
            throw new Error(`Unity humanoid bone index is unsupported: ${humanBoneIndex}`)
        }
        const skeletonId = skeleton.id[skeletonIndex]
        const skeletonNode = skeleton.nodes[skeletonIndex]
        if (skeletonId === undefined || !skeletonNode) {
            throw new Error(`Unity humanoid skeleton entry is missing: ${humanName}`)
        }
        const tosPath = tosPathById.get(skeletonId)
        if (tosPath === undefined) {
            throw new Error(`Unity humanoid TOS path is missing: ${humanName}`)
        }
        const nodePath = tosPath.length === 0 ? animatorPath : `${animatorPath}/${tosPath}`
        const nodeId = nodeIdByPath.get(nodePath)
        if (nodeId === undefined) {
            throw new Error(`Unity humanoid scene node is missing: ${humanName}/${nodePath}`)
        }
        const axes = skeleton.axes[skeletonNode.axesID]
        if (!axes) {
            throw new Error(`Unity humanoid axes are missing: ${humanName}`)
        }
        return [{
            humanName,
            nodeId,
            preRotation: tuple4(axes.preQ),
            postRotation: tuple4(axes.postQ),
            sign: tuple3(axes.sgn),
        }]
    })
    if (human.humanBoneMass.length !== unityCompiledHumanBodyPartNames.length) {
        throw new Error('Unity humanoid bone mass count differs')
    }
    const compiledHumanBodyPartMasses = human.humanBoneMass.map((mass, bodyPartIndex) => {
        if (!Number.isFinite(mass) || mass < 0) {
            throw new Error(
                `Unity humanoid bone mass is invalid: ${unityCompiledHumanBodyPartNames[bodyPartIndex] ?? String(bodyPartIndex)}`,
            )
        }
        return mass
    })
    return {
        animatorNodeId,
        avatarId,
        rootNodeId: animatorNodeId,
        humanScale: human.scale,
        armTwist: human.armTwist,
        foreArmTwist: human.foreArmTwist,
        upperLegTwist: human.upperLegTwist,
        legTwist: human.legTwist,
        compiledHumanBodyPartMasses,
        bones,
    }
}
