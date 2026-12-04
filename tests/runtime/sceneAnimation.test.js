import { expect, spyOn, test } from 'bun:test'
import {
    evaluateUnityRuntimeSceneAnimationClip,
    evaluateUnityRuntimeSceneAnimation,
    evaluateUnityRuntimeSceneAnimationTransition,
	resolveUnityRuntimeAnimatorTriggerSequence,
} from '../../runtime/animation.js'

test('Animator trigger遷移は保存durationとoffsetでsourceとtargetを評価する', () => {
    const scene = {
        nodes: [
            {
                id: 'root',
                parentId: null,
                name: 'Root',
                path: 'Root',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            },
            {
                id: 'child',
                parentId: 'root',
                name: 'Child',
                path: 'Root/Child',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            },
        ],
        renderers: [],
        animationPlayers: [
            {
                kind: 'animator',
                nodeId: 'root',
                tracks: [
                    {
                        clipId: 'idle',
                        clipName: 'Idle',
                        isDefault: true,
                        triggerTransitions: [],
                        loop: true,
                    },
                    {
                        clipId: 'react',
                        clipName: 'React',
                        isDefault: false,
                        triggerTransitions: [
                            {
                                triggerName: 'React',
                                duration: 0.5,
                                offset: 0.25,
                                hasFixedDuration: true,
                            },
                        ],
                        loop: true,
                    },
                ],
            },
        ],
        animationClips: [
            animationClip('idle', 'Idle', 0, 4),
            animationClip('react', 'React', 10, 14),
        ],
    }

    const transition = evaluateUnityRuntimeSceneAnimationTransition(scene, {
        animatorRootNodeId: 'root',
        sourceTriggerName: null,
        sourceTimeSeconds: 0.75,
        targetTriggerName: 'React',
        targetTimeSeconds: 0.25,
        transitionElapsedTimeSeconds: 0.25,
    })

    expect(transition.weight).toBe(0.5)
    expect(transition.sourceFrames[0].nodes[0].position).toEqual([1.5, 1.5, 1.5])
    expect(transition.targetFrames[0].nodes[0].position).toEqual([11.5, 11.5, 11.5])

    const mapNodes = spyOn(scene.nodes, 'map')
    const selectAnimators = spyOn(scene.animationPlayers, 'filter')
    const iterateClips = spyOn(scene.animationClips, Symbol.iterator)
    try {
        const idle = evaluateUnityRuntimeSceneAnimation(scene, 0.5, {
            animatorRootNodeId: 'root',
        })
        const react = evaluateUnityRuntimeSceneAnimation(scene, 0.75, {
            animatorRootNodeId: 'root',
            triggerName: 'React',
        })
        expect(idle[0].clipId).toBe('idle')
        expect(idle[0].nodes[0].position).toEqual([1, 1, 1])
        expect(react[0].clipId).toBe('react')
        expect(react[0].nodes[0].position).toEqual([11.5, 11.5, 11.5])
        expect(selectAnimators).not.toHaveBeenCalled()
        expect(iterateClips).not.toHaveBeenCalled()
        expect(evaluateUnityRuntimeSceneAnimation(scene, 0, {
            animatorRootNodeId: 'child',
        })).toEqual([])
        expect(mapNodes).not.toHaveBeenCalled()
    } finally {
        mapNodes.mockRestore()
        selectAnimators.mockRestore()
        iterateClips.mockRestore()
    }
})

