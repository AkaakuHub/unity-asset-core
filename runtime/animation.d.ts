type UnityRuntimeAnimationScalarSource = Readonly<{
    muscleClip: Readonly<{
        startTime: number
        stopTime: number
        clip: Readonly<{
            streamedClip: Readonly<{
                rawWords: ArrayLike<number>
                curveCount: number
                discreteCurveCount: number
            }>
            denseClip: Readonly<{
                frameCount: number
                curveCount: number
                sampleRate: number
                beginTime: number
                samples: ArrayLike<number>
            }>
            constantClip: Readonly<{ values: ArrayLike<number> & { forEach(callback: (value: number, index: number) => void): void } }>
        }>
    }>
}>

export type UnityRuntimeAnimationScalarFrame = ReadonlyMap<number, number>

export function evaluateUnityRuntimeAnimationClipScalars(
    clip: UnityRuntimeAnimationScalarSource,
    timeSeconds: number,
): UnityRuntimeAnimationScalarFrame

export function createUnityRuntimeAnimationClipScalarEvaluator(
    clip: UnityRuntimeAnimationScalarSource,
): (timeSeconds: number) => UnityRuntimeAnimationScalarFrame

export type UnityRuntimeHumanoidAnimationSource = UnityRuntimeAnimationScalarSource & Readonly<{
    muscleClip: Readonly<{
        indexArray: ArrayLike<number>
    }> & UnityRuntimeAnimationScalarSource['muscleClip']
    clipBindingConstant: Readonly<{
        genericBindings: readonly Readonly<{
            path: number
            attribute: number
            typeId: number
            customType: number
            isPPtrCurve: number
            isIntCurve: number
            isSerializeReferenceCurve: number
        }>[]
    }>
}>

export type UnityRuntimeHumanoidAnimationGoal = Readonly<{
    position: Readonly<{ x: number; y: number; z: number }>
    rotation: Readonly<{ x: number; y: number; z: number; w: number }>
}>

export type UnityRuntimeHumanoidAnimationFrame = Readonly<{
    bodyPosition: Readonly<{ x: number; y: number; z: number }>
    bodyRotation: Readonly<{ x: number; y: number; z: number; w: number }>
    goals: Readonly<{
        leftFoot: UnityRuntimeHumanoidAnimationGoal
        rightFoot: UnityRuntimeHumanoidAnimationGoal
        leftHand: UnityRuntimeHumanoidAnimationGoal
        rightHand: UnityRuntimeHumanoidAnimationGoal
    }>
    muscles: Float32Array
}>

export function evaluateUnityRuntimeHumanoidAnimationFrame(
    clip: UnityRuntimeHumanoidAnimationSource,
    timeSeconds: number,
): UnityRuntimeHumanoidAnimationFrame

export function createUnityRuntimeHumanoidAnimationFrameEncoder(
    clip: UnityRuntimeHumanoidAnimationSource,
): (frame: UnityRuntimeHumanoidAnimationFrame) => readonly number[]

export function decodeUnityRuntimeHumanoidAnimationScalars(
    clip: UnityRuntimeHumanoidAnimationSource,
    scalars: ArrayLike<number>,
): UnityRuntimeHumanoidAnimationFrame

export type UnityRuntimeSceneAnimationSelection = Readonly<{
    animatorRootNodeId?: string | null
    clipName?: string | null
    triggerName?: string | null
}>

export type UnityRuntimeSceneAnimationFrame = readonly Readonly<{
    animationPlayerNodeId: string
    clipId: string
    nodes: readonly Readonly<{
        nodeId: string
        active: boolean
        activeAnimated: boolean
        position: readonly [number, number, number]
        rotation: readonly [number, number, number, number]
        scale: readonly [number, number, number]
    }>[]
    renderers: readonly Readonly<{
        rendererId: string
        enabled: boolean
    }>[]
    cameras: readonly (Readonly<{
        cameraId: string
        nodeId: string
    }> & (Readonly<{
        fieldOfViewDegrees: number
        backgroundColor?: never
    }> | Readonly<{
        fieldOfViewDegrees?: never
        backgroundColor: Readonly<{ channel: 0 | 1 | 2 | 3; value: number }>
    }>))[]
    reflectionProbes: readonly Readonly<{
        reflectionProbeId: string
        nodeId: string
        intensity: number
    }>[]
    materials: readonly Readonly<{
        rendererId: string
        propertyName: string
        scaleOffset: readonly [number, number, number, number]
    }>[]
	materialFloats: readonly Readonly<{
		rendererId: string
		attribute: number
		value: number
	}>[]
	components: readonly Readonly<{
		componentPathId: string
		propertyName: string | null
		attribute: number | null
		value: number
	}>[]
}>[]

export function evaluateUnityRuntimeSceneAnimation(
    scene: import('../index.js').UnityRuntimeScene,
    timeSeconds: number,
    selection?: UnityRuntimeSceneAnimationSelection,
): UnityRuntimeSceneAnimationFrame

export function evaluateUnityRuntimeSceneAnimationTransition(
    scene: import('../index.js').UnityRuntimeScene,
    input: Readonly<{
        animatorRootNodeId: string
        sourceTriggerName: string | null
        sourceTimeSeconds: number
        targetTriggerName: string
        targetTimeSeconds: number
        transitionElapsedTimeSeconds: number
    }>,
): Readonly<{
    sourceFrames: UnityRuntimeSceneAnimationFrame
    targetFrames: UnityRuntimeSceneAnimationFrame
    weight: number
}>

export function resolveUnityRuntimeAnimatorTriggerSequence(
	scene: import('../index.js').UnityRuntimeScene,
	input: Readonly<{
		animatorRootNodeId: string
		evaluationTimeSeconds: number
		requests: readonly Readonly<{
			triggerName: string
			speed: number
			requestedAtTimeSeconds: number
		}>[]
	}>,
): Readonly<{
	sourceTriggerName: string | null
	sourceTimeSeconds: number
	targetTriggerName: string
	targetTimeSeconds: number
	transitionElapsedTimeSeconds: number
}>

export function evaluateUnityRuntimeSceneAnimationClip(
    scene: import('../index.js').UnityRuntimeScene,
    clip: import('../index.js').UnityRuntimeScene['animationClips'][number],
    rootNodeId: string,
    timeSeconds: number,
    loop?: boolean,
): UnityRuntimeSceneAnimationFrame[number]

export function unityQuaternionFromEulerDegrees(
    eulerDegrees: readonly [number, number, number],
): readonly [number, number, number, number]

export function unityEulerDegreesFromQuaternion(
    quaternion: readonly [number, number, number, number],
): readonly [number, number, number]

export function writeUnityQuaternionFromEulerRadians(
    output: { [index: number]: number },
    offset: number,
    x: number,
    y: number,
    z: number,
): void
