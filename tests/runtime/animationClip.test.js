import { expect, test } from 'bun:test'
import { projectUnityRuntimeAnimationClip } from '../../runtime/projectUnityRuntimeAnimationClip.js'
import { unityAnimationClipObjectTypeTree } from '../../runtime/animationClip/unityAnimationClipObjectTypeTree.js'

const vector3 = () => ({ x: 0, y: 0, z: 0 })
const vector4 = () => ({ x: 0, y: 0, z: 0, w: 1 })
const transform = () => ({ t: vector3(), q: vector4(), s: { x: 1, y: 1, z: 1 } })
const pptr = () => ({ m_FileID: 0, m_PathID: 0n })
const handPose = () => ({
    m_GrabX: transform(),
    m_DoFArray: [],
    m_Override: 0,
    m_CloseOpen: 0,
    m_InOut: 0,
    m_Grab: 0,
})

function animationClipTypeTree() {
    return {
        m_Name: 'motion',
        m_Legacy: false,
        m_Compressed: false,
        m_UseHighQualityCurve: true,
        m_RotationCurves: [],
        m_CompressedRotationCurves: [],
        m_EulerCurves: [],
        m_PositionCurves: [],
        m_ScaleCurves: [],
        m_FloatCurves: [],
        m_PPtrCurves: [],
        m_SampleRate: 30,
        m_WrapMode: 0,
        m_Bounds: { m_Center: vector3(), m_Extent: vector3() },
        m_MuscleClipSize: 128,
        m_MuscleClip: {
            m_DeltaPose: {
                m_RootX: transform(),
                m_LookAtPosition: vector3(),
                m_LookAtWeight: vector4(),
                m_GoalArray: [],
                m_LeftHandPose: handPose(),
                m_RightHandPose: handPose(),
                m_DoFArray: [0.25],
                m_TDoFArray: [],
            },
            m_StartX: transform(),
            m_StopX: transform(),
            m_LeftFootStartX: transform(),
            m_RightFootStartX: transform(),
            m_AverageSpeed: vector3(),
            m_Clip: {
                data: {
                    m_StreamedClip: {
                        data: [1, 2],
                        curveCount: 1,
                        discreteCurveCount: 0,
                    },
                    m_DenseClip: {
                        m_FrameCount: 1,
                        m_CurveCount: 1,
                        m_SampleRate: 30,
                        m_BeginTime: 0,
                        m_SampleArray: [0.5],
                    },
                    m_ConstantClip: { data: [0.75] },
                },
            },
            m_StartTime: 0,
            m_StopTime: 1,
            m_OrientationOffsetY: 0,
            m_Level: 0,
            m_CycleOffset: 0,
            m_AverageAngularSpeed: 0,
            m_IndexArray: [0, 1, 2],
            m_ValueArrayDelta: [{ m_Start: 0, m_Stop: 1 }],
            m_ValueArrayReferencePose: [0.125],
            m_Mirror: false,
            m_LoopTime: true,
            m_LoopBlend: false,
            m_LoopBlendOrientation: false,
            m_LoopBlendPositionY: false,
            m_LoopBlendPositionXZ: false,
            m_StartAtOrigin: false,
            m_KeepOriginalOrientation: true,
            m_KeepOriginalPositionY: true,
            m_KeepOriginalPositionXZ: true,
            m_HeightFromFeet: false,
        },
        m_ClipBindingConstant: {
            genericBindings: [{
                path: 1,
                attribute: 2,
                script: pptr(),
                typeID: 4,
                customType: 0,
                isPPtrCurve: 0,
                isIntCurve: 0,
                isSerializeReferenceCurve: 0,
            }],
            pptrCurveMapping: [],
        },
        m_HasGenericRootTransform: false,
        m_HasMotionFloatCurves: false,
        m_Events: [],
    }
}