test('clip名とtrigger名の選択を分けて保持しsceneごとに評価する', () => {
    const scene = {
        nodes: [
            { id: 'root', parentId: null, name: 'Root', path: 'Root', active: true, position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] },
            { id: 'child', parentId: 'root', name: 'Child', path: 'Root/Child', active: true, position: [0, 0, 0], rotation: [0, 0, 0, 1], scale: [1, 1, 1] },
        ],
        renderers: [],
        animationPlayers: [{ nodeId: 'root', tracks: [
            { clipId: 'idle', clipName: 'Shared', isDefault: true, loop: false, triggerTransitions: [] },
            { clipId: 'react', clipName: 'React', isDefault: false, loop: false, triggerTransitions: [{ triggerName: 'Shared' }] },
        ] }],
        animationClips: [animationClip('idle', 'Shared', 0, 4), animationClip('react', 'React', 10, 14)],
    }
    const selections = [
        [{ clipName: 'Shared' }, 'idle'],
        [{ triggerName: 'Shared' }, 'react'],
        [{ clipName: 'Shared', triggerName: 'Unknown' }, 'idle'],
        [{}, 'idle'],
    ]
    for (const time of [0.25, 0.75, 0.5]) {
        for (const [selection, clipId] of selections) {
            const frames = evaluateUnityRuntimeSceneAnimation(scene, time, selection)
            expect(frames[0].clipId).toBe(clipId)
            expect(frames[0].nodes[0].position).toEqual(Array(3).fill((clipId === 'idle' ? 0 : 10) + time * 2))
        }
    }
    const changedScene = { ...scene, animationClips: [animationClip('idle', 'Shared', 20, 24), animationClip('react', 'React', 30, 34)] }
    expect(evaluateUnityRuntimeSceneAnimation(changedScene, 0.5)[0].nodes[0].position).toEqual([21, 21, 21])
    expect(() => evaluateUnityRuntimeSceneAnimation(scene, 0, { triggerName: 'Unknown' })).toThrow('Runtime Animator trigger is absent: Unknown')
    expect(() => evaluateUnityRuntimeSceneAnimation(scene, 0, { clipName: 'Unknown' })).toThrow('Runtime AnimationClip is absent: Unknown')
})

test('Animator trigger列は非割込み遷移の完了後に次の遷移を開始する', () => {
	const transition = (triggerName, duration) => ({
		triggerName,
		duration,
		offset: 0,
		hasFixedDuration: true,
		interruptionSource: 0,
		orderedInterruption: true,
		canTransitionToSelf: true,
	})
	const scene = {
		nodes: [{ id: 'root', parentId: null, name: 'Root' }],
		animationPlayers: [
			{
				nodeId: 'root',
				tracks: [
					{
						clipId: 'idle',
						clipName: 'Idle',
						isDefault: true,
						triggerTransitions: [],
						loop: true,
					},
					{
						clipId: 'slow',
						clipName: 'Slow',
						isDefault: false,
						triggerTransitions: [transition('Slow', 2)],
						loop: true,
					},
					{
						clipId: 'fast',
						clipName: 'Fast',
						isDefault: false,
						triggerTransitions: [transition('Fast', 1)],
						loop: true,
					},
				],
			},
		],
		animationClips: [
			{ id: 'idle', muscleClip: { stopTime: 4 } },
			{ id: 'slow', muscleClip: { stopTime: 4 } },
			{ id: 'fast', muscleClip: { stopTime: 4 } },
		],
	}
	const requests = [
		{ triggerName: 'Slow', speed: 1, requestedAtTimeSeconds: 1 },
		{ triggerName: 'Fast', speed: 2, requestedAtTimeSeconds: 2 },
	]

	expect(
		resolveUnityRuntimeAnimatorTriggerSequence(scene, {
			animatorRootNodeId: 'root',
			evaluationTimeSeconds: 2.5,
			requests,
		}),
	).toEqual({
		sourceTriggerName: null,
		sourceTimeSeconds: 2.5,
		targetTriggerName: 'Slow',
		targetTimeSeconds: 1.5,
		transitionElapsedTimeSeconds: 1.5,
	})
	expect(
		resolveUnityRuntimeAnimatorTriggerSequence(scene, {
			animatorRootNodeId: 'root',
			evaluationTimeSeconds: 3.25,
			requests,
		}),
	).toEqual({
		sourceTriggerName: 'Slow',
		sourceTimeSeconds: 2.25,
		targetTriggerName: 'Fast',
		targetTimeSeconds: 0.5,
		transitionElapsedTimeSeconds: 0.5,
	})
})

