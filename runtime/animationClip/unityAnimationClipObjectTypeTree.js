function pptr(pointer) {
    return { m_FileID: pointer.fileID, m_PathID: pointer.pathID }
}

function animationKeyframe(keyframe) {
    return {
        time: keyframe.time,
        value: keyframe.value,
        inSlope: keyframe.inSlope,
        outSlope: keyframe.outSlope,
        weightedMode: keyframe.weightedMode,
        inWeight: keyframe.inWeight,
        outWeight: keyframe.outWeight,
    }
}

function animationCurve(curve) {
    return {
        m_Curve: curve.curve.map(animationKeyframe),
        m_PreInfinity: curve.preInfinity,
        m_PostInfinity: curve.postInfinity,
        m_RotationOrder: curve.rotationOrder,
    }
}

function objectCurve(curve) {
    return { curve: animationCurve(curve.curve), path: curve.path }
}

function packedInt(vector) {
    return {
        m_NumItems: vector.length,
        m_Data: [...vector.data],
        m_BitSize: vector.bitSize,
    }
}

function packedQuaternion(vector) {
    return { m_NumItems: vector.length, m_Data: [...vector.data] }
}

function packedFloat(vector) {
    return {
        m_NumItems: vector.length,
        m_Range: vector.range,
        m_Start: vector.start,
        m_Data: [...vector.data],
        m_BitSize: vector.bitSize,
    }
}

function transform(value) {
    return { t: value.t, q: value.q, s: value.s }
}

function handPose(value) {
    return {
        m_GrabX: transform(value.grabX),
        m_DoFArray: value.doFArray,
        m_Override: value.override,
        m_CloseOpen: value.closeOpen,
        m_InOut: value.inOut,
        m_Grab: value.grab,
    }
}

function humanGoal(value) {
    return {
        m_X: transform(value.x),
        m_WeightT: value.weightT,
        m_WeightR: value.weightR,
        m_HintT: value.hintT,
        m_HintWeightT: value.hintWeightT,
    }
}

function humanPose(value) {
    return {
        m_RootX: transform(value.rootX),
        m_LookAtPosition: value.lookAtPosition,
        m_LookAtWeight: value.lookAtWeight,
        m_GoalArray: value.goals.map(humanGoal),
        m_LeftHandPose: handPose(value.leftHandPose),
        m_RightHandPose: handPose(value.rightHandPose),
        m_DoFArray: value.doFArray,
        m_TDoFArray: value.tDoFArray,
    }
}

function streamedWords(streamedClip) {
    const bytes = streamedClip.data.data
    if (bytes.byteLength % 4 !== 0) {
        throw new Error('AnimationClip streamed data is not uint32-aligned')
    }
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const words = new Array(bytes.byteLength / 4)
    const littleEndian = streamedClip.data.endian === 'little'
    for (let index = 0; index < words.length; index++) {
        words[index] = view.getUint32(index * 4, littleEndian)
    }
    return words
}