function animationClipObject(tree) {
    const classPPtr = (value) => ({ fileID: value.m_FileID, pathID: value.m_PathID })
    const classTransform = (value) => ({ t: value.t, q: value.q, s: value.s })
    const classHandPose = (value) => ({
        grabX: classTransform(value.m_GrabX),
        doFArray: value.m_DoFArray,
        override: value.m_Override,
        closeOpen: value.m_CloseOpen,
        inOut: value.m_InOut,
        grab: value.m_Grab,
    })
    const muscle = tree.m_MuscleClip
    const words = muscle.m_Clip.data.m_StreamedClip.data
    const streamedBytes = new Uint8Array(words.length * 4)
    const streamedView = new DataView(streamedBytes.buffer)
    words.forEach((word, index) => streamedView.setUint32(index * 4, word, true))
    return {
        name: tree.m_Name,
        legacy: tree.m_Legacy,
        compressed: tree.m_Compressed,
        useHighQualityCurve: tree.m_UseHighQualityCurve,
        rotationCurves: [],
        compressedRotationCurves: [],
        eulerCurves: [],
        positionCurves: [],
        scaleCurves: [],
        floatCurves: [],
        pptrCurves: [],
        sampleRate: tree.m_SampleRate,
        wrapMode: tree.m_WrapMode,
        bounds: { center: tree.m_Bounds.m_Center, extent: tree.m_Bounds.m_Extent },
        muscleClipSize: tree.m_MuscleClipSize,
        muscleClip: {
            deltaPose: {
                rootX: classTransform(muscle.m_DeltaPose.m_RootX),
                lookAtPosition: muscle.m_DeltaPose.m_LookAtPosition,
                lookAtWeight: muscle.m_DeltaPose.m_LookAtWeight,
                goals: [],
                leftHandPose: classHandPose(muscle.m_DeltaPose.m_LeftHandPose),
                rightHandPose: classHandPose(muscle.m_DeltaPose.m_RightHandPose),
                doFArray: muscle.m_DeltaPose.m_DoFArray,
                tDoFArray: muscle.m_DeltaPose.m_TDoFArray,
            },
            startX: classTransform(muscle.m_StartX),
            stopX: classTransform(muscle.m_StopX),
            leftFootStartX: classTransform(muscle.m_LeftFootStartX),
            rightFootStartX: classTransform(muscle.m_RightFootStartX),
            averageSpeed: muscle.m_AverageSpeed,
            clip: {
                streamedClip: {
                    data: { data: streamedBytes, endian: 'little' },
                    curveCount: muscle.m_Clip.data.m_StreamedClip.curveCount,
                    discreteCurveCount: muscle.m_Clip.data.m_StreamedClip.discreteCurveCount,
                },
                denseClip: {
                    frameCount: muscle.m_Clip.data.m_DenseClip.m_FrameCount,
                    curveCount: muscle.m_Clip.data.m_DenseClip.m_CurveCount,
                    sampleRate: muscle.m_Clip.data.m_DenseClip.m_SampleRate,
                    beginTime: muscle.m_Clip.data.m_DenseClip.m_BeginTime,
                    samples: muscle.m_Clip.data.m_DenseClip.m_SampleArray,
                },
                constantClip: { data: muscle.m_Clip.data.m_ConstantClip.data },
            },
            startTime: muscle.m_StartTime,
            stopTime: muscle.m_StopTime,
            orientationOffsetY: muscle.m_OrientationOffsetY,
            level: muscle.m_Level,
            cycleOffset: muscle.m_CycleOffset,
            averageAngularSpeed: muscle.m_AverageAngularSpeed,
            indexArray: muscle.m_IndexArray,
            valueDeltas: muscle.m_ValueArrayDelta.map((value) => ({
                start: value.m_Start,
                stop: value.m_Stop,
            })),
            valueReferencePoses: muscle.m_ValueArrayReferencePose,
            mirror: muscle.m_Mirror,
            loopTime: muscle.m_LoopTime,
            loopBlend: muscle.m_LoopBlend,
            loopBlendOrientation: muscle.m_LoopBlendOrientation,
            loopBlendPositionY: muscle.m_LoopBlendPositionY,
            loopBlendPositionXZ: muscle.m_LoopBlendPositionXZ,
            startAtOrigin: muscle.m_StartAtOrigin,
            keepOriginalOrientation: muscle.m_KeepOriginalOrientation,
            keepOriginalPositionY: muscle.m_KeepOriginalPositionY,
            keepOriginalPositionXZ: muscle.m_KeepOriginalPositionXZ,
            heightFromFeet: muscle.m_HeightFromFeet,
        },
        clipBindingConstant: {
            genericBindings: tree.m_ClipBindingConstant.genericBindings.map((binding) => ({
                ...binding,
                script: classPPtr(binding.script),
            })),
            pptrCurveMapping: [],
        },
        hasGenericRootTransform: tree.m_HasGenericRootTransform,
        hasMotionFloatCurves: tree.m_HasMotionFloatCurves,
        events: [],
    }
}

test('AnimationClipの3形式をtyped arrayへ直接投影する', () => {
    const clip = projectUnityRuntimeAnimationClip(animationClipTypeTree(), {
        id: 'CAB-motion:1',
        sourceName: 'mot_00_41000',
        serializedFileName: 'CAB-motion',
        pathId: '1',
    })

    expect(clip.name).toBe('motion')
    expect(clip.muscleClip.clip.streamedClip.rawWords).toEqual(new Uint32Array([1, 2]))
    expect(clip.muscleClip.clip.denseClip.samples).toEqual(new Float32Array([0.5]))
    expect(clip.muscleClip.clip.constantClip.values).toEqual(new Float32Array([0.75]))
    expect(clip.clipBindingConstant.genericBindings).toEqual([
        {
            path: 1,
            attribute: 2,
            script: { fileId: 0, pathId: '0' },
            typeId: 4,
            customType: 0,
            isPPtrCurve: 0,
            isIntCurve: 0,
            isSerializeReferenceCurve: 0,
        },
    ])
})

test('AnimationClipの未定義fieldを受理しない', () => {
    const tree = animationClipTypeTree()
    tree.m_Unknown = true
    expect(() =>
        projectUnityRuntimeAnimationClip(tree, {
            id: 'CAB-motion:1',
            sourceName: 'mot_00_41000',
            serializedFileName: 'CAB-motion',
            pathId: '1',
        }),
    ).toThrow('Unity AnimationClip fields differ')
})

test('TypeTreeなしのclass parser結果を同じruntime AnimationClipへ投影する', () => {
    const tree = animationClipTypeTree()
    expect(unityAnimationClipObjectTypeTree(animationClipObject(tree))).toEqual(tree)
})
