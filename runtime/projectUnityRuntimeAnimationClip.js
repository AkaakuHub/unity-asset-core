import {
    projectCompressedRotationCurves,
    projectFloatCurves,
    projectPPtrCurves,
    projectQuaternionCurves,
    projectVector3Curves,
} from './animationClip/projectUnityAnimationCurves.js'
import { projectUnityAnimationMuscleClip } from './animationClip/projectUnityAnimationMuscleClip.js'
import {
    projectPPtr,
    projectVector3,
    requiredArray,
    requiredObject,
} from './animationClip/projectUnityAnimationValues.js'

function projectClipBindingConstant(value) {
    const bindings = requiredObject(
        value,
        ['genericBindings', 'pptrCurveMapping'],
        'AnimationClip binding constant',
    )
    return {
        genericBindings: requiredArray(bindings.genericBindings, 'AnimationClip generic bindings').map((entry) => {
            const binding = requiredObject(entry, [
                'path',
                'attribute',
                'script',
                'typeID',
                'customType',
                'isPPtrCurve',
                'isIntCurve',
                'isSerializeReferenceCurve',
            ], 'AnimationClip generic binding')
            return {
                path: binding.path,
                attribute: binding.attribute,
                script: projectPPtr(binding.script, 'AnimationClip generic binding script'),
                typeId: binding.typeID,
                customType: binding.customType,
                isPPtrCurve: binding.isPPtrCurve,
                isIntCurve: binding.isIntCurve,
                isSerializeReferenceCurve: binding.isSerializeReferenceCurve,
            }
        }),
        pPtrCurveMapping: requiredArray(bindings.pptrCurveMapping, 'AnimationClip PPtr curve mapping').map(
            (entry) => projectPPtr(entry, 'AnimationClip PPtr curve mapping'),
        ),
    }
}

function projectEvents(value) {
    return requiredArray(value, 'AnimationClip events').map((entry) => {
        const event = requiredObject(entry, [
            'time',
            'functionName',
            'data',
            'objectReferenceParameter',
            'floatParameter',
            'intParameter',
            'messageOptions',
        ], 'AnimationClip event')
        return {
            time: event.time,
            functionName: event.functionName,
            data: event.data,
            objectReferenceParameter: projectPPtr(
                event.objectReferenceParameter,
                'AnimationClip event object reference',
            ),
            floatParameter: event.floatParameter,
            intParameter: event.intParameter,
            messageOptions: event.messageOptions,
        }
    })
}

export function projectUnityRuntimeAnimationClip(typeTree, identity) {
    const clip = requiredObject(typeTree, [
        'm_Name',
        'm_Legacy',
        'm_Compressed',
        'm_UseHighQualityCurve',
        'm_RotationCurves',
        'm_CompressedRotationCurves',
        'm_EulerCurves',
        'm_PositionCurves',
        'm_ScaleCurves',
        'm_FloatCurves',
        'm_PPtrCurves',
        'm_SampleRate',
        'm_WrapMode',
        'm_Bounds',
        'm_MuscleClipSize',
        'm_MuscleClip',
        'm_ClipBindingConstant',
        'm_HasGenericRootTransform',
        'm_HasMotionFloatCurves',
        'm_Events',
    ], 'AnimationClip')
    const bounds = requiredObject(clip.m_Bounds, ['m_Center', 'm_Extent'], 'AnimationClip bounds')
    return {
        ...identity,
        name: clip.m_Name,
        legacy: clip.m_Legacy,
        compressed: clip.m_Compressed,
        useHighQualityCurve: clip.m_UseHighQualityCurve,
        rotationCurves: projectQuaternionCurves(clip.m_RotationCurves),
        compressedRotationCurves: projectCompressedRotationCurves(clip.m_CompressedRotationCurves),
        eulerCurves: projectVector3Curves(clip.m_EulerCurves, 'Euler curves'),
        positionCurves: projectVector3Curves(clip.m_PositionCurves, 'position curves'),
        scaleCurves: projectVector3Curves(clip.m_ScaleCurves, 'scale curves'),
        floatCurves: projectFloatCurves(clip.m_FloatCurves),
        pPtrCurves: projectPPtrCurves(clip.m_PPtrCurves),
        sampleRate: clip.m_SampleRate,
        wrapMode: clip.m_WrapMode,
        bounds: {
            center: projectVector3(bounds.m_Center, 'AnimationClip bounds center'),
            extent: projectVector3(bounds.m_Extent, 'AnimationClip bounds extent'),
        },
        muscleClipSize: clip.m_MuscleClipSize,
        muscleClip: projectUnityAnimationMuscleClip(clip.m_MuscleClip),
        clipBindingConstant: projectClipBindingConstant(clip.m_ClipBindingConstant),
        hasGenericRootTransform: clip.m_HasGenericRootTransform,
        hasMotionFloatCurves: clip.m_HasMotionFloatCurves,
        events: projectEvents(clip.m_Events),
    }
}