function muscleClip(value) {
    return {
        m_DeltaPose: humanPose(value.deltaPose),
        m_StartX: transform(value.startX),
        m_StopX: transform(value.stopX),
        m_LeftFootStartX: transform(value.leftFootStartX),
        m_RightFootStartX: transform(value.rightFootStartX),
        m_AverageSpeed: value.averageSpeed,
        m_Clip: {
            data: {
                m_StreamedClip: {
                    data: streamedWords(value.clip.streamedClip),
                    curveCount: value.clip.streamedClip.curveCount,
                    discreteCurveCount: value.clip.streamedClip.discreteCurveCount,
                },
                m_DenseClip: {
                    m_FrameCount: value.clip.denseClip.frameCount,
                    m_CurveCount: value.clip.denseClip.curveCount,
                    m_SampleRate: value.clip.denseClip.sampleRate,
                    m_BeginTime: value.clip.denseClip.beginTime,
                    m_SampleArray: value.clip.denseClip.samples,
                },
                m_ConstantClip: { data: value.clip.constantClip.data },
            },
        },
        m_StartTime: value.startTime,
        m_StopTime: value.stopTime,
        m_OrientationOffsetY: value.orientationOffsetY,
        m_Level: value.level,
        m_CycleOffset: value.cycleOffset,
        m_AverageAngularSpeed: value.averageAngularSpeed,
        m_IndexArray: value.indexArray,
        m_ValueArrayDelta: value.valueDeltas.map((delta) => ({
            m_Start: delta.start,
            m_Stop: delta.stop,
        })),
        m_ValueArrayReferencePose: value.valueReferencePoses,
        m_Mirror: value.mirror,
        m_LoopTime: value.loopTime,
        m_LoopBlend: value.loopBlend,
        m_LoopBlendOrientation: value.loopBlendOrientation,
        m_LoopBlendPositionY: value.loopBlendPositionY,
        m_LoopBlendPositionXZ: value.loopBlendPositionXZ,
        m_StartAtOrigin: value.startAtOrigin,
        m_KeepOriginalOrientation: value.keepOriginalOrientation,
        m_KeepOriginalPositionY: value.keepOriginalPositionY,
        m_KeepOriginalPositionXZ: value.keepOriginalPositionXZ,
        m_HeightFromFeet: value.heightFromFeet,
    }
}

export function unityAnimationClipObjectTypeTree(clip) {
    return {
        m_Name: clip.name,
        m_Legacy: clip.legacy,
        m_Compressed: clip.compressed,
        m_UseHighQualityCurve: clip.useHighQualityCurve,
        m_RotationCurves: clip.rotationCurves.map(objectCurve),
        m_CompressedRotationCurves: clip.compressedRotationCurves.map((curve) => ({
            m_Path: curve.path,
            m_Times: packedInt(curve.times),
            m_Values: packedQuaternion(curve.values),
            m_Slopes: packedFloat(curve.slopes),
            m_PreInfinity: curve.preInfinity,
            m_PostInfinity: curve.postInfinity,
        })),
        m_EulerCurves: clip.eulerCurves.map(objectCurve),
        m_PositionCurves: clip.positionCurves.map(objectCurve),
        m_ScaleCurves: clip.scaleCurves.map(objectCurve),
        m_FloatCurves: clip.floatCurves.map((curve) => ({
            curve: animationCurve(curve.curve),
            attribute: curve.attribute,
            path: curve.path,
            classID: curve.classID,
            script: pptr(curve.script),
            flags: curve.flags,
        })),
        m_PPtrCurves: clip.pptrCurves.map((curve) => ({
            curve: curve.curve.map((keyframe) => ({
                time: keyframe.time,
                value: pptr(keyframe.value),
            })),
            attribute: curve.attribute,
            path: curve.path,
            classID: curve.classID,
            script: pptr(curve.script),
            flags: curve.flags,
        })),
        m_SampleRate: clip.sampleRate,
        m_WrapMode: clip.wrapMode,
        m_Bounds: { m_Center: clip.bounds.center, m_Extent: clip.bounds.extent },
        m_MuscleClipSize: clip.muscleClipSize,
        m_MuscleClip: muscleClip(clip.muscleClip),
        m_ClipBindingConstant: {
            genericBindings: clip.clipBindingConstant.genericBindings.map((binding) => ({
                path: binding.path,
                attribute: binding.attribute,
                script: pptr(binding.script),
                typeID: binding.typeID,
                customType: binding.customType,
                isPPtrCurve: binding.isPPtrCurve,
                isIntCurve: binding.isIntCurve,
                isSerializeReferenceCurve: binding.isSerializeReferenceCurve,
            })),
            pptrCurveMapping: clip.clipBindingConstant.pptrCurveMapping.map(pptr),
        },
        m_HasGenericRootTransform: clip.hasGenericRootTransform,
        m_HasMotionFloatCurves: clip.hasMotionFloatCurves,
        m_Events: clip.events.map((event) => ({
            time: event.time,
            functionName: event.functionName,
            data: event.data,
            objectReferenceParameter: pptr(event.objectReferenceParameter),
            floatParameter: event.floatParameter,
            intParameter: event.intParameter,
            messageOptions: event.messageOptions,
        })),
    }
}