test('Animator trigger列は遷移待機中の同名Triggerを一件だけ保持する', () => {
	const transition = (triggerName, duration) => ({
		triggerName,
		duration,
		offset: 0,
		hasFixedDuration: true,
		interruptionSource: 0,
		orderedInterruption: true,
		canTransitionToSelf: true,
	})
	const scene = {
		nodes: [{ id: 'root', parentId: null, name: 'Root' }],
		animationPlayers: [
			{
				nodeId: 'root',
				tracks: [
					{
						clipId: 'idle',
						clipName: 'Idle',
						isDefault: true,
						triggerTransitions: [],
						loop: true,
					},
					{
						clipId: 'slow',
						clipName: 'Slow',
						isDefault: false,
						triggerTransitions: [transition('Slow', 2)],
						loop: true,
					},
					{
						clipId: 'fast',
						clipName: 'Fast',
						isDefault: false,
						triggerTransitions: [transition('Fast', 1)],
						loop: true,
					},
				],
			},
		],
		animationClips: [
			{ id: 'idle', muscleClip: { stopTime: 4 } },
			{ id: 'slow', muscleClip: { stopTime: 4 } },
			{ id: 'fast', muscleClip: { stopTime: 4 } },
		],
	}

	expect(
		resolveUnityRuntimeAnimatorTriggerSequence(scene, {
			animatorRootNodeId: 'root',
			evaluationTimeSeconds: 4.25,
			requests: [
				{ triggerName: 'Slow', speed: 1, requestedAtTimeSeconds: 1 },
				{ triggerName: 'Fast', speed: 2, requestedAtTimeSeconds: 2 },
				{ triggerName: 'Fast', speed: 2, requestedAtTimeSeconds: 2.5 },
			],
		}),
	).toEqual({
		sourceTriggerName: 'Slow',
		sourceTimeSeconds: 3.25,
		targetTriggerName: 'Fast',
		targetTimeSeconds: 2.5,
		transitionElapsedTimeSeconds: 2.5,
	})
})

