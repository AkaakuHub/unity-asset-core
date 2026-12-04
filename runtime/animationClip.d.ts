import type { UnityRuntimePPtr } from '../index.js'

export type UnityRuntimeVector3 = Readonly<{ x: number; y: number; z: number }>
export type UnityRuntimeQuaternion = Readonly<{ x: number; y: number; z: number; w: number }>
export type UnityRuntimeAnimationTransform = Readonly<{
    translation: UnityRuntimeVector3
    rotation: UnityRuntimeQuaternion
    scale: UnityRuntimeVector3
}>

export type UnityRuntimeAnimationKeyframe<Value> = Readonly<{
    time: number
    value: Value
    inSlope: Value
    outSlope: Value
    weightedMode: number
    inWeight: Value
    outWeight: Value
}>

export type UnityRuntimeAnimationCurve<Value> = Readonly<{
    keyframes: readonly UnityRuntimeAnimationKeyframe<Value>[]
    preInfinity: number
    postInfinity: number
    rotationOrder: number
}>

export type UnityRuntimeAnimationObjectCurve<Value> = Readonly<{
    curve: UnityRuntimeAnimationCurve<Value>
    path: string
}>

export type UnityRuntimeAnimationClip = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    legacy: boolean
    compressed: boolean
    useHighQualityCurve: boolean
    rotationCurves: readonly UnityRuntimeAnimationObjectCurve<UnityRuntimeQuaternion>[]
    compressedRotationCurves: readonly Readonly<{
        path: string
        times: Readonly<{ numItems: number; data: Uint8Array; bitSize: number }>
        values: Readonly<{ numItems: number; data: Uint8Array }>
        slopes: Readonly<{
            numItems: number
            range: number
            start: number
            data: Uint8Array
            bitSize: number
        }>
        preInfinity: number
        postInfinity: number
    }>[]
    eulerCurves: readonly UnityRuntimeAnimationObjectCurve<UnityRuntimeVector3>[]
    positionCurves: readonly UnityRuntimeAnimationObjectCurve<UnityRuntimeVector3>[]
    scaleCurves: readonly UnityRuntimeAnimationObjectCurve<UnityRuntimeVector3>[]
    floatCurves: readonly Readonly<{
        curve: UnityRuntimeAnimationCurve<number>
        attribute: string
        path: string
        classId: number
        script: UnityRuntimePPtr
        scriptType?: string | null
        flags: number
    }>[]
    pPtrCurves: readonly Readonly<{
        curve: readonly Readonly<{ time: number; value: UnityRuntimePPtr }>[]
        attribute: string
        path: string
        classId: number
        script: UnityRuntimePPtr
        flags: number
    }>[]
    sampleRate: number
    wrapMode: number
    bounds: Readonly<{ center: UnityRuntimeVector3; extent: UnityRuntimeVector3 }>
    muscleClipSize: number
    muscleClip: Readonly<{
        deltaPose: Readonly<{
            rootX: UnityRuntimeAnimationTransform
            lookAtPosition: UnityRuntimeVector3
            lookAtWeightRaw: UnityRuntimeQuaternion
            goalArray: readonly Readonly<{
                transform: UnityRuntimeAnimationTransform
                translationWeight: number
                rotationWeight: number
                hintTranslation: UnityRuntimeVector3
                hintTranslationWeight: number
            }>[]
            leftHandPose: UnityRuntimeHandPose
            rightHandPose: UnityRuntimeHandPose
            dofArray: Float32Array
            tDofArray: readonly UnityRuntimeVector3[]
        }>
        startX: UnityRuntimeAnimationTransform
        stopX: UnityRuntimeAnimationTransform
        leftFootStartX: UnityRuntimeAnimationTransform
        rightFootStartX: UnityRuntimeAnimationTransform
        averageSpeed: UnityRuntimeVector3
        clip: Readonly<{
            streamedClip: Readonly<{
                rawWords: Uint32Array
                curveCount: number
                discreteCurveCount: number
            }>
            denseClip: Readonly<{
                frameCount: number
                curveCount: number
                sampleRate: number
                beginTime: number
                samples: Float32Array
            }>
            constantClip: Readonly<{ values: Float32Array }>
        }>
        startTime: number
        stopTime: number
        orientationOffsetY: number
        level: number
        cycleOffset: number
        averageAngularSpeed: number
        indexArray: Int32Array
        valueDeltas: readonly Readonly<{ start: number; stop: number }>[]
        valueArrayReferencePose: Float32Array
        mirror: boolean
        loopTime: boolean
        loopBlend: boolean
        loopBlendOrientation: boolean
        loopBlendPositionY: boolean
        loopBlendPositionXZ: boolean
        startAtOrigin: boolean
        keepOriginalOrientation: boolean
        keepOriginalPositionY: boolean
        keepOriginalPositionXZ: boolean
        heightFromFeet: boolean
    }>
    clipBindingConstant: Readonly<{
        genericBindings: readonly Readonly<{
            path: number
            attribute: number
            script: UnityRuntimePPtr
            scriptType?: string | null
            typeId: number
            customType: number
            isPPtrCurve: number
            isIntCurve: number
            isSerializeReferenceCurve: number
        }>[]
        pPtrCurveMapping: readonly UnityRuntimePPtr[]
    }>
    hasGenericRootTransform: boolean
    hasMotionFloatCurves: boolean
    events: readonly Readonly<{
        time: number
        functionName: string
        data: string
        objectReferenceParameter: UnityRuntimePPtr
        floatParameter: number
        intParameter: number
        messageOptions: number
    }>[]
}>

export type UnityRuntimeHandPose = Readonly<{
    grabX: UnityRuntimeAnimationTransform
    dofArray: Float32Array
    override: number
    closeOpen: number
    inOut: number
    grab: number
}>
