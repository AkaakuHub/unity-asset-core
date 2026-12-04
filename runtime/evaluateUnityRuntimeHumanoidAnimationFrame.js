import { evaluateUnityRuntimeAnimationClipScalars } from './evaluateUnityRuntimeAnimationClipScalars.js'

import {
    bodyPositionStart,
    bodyRotationStart,
    goalStarts,
    humanoidCurveIndex,
    muscleStart,
    muscleCount,
} from './humanoidAnimationBindings.js'

export function evaluateUnityRuntimeHumanoidAnimationFrame(clip, timeSeconds) {
    const scalars = evaluateUnityRuntimeAnimationClipScalars(clip, timeSeconds)
    return humanoidFrame(clip, (index) => scalars.get(index))
}

export function decodeUnityRuntimeHumanoidAnimationScalars(clip, scalars) {
    if (scalars.length !== clip.clipBindingConstant.genericBindings.length) {
        throw new Error('Humanoid AnimationClip scalar count differs from bindings')
    }
    return humanoidFrame(clip, (index) => scalars[index])
}

function humanoidFrame(clip, read) {
    const value = (semanticIndex) => humanoidScalar(clip, read, semanticIndex)
    return {
        bodyPosition: vector3(value, bodyPositionStart),
        bodyRotation: quaternion(value, bodyRotationStart),
        goals: {
            leftFoot: goal(value, goalStarts[0]),
            rightFoot: goal(value, goalStarts[1]),
            leftHand: goal(value, goalStarts[2]),
            rightHand: goal(value, goalStarts[3]),
        },
        muscles: Float32Array.from(
            { length: muscleCount },
            (_, index) => value(muscleStart + index),
        ),
    }
}

function humanoidScalar(clip, read, semanticIndex) {
    const curveIndex = humanoidCurveIndex(clip, semanticIndex)
    const value = read(curveIndex)
    if (value === undefined || !Number.isFinite(value)) {
        throw new Error(`Humanoid AnimationClip scalar is absent: ${semanticIndex}`)
    }
    return value
}

function vector3(value, start) {
    return { x: value(start), y: value(start + 1), z: value(start + 2) }
}

function quaternion(value, start) {
    return {
        x: value(start),
        y: value(start + 1),
        z: value(start + 2),
        w: value(start + 3),
    }
}

function goal(value, start) {
    return {
        position: vector3(value, start),
        rotation: quaternion(value, start + 3),
    }
}
