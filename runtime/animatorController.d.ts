import type { UnityRuntimePPtr } from '../index.js'

export type UnityRuntimeAnimatorControllerExternal = Readonly<{
    index: number
    fileId: number
    tempEmpty: string
    guidHex: string
    type: number
    path: string
}>

export type UnityRuntimeAnimatorControllerCondition = Readonly<{
    conditionMode: number
    eventId: number
    eventThreshold: number
    exitTime: number
}>

export type UnityRuntimeAnimatorControllerTransition = Readonly<{
    conditions: readonly UnityRuntimeAnimatorControllerCondition[]
    destinationState: number
    fullPathId: number
    id: number
    userId: number
    transitionDuration: number
    transitionOffset: number
    exitTime: number
    hasExitTime: boolean
    hasFixedDuration: boolean
    interruptionSource: number
    orderedInterruption: boolean
    canTransitionToSelf: boolean
}>

export type UnityRuntimeAnimatorControllerBlendTreeNode = Readonly<{
    blendType: number
    blendEventId: number
    blendEventYId: number
    childIndices: readonly number[]
    blend1dData: Readonly<{ childThresholds: readonly number[] }>
    blend2dData: Readonly<{
        childPositions: readonly Readonly<{ x: number; y: number }>[]
        childMagnitudes: readonly number[]
        childPairVectors: readonly Readonly<{ x: number; y: number }>[]
        childPairAverageMagnitudeInverses: readonly number[]
        childNeighborLists: readonly (readonly number[])[]
    }>
    blendDirectData: Readonly<{
        childBlendEventIds: readonly number[]
        normalizedBlendValues: boolean
    }>
    clipId: number
    duration: number
    cycleOffset: number
    mirror: boolean
}>

export type UnityRuntimeAnimatorControllerState = Readonly<{
    transitions: readonly UnityRuntimeAnimatorControllerTransition[]
    blendTreeConstantIndices: readonly number[]
    blendTrees: readonly Readonly<{
        nodes: readonly UnityRuntimeAnimatorControllerBlendTreeNode[]
    }>[]
    nameId: number
    pathId: number
    fullPathId: number
    tagId: number
    speedParamId: number
    mirrorParamId: number
    cycleOffsetParamId: number
    timeParamId: number
    speed: number
    cycleOffset: number
    ikOnFeet: boolean
    writeDefaultValues: boolean
    loop: boolean
    mirror: boolean
}>

export type UnityRuntimeAnimatorController = Readonly<{
    id: string
    sourceName: string
    serializedFileName: string
    pathId: string
    name: string
    controllerSize: number
    compiledController: Readonly<{
        layers: readonly Readonly<{
            stateMachineIndex: number
            stateMachineSynchronizedLayerIndex: number
            bodyMask: Readonly<{ word0: number; word1: number; word2: number }>
            skeletonMask: readonly Readonly<{ pathHash: number; weight: number }>[]
            binding: number
            layerBlendingMode: number
            defaultWeight: number
            ikPass: boolean
            syncedLayerAffectsTiming: boolean
        }>[]
        stateMachines: readonly Readonly<{
            states: readonly UnityRuntimeAnimatorControllerState[]
            anyStateTransitions: readonly UnityRuntimeAnimatorControllerTransition[]
            selectorStates: readonly Readonly<{
                transitions: readonly Readonly<{
                    destination: number
                    conditions: readonly UnityRuntimeAnimatorControllerCondition[]
                }>[]
                fullPathId: number
                isEntry: boolean
            }>[]
            defaultState: number
            synchronizedLayerCount: number
        }>[]
        values: readonly Readonly<{ id: number; type: number; index: number }>[]
        defaultValues: Readonly<{
            positions: readonly Readonly<{ x: number; y: number; z: number }>[]
            quaternions: readonly Readonly<{ x: number; y: number; z: number; w: number }>[]
            scales: readonly Readonly<{ x: number; y: number; z: number }>[]
            floats: readonly number[]
            ints: readonly number[]
            bools: readonly boolean[]
        }>
    }>
    tos: readonly Readonly<{ id: number; value: string }>[]
    animationClips: readonly UnityRuntimePPtr[]
    stateMachineBehaviourVectorDescription: Readonly<{
        ranges: readonly Readonly<{
            stateId: number
            layerIndex: number
            startIndex: number
            count: number
        }>[]
        indices: readonly number[]
    }>
    stateMachineBehaviours: readonly UnityRuntimePPtr[]
    multiThreadedStateMachine: boolean
    externals: readonly UnityRuntimeAnimatorControllerExternal[]
    dependencyLabels: readonly string[]
    semantic: Readonly<{
        parameters: readonly Readonly<{
            index: number
            name: string
            nameId: number
            type: 1 | 3 | 4 | 9
            defaultValue:
                | Readonly<{ kind: 'float'; value: number }>
                | Readonly<{ kind: 'int'; value: number }>
                | Readonly<{ kind: 'bool'; value: boolean }>
        }>[]
        layers: readonly Readonly<{
            index: number
            name: string
            nameId: number
            stateMachineIndex: number
        }>[]
        stateMachines: readonly Readonly<{
            index: number
            states: readonly Readonly<{
                index: number
                name: string
                nameId: number
            }>[]
        }>[]
    }>
}>

export type UnityRuntimeAnimatorControllerEmbeddedClip = Readonly<{
    type: 'AnimationClip'
    name: string
    pathId: string
    timing: Readonly<{
        sampleRate: number
        startTime: number
        stopTime: number
        loopTime: boolean
    }>
    curveContract: Readonly<{
        streamedCurveCount: number
        denseFrameCount: number
        denseCurveCount: number
        constantCount: number
        genericBindingCount: number
        genericBindingPaths: readonly number[]
        genericBindingTypes: readonly Readonly<{ typeId: number; customType: number }>[]
    }>
}>
