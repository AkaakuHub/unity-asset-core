import {
    bodyPositionStart,
    humanoidCurveIndex,
    humanoidScalarCount,
    muscleCount,
} from './humanoidAnimationBindings.js'

export function createUnityRuntimeHumanoidAnimationFrameEncoder(clip) {
    if (clip.clipBindingConstant.genericBindings.length !== humanoidScalarCount) {
        throw new Error('Humanoid AnimationClip must contain exactly 130 scalar bindings')
    }
    const indices = Array.from(
        { length: humanoidScalarCount },
        (_, index) => humanoidCurveIndex(clip, bodyPositionStart + index),
    )
    if (new Set(indices).size !== humanoidScalarCount) {
        throw new Error('Humanoid AnimationClip scalar bindings must be unique')
    }
    return (frame) => {
        if (frame.muscles.length !== muscleCount) {
            throw new Error('Humanoid AnimationClip frame must contain exactly 95 muscles')
        }
        const semanticValues = [
            ...vector(frame.bodyPosition),
            ...quaternion(frame.bodyRotation),
            ...goal(frame.goals.leftFoot),
            ...goal(frame.goals.rightFoot),
            ...goal(frame.goals.leftHand),
            ...goal(frame.goals.rightHand),
            ...frame.muscles,
        ]
        const values = new Array(humanoidScalarCount)
        for (const [semanticIndex, curveIndex] of indices.entries()) {
            const value = Math.fround(semanticValues[semanticIndex])
            if (!Number.isFinite(value)) {
                throw new Error(`Humanoid AnimationClip scalar exceeds Float32: ${bodyPositionStart + semanticIndex}`)
            }
            values[curveIndex] = value
        }
        return values
    }
}

function vector(value) {
    return [value.x, value.y, value.z]
}

function quaternion(value) {
    return [...vector(value), value.w]
}

function goal(value) {
    return [...vector(value.position), ...quaternion(value.rotation)]
}
