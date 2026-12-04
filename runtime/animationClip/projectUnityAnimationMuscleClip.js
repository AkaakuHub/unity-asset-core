import {
    projectTransform,
    projectVector3,
    projectVector4,
    requiredArray,
    requiredObject,
} from './projectUnityAnimationValues.js'

function projectHandPose(value, label) {
    const pose = requiredObject(
        value,
        ['m_GrabX', 'm_DoFArray', 'm_Override', 'm_CloseOpen', 'm_InOut', 'm_Grab'],
        label,
    )
    return {
        grabX: projectTransform(pose.m_GrabX, `${label} grab transform`),
        dofArray: Float32Array.from(requiredArray(pose.m_DoFArray, `${label} DoF values`)),
        override: pose.m_Override,
        closeOpen: pose.m_CloseOpen,
        inOut: pose.m_InOut,
        grab: pose.m_Grab,
    }
}

function projectHumanGoal(value) {
    const goal = requiredObject(
        value,
        ['m_X', 'm_WeightT', 'm_WeightR', 'm_HintT', 'm_HintWeightT'],
        'human goal',
    )
    return {
        transform: projectTransform(goal.m_X, 'human goal transform'),
        translationWeight: goal.m_WeightT,
        rotationWeight: goal.m_WeightR,
        hintTranslation: projectVector3(goal.m_HintT, 'human goal hint translation'),
        hintTranslationWeight: goal.m_HintWeightT,
    }
}

function projectDeltaPose(value) {
    const pose = requiredObject(value, [
        'm_RootX',
        'm_LookAtPosition',
        'm_LookAtWeight',
        'm_GoalArray',
        'm_LeftHandPose',
        'm_RightHandPose',
        'm_DoFArray',
        'm_TDoFArray',
    ], 'DeltaPose')
    return {
        rootX: projectTransform(pose.m_RootX, 'DeltaPose root transform'),
        lookAtPosition: projectVector3(pose.m_LookAtPosition, 'look-at position'),
        lookAtWeightRaw: projectVector4(pose.m_LookAtWeight, 'raw look-at weight'),
        goalArray: requiredArray(pose.m_GoalArray, 'human goals').map(projectHumanGoal),
        leftHandPose: projectHandPose(pose.m_LeftHandPose, 'left hand pose'),
        rightHandPose: projectHandPose(pose.m_RightHandPose, 'right hand pose'),
        dofArray: Float32Array.from(requiredArray(pose.m_DoFArray, 'DeltaPose DoF values')),
        tDofArray: requiredArray(pose.m_TDoFArray, 'DeltaPose TDoF values').map((entry) =>
            projectVector3(entry, 'DeltaPose TDoF value'),
        ),
    }
}

function projectClipData(value) {
    const wrapper = requiredObject(value, ['data'], 'MuscleClip data wrapper')
    const data = requiredObject(
        wrapper.data,
        ['m_StreamedClip', 'm_DenseClip', 'm_ConstantClip'],
        'MuscleClip data',
    )
    const streamed = requiredObject(
        data.m_StreamedClip,
        ['data', 'curveCount', 'discreteCurveCount'],
        'streamed clip',
    )
    const dense = requiredObject(
        data.m_DenseClip,
        ['m_FrameCount', 'm_CurveCount', 'm_SampleRate', 'm_BeginTime', 'm_SampleArray'],
        'dense clip',
    )
    const constant = requiredObject(data.m_ConstantClip, ['data'], 'constant clip')
    return {
        streamedClip: {
            rawWords: Uint32Array.from(requiredArray(streamed.data, 'streamed clip raw words')),
            curveCount: streamed.curveCount,
            discreteCurveCount: streamed.discreteCurveCount,
        },
        denseClip: {
            frameCount: dense.m_FrameCount,
            curveCount: dense.m_CurveCount,
            sampleRate: dense.m_SampleRate,
            beginTime: dense.m_BeginTime,
            samples: Float32Array.from(requiredArray(dense.m_SampleArray, 'dense clip samples')),
        },
        constantClip: {
            values: Float32Array.from(requiredArray(constant.data, 'constant clip values')),
        },
    }
}

export function projectUnityAnimationMuscleClip(value) {
    const clip = requiredObject(value, [
        'm_DeltaPose',
        'm_StartX',
        'm_StopX',
        'm_LeftFootStartX',
        'm_RightFootStartX',
        'm_AverageSpeed',
        'm_Clip',
        'm_StartTime',
        'm_StopTime',
        'm_OrientationOffsetY',
        'm_Level',
        'm_CycleOffset',
        'm_AverageAngularSpeed',
        'm_IndexArray',
        'm_ValueArrayDelta',
        'm_ValueArrayReferencePose',
        'm_Mirror',
        'm_LoopTime',
        'm_LoopBlend',
        'm_LoopBlendOrientation',
        'm_LoopBlendPositionY',
        'm_LoopBlendPositionXZ',
        'm_StartAtOrigin',
        'm_KeepOriginalOrientation',
        'm_KeepOriginalPositionY',
        'm_KeepOriginalPositionXZ',
        'm_HeightFromFeet',
    ], 'MuscleClip')
    return {
        deltaPose: projectDeltaPose(clip.m_DeltaPose),
        startX: projectTransform(clip.m_StartX, 'MuscleClip start transform'),
        stopX: projectTransform(clip.m_StopX, 'MuscleClip stop transform'),
        leftFootStartX: projectTransform(clip.m_LeftFootStartX, 'MuscleClip left foot start transform'),
        rightFootStartX: projectTransform(clip.m_RightFootStartX, 'MuscleClip right foot start transform'),
        averageSpeed: projectVector3(clip.m_AverageSpeed, 'MuscleClip average speed'),
        clip: projectClipData(clip.m_Clip),
        startTime: clip.m_StartTime,
        stopTime: clip.m_StopTime,
        orientationOffsetY: clip.m_OrientationOffsetY,
        level: clip.m_Level,
        cycleOffset: clip.m_CycleOffset,
        averageAngularSpeed: clip.m_AverageAngularSpeed,
        indexArray: Int32Array.from(requiredArray(clip.m_IndexArray, 'MuscleClip indices')),
        valueDeltas: requiredArray(clip.m_ValueArrayDelta, 'MuscleClip deltas').map((entry) => {
            const delta = requiredObject(entry, ['m_Start', 'm_Stop'], 'MuscleClip value delta')
            return { start: delta.m_Start, stop: delta.m_Stop }
        }),
        valueArrayReferencePose: Float32Array.from(
            requiredArray(clip.m_ValueArrayReferencePose, 'MuscleClip reference pose'),
        ),
        mirror: clip.m_Mirror,
        loopTime: clip.m_LoopTime,
        loopBlend: clip.m_LoopBlend,
        loopBlendOrientation: clip.m_LoopBlendOrientation,
        loopBlendPositionY: clip.m_LoopBlendPositionY,
        loopBlendPositionXZ: clip.m_LoopBlendPositionXZ,
        startAtOrigin: clip.m_StartAtOrigin,
        keepOriginalOrientation: clip.m_KeepOriginalOrientation,
        keepOriginalPositionY: clip.m_KeepOriginalPositionY,
        keepOriginalPositionXZ: clip.m_KeepOriginalPositionXZ,
        heightFromFeet: clip.m_HeightFromFeet,
    }
}