test('Timeline参照clipをAnimator trackなしで指定rootへ評価する', () => {
    const clip = {
        id: 'timeline-move',
        name: 'Recorded',
        positionCurves: [
            {
                path: 'Child',
                curve: {
                    keyframes: [vectorKeyframe(0, 0), vectorKeyframe(1, 2)],
                },
            },
        ],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: { genericBindings: [] },
        muscleClip: { stopTime: 1 },
    }
	const scene = {
			nodes: [
                {
                    id: 'root',
                    parentId: null,
                    name: 'Root',
                    path: 'Root',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
                {
                    id: 'child',
                    parentId: 'root',
                    name: 'Child',
                    path: 'Root/Child',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
			],
			renderers: [],
		}
	const frame = evaluateUnityRuntimeSceneAnimationClip(scene, clip, 'root', 0.5)
	const laterFrame = evaluateUnityRuntimeSceneAnimationClip(
		scene,
		clip,
		'root',
		0.75,
	)

    expect(frame.nodes).toEqual([
        {
            nodeId: 'child',
            active: true,
            activeAnimated: false,
            position: [1, 1, 1],
            rotation: [0, 0, 0, 1],
            scale: [1, 1, 1],
		},
	])
	expect(laterFrame.nodes[0].position).toEqual([1.6875, 1.6875, 1.6875])
	expect(frame.nodes[0].position).toEqual([1, 1, 1])
})

test('evaluates a zero-duration constant Timeline clip at time zero', () => {
    const clip = {
        id: 'recorded-position',
        name: 'Recorded',
        positionCurves: [],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: {
            genericBindings: [{ path: 0, typeId: 4, attribute: 1 }],
        },
        muscleClip: {
            startTime: 0,
            stopTime: 0,
            clip: {
                streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                denseClip: {
                    frameCount: 0,
                    curveCount: 0,
                    sampleRate: 0,
                    beginTime: 0,
                    samples: new Float32Array(),
                },
                constantClip: { values: new Float32Array([0, -14, 0]) },
            },
        },
    }
    const frame = evaluateUnityRuntimeSceneAnimationClip(
        {
            nodes: [{
                id: 'binding-root',
                parentId: null,
                name: 'Binding Root',
                path: 'Binding Root',
                active: true,
                position: [1, 2, 3],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            }],
            renderers: [],
        },
        clip,
        'binding-root',
        30,
    )

    expect(frame.nodes[0].position).toEqual([0, -14, 0])
})

test('欠けたTransformとRendererの曲線を読み飛ばして後続nodeの値を維持する', () => {
	const clip = {
		id: 'missing-track-example',
		name: 'ExampleClip',
		clipBindingConstant: {
			genericBindings: [
				{ path: 4191930528, typeId: 4, attribute: 2 },
				{ path: 4191930528, typeId: 4, attribute: 1 },
				{ path: 641684737, typeId: 25, attribute: 3305885265 },
				{ path: 0, typeId: 4, attribute: 1 },
			],
		},
		muscleClip: {
			startTime: 0,
			stopTime: 0,
			clip: {
				streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
				denseClip: {
					frameCount: 0,
					curveCount: 0,
					sampleRate: 0,
					beginTime: 0,
					samples: new Float32Array(),
				},
				constantClip: { values: new Float32Array([0, 0, 0, 1, 9, 8, 7, 1, 1, 2, 3]) },
			},
		},
	}
	const scene = {
		nodes: [{
			id: 'root',
			parentId: null,
			name: 'Root',
			path: 'Root',
			active: true,
			position: [0, 0, 0],
			rotation: [0, 0, 0, 1],
			scale: [1, 1, 1],
		}],
		renderers: [],
	}

	const frame = evaluateUnityRuntimeSceneAnimationClip(scene, clip, 'root', 0)
	expect(frame.nodes).toHaveLength(1)
	expect(frame.nodes[0].position).toEqual([1, 2, 3])
})

test('serialized Transform属性4をUnity ZXYのlocal Euler回転として評価する', () => {
	const clip = {
		id: 'recorded-euler',
		name: 'Recorded (2)',
		positionCurves: [],
		rotationCurves: [],
		eulerCurves: [],
		scaleCurves: [],
		floatCurves: [],
		clipBindingConstant: {
			genericBindings: [{ path: 0, typeId: 4, attribute: 4, customType: 4 }],
		},
		muscleClip: {
			startTime: 0,
			stopTime: 0,
			clip: {
				streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
				denseClip: {
					frameCount: 0,
					curveCount: 0,
					sampleRate: 0,
					beginTime: 0,
					samples: new Float32Array(),
				},
				constantClip: { values: new Float32Array([10, 20, 30]) },
			},
		},
	}
	const frame = evaluateUnityRuntimeSceneAnimationClip(
		{
			nodes: [{
				id: 'binding-root',
				parentId: null,
				name: 'Binding Root',
				path: 'Binding Root',
				active: true,
				position: [0, 0, 0],
				rotation: [0, 0, 0, 1],
				scale: [1, 1, 1],
			}],
			renderers: [],
		},
		clip,
		'binding-root',
		0,
	)

	expect(frame.nodes[0].rotation).toEqual([
		0.12767944069578063,
		0.14487812541736914,
		0.2392983377447303,
		0.9515485246437885,
	])
})

test('serialized Cameraのfield of viewを評価する', () => {
	const clip = {
		id: 'recorded-camera',
		name: 'Recorded (2)',
		positionCurves: [],
		rotationCurves: [],
		eulerCurves: [],
		scaleCurves: [],
		floatCurves: [],
		clipBindingConstant: {
			genericBindings: [{
				path: 0,
				typeId: 20,
				attribute: 3_138_646_591,
				customType: 37,
			}],
		},
		muscleClip: {
			startTime: 0,
			stopTime: 0,
			clip: {
				streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
				denseClip: {
					frameCount: 0,
					curveCount: 0,
					sampleRate: 0,
					beginTime: 0,
					samples: new Float32Array(),
				},
				constantClip: { values: new Float32Array([32.5]) },
			},
		},
	}
	const frame = evaluateUnityRuntimeSceneAnimationClip(
		{
			nodes: [{
				id: 'camera-node',
				parentId: null,
				name: 'Camera',
				path: 'Camera',
				active: true,
				position: [0, 0, 0],
				rotation: [0, 0, 0, 1],
				scale: [1, 1, 1],
			}],
			renderers: [],
			cameras: [{ id: 'camera-component', nodeId: 'camera-node' }],
		},
		clip,
		'camera-node',
		0,
	)

	expect(frame.cameras).toEqual([{
		cameraId: 'camera-component',
		nodeId: 'camera-node',
		fieldOfViewDegrees: 32.5,
	}])
})

test('evaluates the selected default clip directly against runtime scene nodes', () => {
    const frame = evaluateUnityRuntimeSceneAnimation(
        {
            nodes: [
                {
                    id: 'root',
                    parentId: null,
                    name: 'Root',
                    path: 'Root',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
                {
                    id: 'child',
                    parentId: 'root',
                    name: 'Child',
                    path: 'Root/Child',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
            ],
            renderers: [],
            animationPlayers: [
                {
                    kind: 'animator',
                    nodeId: 'root',
                    tracks: [
                        {
                            clipId: 'move',
                            clipName: 'Move',
                            isDefault: true,
                            triggerTransitions: [],
                            loop: false,
                        },
                    ],
                },
            ],
            animationClips: [
                {
                    id: 'move',
                    name: 'Move',
                    positionCurves: [
                        {
                            path: 'Child',
                            curve: {
                                keyframes: [
                                    vectorKeyframe(0, 0),
                                    vectorKeyframe(1, 2),
                                ],
                            },
                        },
                    ],
                    rotationCurves: [],
                    eulerCurves: [],
                    scaleCurves: [],
                    floatCurves: [],
                    clipBindingConstant: { genericBindings: [] },
                    muscleClip: { stopTime: 1 },
                },
            ],
        },
        0.5,
    )

    expect(frame).toEqual([
        {
            animationPlayerNodeId: 'root',
            clipId: 'move',
            nodes: [
                {
                    nodeId: 'child',
                    active: true,
                    activeAnimated: false,
                    position: [1, 1, 1],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
            ],
            renderers: [],
            cameras: [],
            reflectionProbes: [],
            materials: [],
            materialFloats: [],
            components: [],
        },
    ])
})

test('evaluates Unity material Texture scale and offset curves for the exact renderer', () => {
    const frame = evaluateUnityRuntimeSceneAnimation(
        {
            nodes: [
                {
                    id: 'root',
                    parentId: null,
                    name: 'BusWindow',
                    path: 'BusWindow',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
            ],
            renderers: [{ id: 'renderer', nodeId: 'root', kind: 'static-mesh-renderer' }],
            animationPlayers: [
                {
                    kind: 'legacy-animation',
                    nodeId: 'root',
                    tracks: [
                        {
                            clipId: 'bus-window',
                            clipName: 'buswindow_anim',
                            isDefault: true,
                            triggerTransitions: [],
                            loop: true,
                        },
                    ],
                },
            ],
            animationClips: [
                {
                    id: 'bus-window',
                    name: 'buswindow_anim',
                    positionCurves: [],
                    rotationCurves: [],
                    eulerCurves: [],
                    scaleCurves: [],
                    floatCurves: ['x', 'y', 'z', 'w'].map((component, index) => ({
                        path: '',
                        attribute: `material._BaseMap_ST.${component}`,
                        classId: 23,
                        curve: {
                            keyframes: [
                                scalarKeyframe(0, index),
                                scalarKeyframe(2, index + 2),
                            ],
                        },
                    })),
                    clipBindingConstant: { genericBindings: [] },
                    muscleClip: { stopTime: 2 },
                },
            ],
        },
        1,
    )

    expect(frame).toEqual([
        {
            animationPlayerNodeId: 'root',
            clipId: 'bus-window',
            nodes: [],
            renderers: [],
            cameras: [],
            reflectionProbes: [],
            materials: [
                {
                    rendererId: 'renderer',
                    propertyName: '_BaseMap',
                    scaleOffset: [1, 2, 3, 4],
                },
            ],
            materialFloats: [],
            components: [],
        },
    ])
})

test('evaluates GameObject active and RectTransform anchored position in a serialized clip', () => {
    const frame = evaluateUnityRuntimeSceneAnimation(
        {
            nodes: [
                {
                    id: 'root',
                    parentId: null,
                    name: 'Root',
                    path: 'Root',
                    active: true,
                    position: [0, 0, 0],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                },
                {
                    id: 'child',
                    parentId: 'root',
                    name: 'Child',
                    path: 'Root/Child',
                    active: false,
                    position: [1, 2, 3],
                    rotation: [0, 0, 0, 1],
                    scale: [1, 1, 1],
                    rectTransform: { anchoredPosition: [5, 6] },
                },
            ],
            renderers: [],
            animationPlayers: [
                {
                    kind: 'animator',
                    nodeId: 'root',
                    tracks: [
                        {
                            clipId: 'transition-example',
                            clipName: 'TransitionExample',
                            isDefault: true,
                            triggerTransitions: [],
                            loop: false,
                        },
                    ],
                },
            ],
            animationClips: [
                {
                    id: 'transition-example',
                    name: 'TransitionExample',
                    positionCurves: [],
                    rotationCurves: [],
                    eulerCurves: [],
                    scaleCurves: [],
                    floatCurves: [],
                    clipBindingConstant: {
                        genericBindings: [
                            { path: 3_815_930_669, typeId: 1, attribute: 2_086_281_974 },
                            { path: 3_815_930_669, typeId: 224, attribute: 1_460_864_421 },
                            { path: 3_815_930_669, typeId: 4, attribute: 3 },
                        ],
                    },
                    muscleClip: {
                        startTime: 0,
                        stopTime: 1,
                        clip: {
                            streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                            denseClip: {
                                frameCount: 0,
                                curveCount: 0,
                                sampleRate: 0,
                                beginTime: 0,
                                samples: new Float32Array(),
                            },
                            constantClip: {
                                values: new Float32Array([1, 11, 2, 3, 4]),
                            },
                        },
                    },
                },
            ],
        },
        0.5,
    )

    expect(frame[0]?.nodes).toEqual([
        {
            nodeId: 'child',
            active: true,
            activeAnimated: true,
            position: [11, 6, 3],
            rotation: [0, 0, 0, 1],
            scale: [2, 3, 4],
        },
    ])
})

test('evaluates ReflectionProbe intensity on the Timeline binding root', () => {
    const clip = {
        id: 'reflection-probe',
        name: 'Recorded (6)',
        positionCurves: [],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: {
            genericBindings: [{ path: 0, typeId: 215, attribute: 2_049_372 }],
        },
        muscleClip: {
            startTime: 0,
            stopTime: 1,
            clip: {
                streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                denseClip: {
                    frameCount: 0,
                    curveCount: 0,
                    sampleRate: 0,
                    beginTime: 0,
                    samples: new Float32Array(),
                },
                constantClip: { values: new Float32Array([0.4]) },
            },
        },
    }
    const frame = evaluateUnityRuntimeSceneAnimationClip(
        {
            nodes: [{
                id: 'probe-node',
                parentId: null,
                name: 'ExampleProbe',
                path: 'ReflectionProbe/ExampleProbe',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            }],
            renderers: [],
            serializedComponents: [{
                id: 'reflection-probe-component',
                nodeId: 'probe-node',
                className: 'ReflectionProbe',
            }],
        },
        clip,
        'probe-node',
        0,
    )

    expect(frame.reflectionProbes).toHaveLength(1)
    expect(frame.reflectionProbes[0].reflectionProbeId).toBe('reflection-probe-component')
    expect(frame.reflectionProbes[0].nodeId).toBe('probe-node')
    expect(frame.reflectionProbes[0].intensity).toBeCloseTo(0.4)
})

test('evaluates a serialized MeshRenderer material float without dropping the scalar', () => {
    const clip = {
        id: 'example-material-intensity',
        name: 'Recorded',
        positionCurves: [],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: {
            genericBindings: [{ path: 0, typeId: 23, customType: 22, attribute: 12345678 }],
        },
        muscleClip: {
            startTime: 0,
            stopTime: 1,
            clip: {
                streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                denseClip: {
                    frameCount: 0,
                    curveCount: 0,
                    sampleRate: 0,
                    beginTime: 0,
                    samples: new Float32Array(),
                },
                constantClip: { values: new Float32Array([1.5]) },
            },
        },
    }
    const frame = evaluateUnityRuntimeSceneAnimationClip(
        {
            materialFloatAnimationAttributes: [12345678],
            nodes: [{
                id: 'light-node',
                parentId: null,
                name: 'ExampleMesh',
                path: 'ExampleMesh',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            }],
            renderers: [{ id: 'light-renderer', nodeId: 'light-node', kind: 'static-mesh-renderer' }],
        },
        clip,
        'light-node',
        0,
    )

    expect(frame.materialFloats).toEqual([{
        rendererId: 'light-renderer',
        attribute: 12345678,
        value: 1.5,
    }])
})

const scriptType = JSON.stringify(['Example.Physics.Runtime', 'Example.Physics', 'ExampleWindZone', '11111111111111111111111111111111'])

test('routes saved ParticleSystem scalar bindings to the exact native component', () => {
    const clip = {
        ...animationClip('snow', 'Recorded (1)', [0, 0, 0], [0, 0, 0]),
        positionCurves: [],
        clipBindingConstant: {
            genericBindings: [101, 102].map((attribute) => ({
                path: 0, typeId: 198, customType: 27, attribute,
                isPPtrCurve: 0, isIntCurve: 0, isSerializeReferenceCurve: 0,
            })),
        },
        muscleClip: {
            startTime: 0, stopTime: 2,
            clip: {
                streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                denseClip: { frameCount: 0, curveCount: 0, sampleRate: 0, beginTime: 0, samples: new Float32Array() },
                constantClip: { values: new Float32Array([20, 12]) },
            },
        },
    }
    const particle = { nodeId: 'snow-node', className: 'ParticleSystem', pathId: '31' }
    const scene = {
        nodes: [{ id: 'snow-node', parentId: null, name: 'Snow', path: 'Snow' }],
        serializedComponents: [particle, { ...particle, className: 'MonoBehaviour', pathId: '32' }],
    }
    expect(evaluateUnityRuntimeSceneAnimationClip(scene, clip, 'snow-node', 1).components).toEqual([
        { componentPathId: '31', propertyName: null, attribute: 101, value: 20 },
        { componentPathId: '31', propertyName: null, attribute: 102, value: 12 },
    ])
    expect(() => evaluateUnityRuntimeSceneAnimationClip(
        { ...scene, serializedComponents: [particle, { ...particle, pathId: '33' }] }, clip, 'snow-node', 1,
    )).toThrow('ParticleSystem target is not exact')
})

test('evaluates a serialized MonoBehaviour float binding across files with the same script definition', () => {
    const clip = {
        id: 'wind-parameters',
        serializedFileName: 'CAB-character',
        name: 'Wind Parameters',
        positionCurves: [],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: {
            genericBindings: [{
                path: 0,
                typeId: 114,
                attribute: 2_187_477_001,
                script: { fileId: 0, pathId: '45' },
                scriptType,
            }],
        },
        muscleClip: {
            startTime: 0,
            stopTime: 1,
            clip: {
                streamedClip: { rawWords: new Uint32Array(), curveCount: 0 },
                denseClip: {
                    frameCount: 0,
                    curveCount: 0,
                    sampleRate: 0,
                    beginTime: 0,
                    samples: new Float32Array(),
                },
                constantClip: { values: new Float32Array([9.8]) },
            },
        },
    }
    const scene = {
            nodes: [{
                id: 'cloth-node',
                parentId: null,
                name: 'Cloth',
                path: 'Cloth',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            }],
            renderers: [],
            externalReferences: [],
            serializedComponents: [{
                pathId: '81',
                serializedFileName: 'CAB-stage',
                nodeId: 'cloth-node',
                scriptType,
                fields: {
                    m_Script: { m_FileID: 1, m_PathID: '33' },
                },
            }],
    }
    const frame = evaluateUnityRuntimeSceneAnimationClip(scene, clip, 'cloth-node', 0)

    expect(frame.components).toEqual([{
        componentPathId: '81',
        propertyName: null,
        attribute: 2_187_477_001,
        value: 9.800000190734863,
    }])
    const [component] = scene.serializedComponents
    const wrongHash = JSON.stringify(['Example.Physics.Runtime', 'Example.Physics', 'ExampleWindZone', '0'.repeat(32)])
    expect(() => evaluateUnityRuntimeSceneAnimationClip(
        { ...scene, serializedComponents: [{ ...component, scriptType: wrongHash }] }, clip, 'cloth-node', 0,
    )).toThrow('matches=0')
    expect(() => evaluateUnityRuntimeSceneAnimationClip(
        { ...scene, serializedComponents: [component, { ...component, pathId: '82' }] }, clip, 'cloth-node', 0,
    )).toThrow('matches=2')
})

test('evaluates a MonoBehaviour float curve for the exact script', () => {
    const clip = {
        id: 'wind-parameters',
        serializedFileName: 'CAB-character',
        name: 'Wind Parameters',
        positionCurves: [],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [{
            path: '',
            attribute: 'gravityProperty',
            classId: 114,
            script: { fileId: 0, pathId: '45' },
            scriptType,
            flags: 0,
            curve: {
                keyframes: [scalarKeyframe(0, 8), scalarKeyframe(2, 12)],
            },
        }],
        clipBindingConstant: { genericBindings: [] },
        muscleClip: { stopTime: 2 },
    }
    const frame = evaluateUnityRuntimeSceneAnimationClip(
        {
            nodes: [{
                id: 'cloth-node',
                parentId: null,
                name: 'Cloth',
                path: 'Cloth',
                active: true,
                position: [0, 0, 0],
                rotation: [0, 0, 0, 1],
                scale: [1, 1, 1],
            }],
            renderers: [],
            externalReferences: [],
            serializedComponents: [{
                pathId: '81',
                serializedFileName: 'CAB-character',
                nodeId: 'cloth-node',
                scriptType,
                fields: {
                    m_Script: { m_FileID: 0, m_PathID: '45' },
                },
            }],
        },
        clip,
        'cloth-node',
        1,
    )

    expect(frame.components).toEqual([{
        componentPathId: '81',
        propertyName: 'gravityProperty',
        attribute: null,
        value: 10,
    }])
})

function animationClip(id, name, start, end) {
    return {
        id,
        name,
        positionCurves: [
            {
                path: 'Child',
                curve: {
                    keyframes: [
                        vectorKeyframe(0, start, (end - start) / 2),
                        vectorKeyframe(2, end, (end - start) / 2),
                    ],
                },
            },
        ],
        rotationCurves: [],
        eulerCurves: [],
        scaleCurves: [],
        floatCurves: [],
        clipBindingConstant: { genericBindings: [] },
        muscleClip: { stopTime: 2 },
    }
}

function vectorKeyframe(time, value, slope = 0) {
    return {
        time,
        value: { x: value, y: value, z: value },
        inSlope: { x: slope, y: slope, z: slope },
        outSlope: { x: slope, y: slope, z: slope },
    }
}

function scalarKeyframe(time, value) {
    return { time, value, inSlope: 1, outSlope: 1 }
}
