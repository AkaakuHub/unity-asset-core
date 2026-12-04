import { evaluateUnityRuntimeAnimationClipScalars } from './evaluateUnityRuntimeAnimationClipScalars.js'
import { unityQuaternionFromEulerDegrees } from './unityEuler.js'

const transformTypeId = 4
const gameObjectTypeId = 1
const rectTransformTypeId = 224
const rendererTypeId = 25
const meshRendererTypeId = 23
const cameraTypeId = 20
const reflectionProbeTypeId = 215
const particleSystemTypeId = 198
const localPositionAttribute = 1
const localRotationAttribute = 2
const localScaleAttribute = 3
const localEulerRotationAttribute = 4
const activeAttribute = 2_086_281_974
const anchoredPositionXAttribute = 1_460_864_421
const anchoredPositionYAttribute = 538_195_251
const rendererEnabledAttribute = 3_305_885_265
const cameraFieldOfViewAttribute = 3_138_646_591
const cameraBackgroundColorAttributes = [544_695_226, 1_303_021_393, 1_036_022_750, 2_764_644_964]
const reflectionProbeIntensityAttribute = 2_049_372

export function evaluateUnityRuntimeSceneAnimation(scene, timeSeconds, selection = {}) {
    const tracks = selectTracks(scene, selection)
    const clips = animationClipsById(scene)
    return tracks.map(({ animator, track }) => {
        const clip = clips.get(track.clipId)
        if (!clip) throw new Error(`Runtime AnimationClip is absent: ${track.clipId}`)
        return evaluateUnityRuntimeSceneAnimationClip(
            scene,
            clip,
            animator.nodeId,
            timeSeconds,
            track.loop,
        )
    })
}

export function evaluateUnityRuntimeSceneAnimationTransition(scene, input) {
    for (const [label, value] of [
        ['source time', input.sourceTimeSeconds],
        ['target time', input.targetTimeSeconds],
        ['elapsed time', input.transitionElapsedTimeSeconds],
    ]) {
        if (!Number.isFinite(value) || value < 0) {
            throw new Error(`Runtime Animator transition ${label} is invalid`)
        }
    }
    const source = singleAnimatorTrack(
        scene,
        input.animatorRootNodeId,
        input.sourceTriggerName,
        'source',
    )
    const target = singleAnimatorTrack(
        scene,
        input.animatorRootNodeId,
        input.targetTriggerName,
        'target',
    )
    if (source.animator.nodeId !== target.animator.nodeId) {
        throw new Error('Runtime Animator transition players differ')
    }
    const transition = target.track.triggerTransitions.find(
        ({ triggerName }) => triggerName === input.targetTriggerName,
    )
    if (!transition) {
        throw new Error(`Runtime Animator trigger transition is absent: ${input.targetTriggerName}`)
    }
    const clips = animationClipsById(scene)
    const sourceClip = requiredAnimationClip(clips, source.track.clipId)
    const targetClip = requiredAnimationClip(clips, target.track.clipId)
    const durationSeconds = transition.hasFixedDuration
        ? transition.duration
        : transition.duration * sourceClip.muscleClip.stopTime
    const weight = durationSeconds === 0
        ? 1
        : Math.min(Math.max(input.transitionElapsedTimeSeconds / durationSeconds, 0), 1)
    return {
        sourceFrames: weight === 1
            ? []
            : [
                evaluateUnityRuntimeSceneAnimationClip(
                    scene,
                    sourceClip,
                    source.animator.nodeId,
                    input.sourceTimeSeconds,
                    source.track.loop,
                ),
            ],
        targetFrames: [
            evaluateUnityRuntimeSceneAnimationClip(
                scene,
                targetClip,
                target.animator.nodeId,
                input.targetTimeSeconds + transition.offset * targetClip.muscleClip.stopTime,
                target.track.loop,
            ),
        ],
        weight,
    }
}

export function resolveUnityRuntimeAnimatorTriggerSequence(scene, input) {
	if (!Number.isFinite(input.evaluationTimeSeconds) || input.evaluationTimeSeconds < 0) {
		throw new Error('Runtime Animator trigger sequence time is invalid')
	}
	let source = {
		triggerName: null,
		speed: 1,
		startedAtTimeSeconds: 0,
	}
	let active = null
	let transitionAvailableAtTimeSeconds = 0
	let previousRequestTimeSeconds = Number.NEGATIVE_INFINITY
	const pendingRequests = new Map()
	const startTransition = (request, startsAtTimeSeconds) => {
		const target = singleAnimatorTrack(
			scene,
			input.animatorRootNodeId,
			request.triggerName,
			'target',
		)
		const transition = requiredTriggerTransition(target.track, request.triggerName)
		if (source.triggerName === request.triggerName && !transition.canTransitionToSelf) {
			return false
		}
		const sourceTrack = singleAnimatorTrack(
			scene,
			input.animatorRootNodeId,
			source.triggerName,
			'source',
		)
		const durationSeconds = triggerTransitionDurationSeconds(
			scene,
			sourceTrack,
			transition,
		) / request.speed
		active = {
			source,
			target: {
				triggerName: request.triggerName,
				speed: request.speed,
				startedAtTimeSeconds: startsAtTimeSeconds,
			},
			startsAtTimeSeconds,
			interruptionSource: transition.interruptionSource,
		}
		source = active.target
		transitionAvailableAtTimeSeconds = startsAtTimeSeconds + durationSeconds
		return true
	}
	const startPendingTransitionsThrough = (timeSeconds) => {
		while (
			pendingRequests.size > 0 &&
			transitionAvailableAtTimeSeconds <= timeSeconds
		) {
			const entry = pendingRequests.entries().next().value
			if (!entry) throw new Error('Runtime Animator pending trigger is absent')
			const [triggerName, request] = entry
			pendingRequests.delete(triggerName)
			startTransition(request, transitionAvailableAtTimeSeconds)
		}
	}
	for (const request of input.requests) {
		if (
			request.triggerName.length === 0 ||
			!Number.isFinite(request.speed) ||
			request.speed <= 0 ||
			!Number.isFinite(request.requestedAtTimeSeconds) ||
			request.requestedAtTimeSeconds < previousRequestTimeSeconds
		) {
			throw new Error('Runtime Animator trigger sequence request is invalid')
		}
		previousRequestTimeSeconds = request.requestedAtTimeSeconds
		startPendingTransitionsThrough(
			Math.min(request.requestedAtTimeSeconds, input.evaluationTimeSeconds),
		)
		if (request.requestedAtTimeSeconds > input.evaluationTimeSeconds) break
		if (
			active !== null &&
			request.requestedAtTimeSeconds < transitionAvailableAtTimeSeconds
		) {
			if (active.interruptionSource !== 0) {
				throw new Error('Runtime Animator interruptible trigger sequence is unsupported')
			}
			pendingRequests.set(request.triggerName, request)
			continue
		}
		startTransition(request, request.requestedAtTimeSeconds)
	}
	startPendingTransitionsThrough(input.evaluationTimeSeconds)
	if (active === null) {
		throw new Error('Runtime Animator trigger sequence is empty')
	}
	return {
		sourceTriggerName: active.source.triggerName,
		sourceTimeSeconds:
			Math.max(input.evaluationTimeSeconds - active.source.startedAtTimeSeconds, 0) *
			active.source.speed,
		targetTriggerName: active.target.triggerName,
		targetTimeSeconds:
			Math.max(input.evaluationTimeSeconds - active.target.startedAtTimeSeconds, 0) *
			active.target.speed,
		transitionElapsedTimeSeconds:
			Math.max(input.evaluationTimeSeconds - active.startsAtTimeSeconds, 0) *
			active.target.speed,
	}
}

function requiredTriggerTransition(track, triggerName) {
	const transition = track.triggerTransitions.find(
		(candidate) => candidate.triggerName === triggerName,
	)
	if (!transition) {
		throw new Error(`Runtime Animator trigger transition is absent: ${triggerName}`)
	}
	return transition
}

function triggerTransitionDurationSeconds(scene, source, transition) {
	if (transition.hasFixedDuration) return transition.duration
	const sourceClip = requiredAnimationClip(
		animationClipsById(scene),
		source.track.clipId,
	)
	return transition.duration * sourceClip.muscleClip.stopTime
}

export function evaluateUnityRuntimeSceneAnimationClip(
    scene,
    clip,
    rootNodeId,
    timeSeconds,
    loop = false,
) {
    const duration = clip.muscleClip.stopTime
    if (!Number.isFinite(duration) || duration < 0) {
        throw new Error(
            `Runtime AnimationClip duration is invalid: name=${clip.name}; clipId=${clip.id}; rootNode=${rootNodeId}; startTime=${clip.muscleClip.startTime}; stopTime=${duration}; streamedCurves=${clip.muscleClip.clip.streamedClip.curveCount}; denseCurves=${clip.muscleClip.clip.denseClip.curveCount}; constantValues=${clip.muscleClip.clip.constantClip.values.length}; bindings=${clip.clipBindingConstant.genericBindings.length}`,
        )
    }
    const time = duration === 0
        ? 0
        : loop
            ? ((timeSeconds % duration) + duration) % duration
            : Math.min(Math.max(timeSeconds, 0), duration)
    const frame = clip.clipBindingConstant.genericBindings.length > 0
        ? evaluateSerializedClip(scene, rootNodeId, clip, time)
        : evaluateCurveClip(scene, rootNodeId, clip, time)
    return {
        animationPlayerNodeId: rootNodeId,
        clipId: clip.id,
        ...frame,
    }
}

function selectTracks(scene, selection) {
    const animatorRootNodeId = selection.animatorRootNodeId ?? null
    const clipName = selection.clipName ?? null
    const triggerName = selection.triggerName ?? null
    let selectionsByRoot = sceneTrackSelections.get(scene)
    if (!selectionsByRoot) {
        selectionsByRoot = new Map()
        sceneTrackSelections.set(scene, selectionsByRoot)
    }
    let selections = selectionsByRoot.get(animatorRootNodeId)
    if (!selections) {
        selections = { clips: new Map(), triggers: new Map() }
        selectionsByRoot.set(animatorRootNodeId, selections)
    }
    const choices = clipName === null ? selections.triggers : selections.clips
    const key = clipName === null ? triggerName : clipName
    const cached = choices.get(key)
    if (cached) return cached
    const tracks = resolveTracks(scene, animatorRootNodeId, clipName, triggerName)
    choices.set(key, tracks)
    return tracks
}

function resolveTracks(scene, animatorRootNodeId, clipName, triggerName) {
    const { parentByNode } = sceneHierarchy(scene)
    const animators = scene.animationPlayers.filter(({ nodeId }) =>
        animatorRootNodeId === null || isDescendant(nodeId, animatorRootNodeId, parentByNode),
    )
    if (clipName !== null) {
        const matches = animators.flatMap((animator) =>
            animator.tracks
                .filter((track) => track.clipName === clipName)
                .map((track) => ({ animator, track })),
        )
        if (matches.length === 0) {
            throw new Error(`Runtime AnimationClip is absent: ${clipName}`)
        }
        return matches
    }
    let matchedTrigger = triggerName === null
    const selected = []
    for (const animator of animators) {
        const triggered = triggerName === null
            ? undefined
            : animator.tracks.find(({ triggerTransitions }) =>
                triggerTransitions.some((transition) => transition.triggerName === triggerName),
            )
        if (triggered) {
            matchedTrigger = true
            selected.push({ animator, track: triggered })
            continue
        }
        const defaultTrack = animator.tracks.find(({ isDefault }) => isDefault)
        if (defaultTrack) selected.push({ animator, track: defaultTrack })
    }
    if (!matchedTrigger) {
        throw new Error(`Runtime Animator trigger is absent: ${triggerName}`)
    }
    return selected
}

function singleAnimatorTrack(scene, animatorRootNodeId, triggerName, label) {
    const tracks = selectTracks(scene, { animatorRootNodeId, triggerName })
    if (tracks.length !== 1) {
        throw new Error(`Runtime Animator transition ${label} must resolve exactly once`)
    }
    return tracks[0]
}

const sceneTrackSelections = new WeakMap()
const sceneAnimationClipIndexes = new WeakMap()

function animationClipsById(scene) {
    let clips = sceneAnimationClipIndexes.get(scene.animationClips)
    if (!clips) {
        clips = new Map()
        for (const clip of scene.animationClips) clips.set(clip.id, clip)
        sceneAnimationClipIndexes.set(scene.animationClips, clips)
    }
    return clips
}

function requiredAnimationClip(clips, clipId) {
    const clip = clips.get(clipId)
    if (!clip) throw new Error(`Runtime AnimationClip is absent: ${clipId}`)
    return clip
}

function evaluateSerializedClip(scene, animatorNodeId, clip, time) {
	const program = serializedClipProgram(scene, animatorNodeId, clip)
	const scalars = evaluateUnityRuntimeAnimationClipScalars(clip, time)
    const nodes = new Map()
    const renderers = []
    const cameras = []
    const reflectionProbes = []
    const materialFloats = []
    const components = []
    let scalarIndex = 0
	for (const source of program.bindings) {
		const { binding, node } = source
		if (node === null) {
			const width = source.missingScalarWidth
			for (let offset = 0; offset < width; offset += 1) {
				requiredScalar(scalars, scalarIndex + offset, clip.name)
			}
			scalarIndex += width
			continue
		}
		if (binding.typeId === gameObjectTypeId && binding.attribute === activeAttribute) {
			const target = nodes.get(node.id) ?? animationNodeState(node)
            target.active = requiredScalar(scalars, scalarIndex, clip.name) >= 0.5
            target.activeAnimated = true
            scalarIndex += 1
            nodes.set(node.id, target)
            continue
        }
        if (
            binding.typeId === rectTransformTypeId &&
            (binding.attribute === anchoredPositionXAttribute ||
                binding.attribute === anchoredPositionYAttribute)
		) {
			const target = nodes.get(node.id) ?? animationNodeState(node)
            const componentIndex = binding.attribute === anchoredPositionXAttribute ? 0 : 1
            target.position[componentIndex] = requiredScalar(scalars, scalarIndex, clip.name)
            scalarIndex += 1
            nodes.set(node.id, target)
            continue
		}
		if (binding.typeId === transformTypeId) {
			const target = nodes.get(node.id) ?? animationNodeState(node)
            if (binding.attribute === localPositionAttribute) {
                target.position = vector3Scalars(scalars, scalarIndex, clip.name)
                scalarIndex += 3
            } else if (binding.attribute === localRotationAttribute) {
                target.rotation = normalizedQuaternion(
                    quaternionScalars(scalars, scalarIndex, clip.name),
                    clip.name,
                )
                scalarIndex += 4
            } else if (binding.attribute === localScaleAttribute) {
                target.scale = vector3Scalars(scalars, scalarIndex, clip.name)
                scalarIndex += 3
			} else if (binding.attribute === localEulerRotationAttribute) {
				target.rotation = unityQuaternionFromEulerDegrees(
					vector3Scalars(scalars, scalarIndex, clip.name),
				)
				scalarIndex += 3
            } else {
                throw new Error(
                    `Runtime AnimationClip Transform binding is unsupported: ${clip.name}/${binding.attribute}`,
                )
            }
            nodes.set(node.id, target)
            continue
		}
		if (binding.typeId === rendererTypeId && binding.attribute === rendererEnabledAttribute) {
			renderers.push({
				rendererId: source.rendererId,
                enabled: requiredScalar(scalars, scalarIndex, clip.name) >= 0.5,
            })
            scalarIndex += 1
            continue
        }
		if (source.materialFloat) {
			materialFloats.push({
				rendererId: source.rendererId,
				attribute: binding.attribute,
				value: requiredScalar(scalars, scalarIndex, clip.name),
			})
			scalarIndex += 1
			continue
		}
        if (isCameraScalarBinding(binding)) {
            const value = requiredScalar(scalars, scalarIndex, clip.name)
            cameras.push({
                cameraId: source.cameraId,
                nodeId: node.id,
                ...(binding.attribute === cameraFieldOfViewAttribute
                    ? { fieldOfViewDegrees: value }
                    : { backgroundColor: { channel: cameraBackgroundColorAttributes.indexOf(binding.attribute), value } }),
            })
            scalarIndex += 1
            continue
        }
		if (
            binding.typeId === reflectionProbeTypeId &&
			binding.attribute === reflectionProbeIntensityAttribute
		) {
			reflectionProbes.push({
				reflectionProbeId: source.reflectionProbeId,
                nodeId: node.id,
                intensity: requiredScalar(scalars, scalarIndex, clip.name),
            })
            scalarIndex += 1
            continue
        }
		if (binding.typeId === 114 || isParticleSystemScalarBinding(binding)) {
			components.push({
				componentPathId: source.componentPathId,
				propertyName: null,
				attribute: binding.attribute,
				value: requiredScalar(scalars, scalarIndex, clip.name),
			})
			scalarIndex += 1
			continue
		}
        throw new Error(
            `Runtime AnimationClip binding is unsupported: ${clip.name}/${binding.typeId}/${binding.attribute}; node=${node.id}; path=${node.path}; scalarIndex=${scalarIndex}`,
        )
    }
	if (scalarIndex !== program.scalarCount) {
        throw new Error(`Runtime AnimationClip scalar count differs: ${clip.name}`)
    }
    return {
        nodes: [...nodes.values()],
        renderers,
        cameras,
        reflectionProbes,
        materials: [],
		materialFloats,
        components,
    }
}

function serializedClipProgram(scene, animatorNodeId, clip) {
	let programsByClip = serializedClipPrograms.get(scene)
	if (!programsByClip) {
		programsByClip = new WeakMap()
		serializedClipPrograms.set(scene, programsByClip)
	}
	let programsByRoot = programsByClip.get(clip)
	if (!programsByRoot) {
		programsByRoot = new Map()
		programsByClip.set(clip, programsByRoot)
	}
	const cached = programsByRoot.get(animatorNodeId)
	if (cached) return cached
	const nodeByPathHash = descendantNodesByPathHash(scene, animatorNodeId, clip.name)
	const materialFloatAttributes = new Set(scene.materialFloatAnimationAttributes)
	const bindings = clip.clipBindingConstant.genericBindings.map((binding) => {
		const materialFloat = binding.typeId === meshRendererTypeId &&
			binding.customType === 22 && materialFloatAttributes.has(binding.attribute)
		const node = nodeByPathHash.get(binding.path)
		if (!node) {
			return {
				binding,
				node: null,
				missingScalarWidth: missingBindingScalarWidth(binding, clip.name, materialFloat),
			}
		}
		let rendererId
		if (
			(binding.typeId === rendererTypeId && binding.attribute === rendererEnabledAttribute) ||
			materialFloat
		) {
			const matches = scene.renderers.filter(
				(renderer) =>
					renderer.nodeId === node.id &&
					(renderer.kind === 'static-mesh-renderer' ||
						renderer.kind === 'skinned-mesh-renderer'),
			)
			if (matches.length !== 1) {
				throw new Error(`Runtime AnimationClip Renderer is not exact: ${clip.name}/${node.path}`)
			}
			rendererId = matches[0].id
		}
		let reflectionProbeId
		let cameraId
		let componentPathId
		if (isCameraScalarBinding(binding)) {
			const matches = scene.cameras.filter((camera) => camera.nodeId === node.id)
			if (matches.length !== 1) {
				throw new Error(
					`Runtime AnimationClip Camera is not exact: ${clip.name}/${node.path}; matches=${matches.length}`,
				)
			}
			cameraId = matches[0].id
		}
		if (
			binding.typeId === reflectionProbeTypeId &&
			binding.attribute === reflectionProbeIntensityAttribute
		) {
			const matches = scene.serializedComponents.filter(
				(component) =>
					component.nodeId === node.id && component.className === 'ReflectionProbe',
			)
			if (matches.length !== 1) {
				throw new Error(
					`Runtime AnimationClip ReflectionProbe is not exact: ${clip.name}/${node.path}; matches=${matches.length}`,
				)
			}
			reflectionProbeId = matches[0].id
		}
		if (binding.typeId === 114) {
			componentPathId = resolveSerializedComponentPathId(
				scene,
				node.id,
				binding.scriptType,
				clip.name,
			)
		}
		if (isParticleSystemScalarBinding(binding)) {
			componentPathId = resolveParticleSystemPathId(scene, node.id, clip.name)
		}
		return {
			binding,
			node,
			rendererId,
			materialFloat,
			cameraId,
			reflectionProbeId,
			componentPathId,
		}
	})
	const program = {
		bindings,
		scalarCount:
			clip.muscleClip.clip.streamedClip.curveCount +
			clip.muscleClip.clip.denseClip.curveCount +
			clip.muscleClip.clip.constantClip.values.length,
	}
	programsByRoot.set(animatorNodeId, program)
	return program
}

function missingBindingScalarWidth(binding, clipName, materialFloat) {
	if (binding.typeId === transformTypeId) {
		if (binding.attribute === localRotationAttribute) return 4
		if (
			binding.attribute === localPositionAttribute ||
			binding.attribute === localScaleAttribute ||
			binding.attribute === localEulerRotationAttribute
		) return 3
	}
	if (
		(binding.typeId === gameObjectTypeId && binding.attribute === activeAttribute) ||
		(binding.typeId === rectTransformTypeId &&
			(binding.attribute === anchoredPositionXAttribute || binding.attribute === anchoredPositionYAttribute)) ||
		(binding.typeId === rendererTypeId && binding.attribute === rendererEnabledAttribute) ||
		materialFloat ||
		isCameraScalarBinding(binding) ||
		(binding.typeId === reflectionProbeTypeId && binding.attribute === reflectionProbeIntensityAttribute) ||
		binding.typeId === 114 ||
		isParticleSystemScalarBinding(binding)
	) return 1
	throw new Error(`Runtime AnimationClip path hash is unresolved: ${clipName}/${binding.path}`)
}

const serializedClipPrograms = new WeakMap()

function isCameraScalarBinding(binding) {
    return binding.typeId === cameraTypeId &&
        (binding.attribute === cameraFieldOfViewAttribute || cameraBackgroundColorAttributes.includes(binding.attribute))
}

function isParticleSystemScalarBinding(binding) {
	return binding.typeId === particleSystemTypeId && binding.customType === 27 &&
		binding.isPPtrCurve === 0 && binding.isIntCurve === 0 && binding.isSerializeReferenceCurve === 0
}

function resolveParticleSystemPathId(scene, nodeId, clipName) {
	const matches = scene.serializedComponents.filter(
		(component) => component.nodeId === nodeId && component.className === 'ParticleSystem',
	)
	if (matches.length !== 1) {
		throw new Error(
			`Runtime AnimationClip ParticleSystem target is not exact: ${clipName}/${nodeId}; matches=${matches.length}`,
		)
	}
	return matches[0].pathId
}

function evaluateCurveClip(scene, animatorNodeId, clip, time) {
    const nodeByPath = descendantNodesByPath(scene, animatorNodeId, clip.name)
    const positionCurves = curvesByPath(clip.positionCurves)
    const rotationCurves = curvesByPath(clip.rotationCurves)
    const eulerCurves = curvesByPath(clip.eulerCurves)
    const scaleCurves = curvesByPath(clip.scaleCurves)
    for (const path of rotationCurves.keys()) {
        if (eulerCurves.has(path)) {
            throw new Error(`Runtime AnimationClip rotation is ambiguous: ${clip.name}/${path}`)
        }
    }
    const paths = new Set([
        ...positionCurves.keys(),
        ...rotationCurves.keys(),
        ...eulerCurves.keys(),
        ...scaleCurves.keys(),
    ])
    const nodes = [...paths].map((path) => {
        const node = nodeByPath.get(path)
        if (!node) throw new Error(`Runtime AnimationClip path is unresolved: ${clip.name}/${path}`)
        const position = sampleVector3(positionCurves.get(path), time, node.position)
        const rotation = eulerCurves.has(path)
            ? unityQuaternionFromEulerDegrees(sampleVector3(eulerCurves.get(path), time, [0, 0, 0]))
            : sampleQuaternion(rotationCurves.get(path), time, node.rotation, clip.name)
        return {
            nodeId: node.id,
            active: node.active,
            activeAnimated: false,
            position,
            rotation,
            scale: sampleVector3(scaleCurves.get(path), time, node.scale),
        }
    })
	const floatCurves = evaluateFloatCurves(scene, animatorNodeId, clip, time)
    return {
        nodes,
        renderers: [],
        cameras: [],
        reflectionProbes: [],
		materials: floatCurves.materials,
		materialFloats: [],
		components: floatCurves.components,
    }
}

function animationNodeState(node) {
    return {
        nodeId: node.id,
        active: node.active,
        activeAnimated: false,
        position: node.rectTransform
            ? [node.rectTransform.anchoredPosition[0], node.rectTransform.anchoredPosition[1], node.position[2]]
            : [...node.position],
        rotation: [...node.rotation],
        scale: [...node.scale],
    }
}

function evaluateFloatCurves(scene, animationPlayerNodeId, clip, time) {
    const nodeByPath = descendantNodesByPath(scene, animationPlayerNodeId, clip.name)
    const transforms = new Map()
	const components = []
	let componentPathIds
    for (const source of clip.floatCurves) {
		const node = nodeByPath.get(source.path)
		if (!node) {
			throw new Error(`Runtime AnimationClip path is unresolved: ${clip.name}/${source.path}`)
		}
		if (source.classId === 114) {
			componentPathIds ??= curveComponentPathIds(
				scene,
				animationPlayerNodeId,
				clip,
			)
			components.push({
				componentPathId: componentPathIds.get(source),
				propertyName: source.attribute,
				attribute: null,
				value: sampleScalarCurve(source.curve.keyframes, time),
			})
			continue
		}
        const match = /^material\.(.+)_ST\.([xyzw])$/.exec(source.attribute)
        if (!match) {
            throw new Error(
                `Runtime AnimationClip float curve is unsupported: ${clip.name}/${source.attribute}`,
            )
        }
        const propertyName = match[1]
        const component = match[2]
        const renderers = scene.renderers.filter(
            (renderer) =>
                renderer.nodeId === node.id &&
                (renderer.kind === 'static-mesh-renderer' ||
                    renderer.kind === 'skinned-mesh-renderer'),
        )
        if (renderers.length !== 1) {
            throw new Error(`Runtime AnimationClip Renderer is not exact: ${clip.name}/${node.path}`)
        }
        const renderer = renderers[0]
        const key = `${renderer.id}:${propertyName}`
        const target = transforms.get(key) ?? {
            rendererId: renderer.id,
            propertyName,
            scaleOffset: [undefined, undefined, undefined, undefined],
        }
        const componentIndex = { x: 0, y: 1, z: 2, w: 3 }[component]
        if (target.scaleOffset[componentIndex] !== undefined) {
            throw new Error(
                `Runtime AnimationClip material curve is duplicated: ${clip.name}/${source.attribute}`,
            )
        }
        target.scaleOffset[componentIndex] = sampleScalarCurve(source.curve.keyframes, time)
        transforms.set(key, target)
    }
	const materials = [...transforms.values()].map((target) => {
        if (target.scaleOffset.some((value) => value === undefined)) {
            throw new Error(
                `Runtime AnimationClip material transform is incomplete: ${clip.name}/${target.propertyName}`,
            )
        }
        return target
    })
	return { materials, components }
}

const curveComponentPathIdPrograms = new WeakMap()

function curveComponentPathIds(scene, animationPlayerNodeId, clip) {
	let programsByClip = curveComponentPathIdPrograms.get(scene)
	if (!programsByClip) {
		programsByClip = new WeakMap()
		curveComponentPathIdPrograms.set(scene, programsByClip)
	}
	let programsByRoot = programsByClip.get(clip)
	if (!programsByRoot) {
		programsByRoot = new Map()
		programsByClip.set(clip, programsByRoot)
	}
	const cached = programsByRoot.get(animationPlayerNodeId)
	if (cached) return cached
	const nodeByPath = descendantNodesByPath(scene, animationPlayerNodeId, clip.name)
	const componentPathIds = new Map()
	for (const source of clip.floatCurves) {
		if (source.classId !== 114) continue
		const node = nodeByPath.get(source.path)
		if (!node) {
			throw new Error(`Runtime AnimationClip path is unresolved: ${clip.name}/${source.path}`)
		}
		componentPathIds.set(
			source,
			resolveSerializedComponentPathId(
				scene,
				node.id,
				source.scriptType,
				clip.name,
			),
		)
	}
	programsByRoot.set(animationPlayerNodeId, componentPathIds)
	return componentPathIds
}

function resolveSerializedComponentPathId(scene, nodeId, scriptType, clipName) {
	if (typeof scriptType !== 'string') {
		throw new Error(`Runtime AnimationClip script type is unresolved: ${clipName}`)
	}
	const matches = scene.serializedComponents.filter(
		(component) => component.nodeId === nodeId && component.scriptType === scriptType,
	)
	if (matches.length !== 1) {
		throw new Error(
			`Runtime AnimationClip MonoBehaviour target is not exact: ${clipName}/${nodeId}; matches=${matches.length}`,
		)
	}
	return matches[0].pathId
}

function descendantNodesByPath(scene, animatorNodeId, clipName) {
	return descendantNodeMaps(scene, animatorNodeId, clipName).byPath
}

function descendantNodesByPathHash(scene, animatorNodeId, clipName) {
	return descendantNodeMaps(scene, animatorNodeId, clipName).byPathHash
}

function sceneHierarchy(scene) {
	let hierarchy = sceneHierarchyCaches.get(scene)
	if (!hierarchy) {
		hierarchy = {
			parentByNode: new Map(scene.nodes.map((node) => [node.id, node.parentId])),
			namesByNode: new Map(scene.nodes.map((node) => [node.id, node.name])),
			descendantsByRoot: new Map(),
		}
		sceneHierarchyCaches.set(scene, hierarchy)
	}
	return hierarchy
}

function descendantNodeMaps(scene, animatorNodeId, clipName) {
	const hierarchy = sceneHierarchy(scene)
	const cached = hierarchy.descendantsByRoot.get(animatorNodeId)
	if (cached) return cached
	const byPath = new Map()
	const byPathHash = new Map()
	for (const node of scene.nodes) {
		if (!isDescendant(node.id, animatorNodeId, hierarchy.parentByNode)) continue
		const path = relativePath(
			node.id,
			animatorNodeId,
			hierarchy.parentByNode,
			hierarchy.namesByNode,
		)
		if (byPath.has(path)) {
			throw new Error(`Runtime AnimationClip path is ambiguous: ${clipName}/${path}`)
		}
		byPath.set(path, node)
		const hash = unityCrc32(path)
		if (byPathHash.has(hash)) {
			throw new Error(`Runtime AnimationClip path hash is ambiguous: ${clipName}/${hash}`)
		}
		byPathHash.set(hash, node)
	}
	const result = { byPath, byPathHash }
	hierarchy.descendantsByRoot.set(animatorNodeId, result)
	return result
}

const sceneHierarchyCaches = new WeakMap()

function isDescendant(nodeId, ancestorId, parentByNode) {
    const visited = new Set()
    let current = nodeId
    while (current !== null) {
        if (current === ancestorId) return true
        if (visited.has(current)) throw new Error('Runtime Animator hierarchy is cyclic')
        visited.add(current)
        const parent = parentByNode.get(current)
        if (parent === undefined) throw new Error(`Runtime Animator node is absent: ${current}`)
        current = parent
    }
    return false
}

function relativePath(nodeId, ancestorId, parentByNode, namesByNode) {
    const names = []
    let current = nodeId
    while (current !== ancestorId) {
        if (current === null) throw new Error('Runtime Animator hierarchy is invalid')
        const name = namesByNode.get(current)
        if (name === undefined) throw new Error(`Runtime Animator node name is absent: ${current}`)
        names.push(name)
        current = parentByNode.get(current) ?? null
    }
    return names.reverse().join('/')
}

function curvesByPath(curves) {
    const result = new Map()
    for (const curve of curves) {
        if (result.has(curve.path)) {
            throw new Error(`Runtime AnimationClip curve path is duplicated: ${curve.path}`)
        }
        result.set(curve.path, curve)
    }
    return result
}

function sampleVector3(source, time, fallback) {
    if (!source) return [...fallback]
    const value = sampleCurve(source.curve.keyframes, time, ['x', 'y', 'z'])
    return [value.x, value.y, value.z]
}

function sampleQuaternion(source, time, fallback, clipName) {
    if (!source) return [...fallback]
    return normalizedQuaternion(
        sampleCurve(source.curve.keyframes, time, ['x', 'y', 'z', 'w']),
        clipName,
    )
}

function sampleCurve(keyframes, time, keys) {
    const first = keyframes[0]
    const last = keyframes.at(-1)
    if (!first || !last) throw new Error('Runtime AnimationClip curve has no keyframes')
    if (time <= first.time) return first.value
    if (time >= last.time) return last.value
    const upperIndex = keyframes.findIndex((keyframe) => keyframe.time >= time)
    const upper = keyframes[upperIndex]
    const lower = keyframes[upperIndex - 1]
    if (!upper || !lower) throw new Error('Runtime AnimationClip keyframe interval is invalid')
    const span = upper.time - lower.time
    const t = (time - lower.time) / span
    const h00 = 2 * t ** 3 - 3 * t ** 2 + 1
    const h10 = t ** 3 - 2 * t ** 2 + t
    const h01 = -2 * t ** 3 + 3 * t ** 2
    const h11 = t ** 3 - t ** 2
    return Object.fromEntries(
        keys.map((key) => [
            key,
            h00 * lower.value[key] +
                h10 * span * lower.outSlope[key] +
                h01 * upper.value[key] +
                h11 * span * upper.inSlope[key],
        ]),
    )
}

function sampleScalarCurve(keyframes, time) {
    const first = keyframes[0]
    const last = keyframes.at(-1)
    if (!first || !last) throw new Error('Runtime AnimationClip curve has no keyframes')
    if (time <= first.time) return first.value
    if (time >= last.time) return last.value
    const upperIndex = keyframes.findIndex((keyframe) => keyframe.time >= time)
    const upper = keyframes[upperIndex]
    const lower = keyframes[upperIndex - 1]
    if (!upper || !lower) throw new Error('Runtime AnimationClip keyframe interval is invalid')
    const span = upper.time - lower.time
    const t = (time - lower.time) / span
    const h00 = 2 * t ** 3 - 3 * t ** 2 + 1
    const h10 = t ** 3 - 2 * t ** 2 + t
    const h01 = -2 * t ** 3 + 3 * t ** 2
    const h11 = t ** 3 - t ** 2
    return (
        h00 * lower.value +
        h10 * span * lower.outSlope +
        h01 * upper.value +
        h11 * span * upper.inSlope
    )
}

function vector3Scalars(scalars, index, clipName) {
    return [
        requiredScalar(scalars, index, clipName),
        requiredScalar(scalars, index + 1, clipName),
        requiredScalar(scalars, index + 2, clipName),
    ]
}

function quaternionScalars(scalars, index, clipName) {
    return [
        requiredScalar(scalars, index, clipName),
        requiredScalar(scalars, index + 1, clipName),
        requiredScalar(scalars, index + 2, clipName),
        requiredScalar(scalars, index + 3, clipName),
    ]
}

function requiredScalar(scalars, index, clipName) {
    const value = scalars.get(index)
    if (value === undefined || !Number.isFinite(value)) {
        throw new Error(`Runtime AnimationClip scalar is absent: ${clipName}/${index}`)
    }
    return value
}

function normalizedQuaternion(value, clipName) {
    const array = Array.isArray(value) ? value : [value.x, value.y, value.z, value.w]
    const length = Math.hypot(...array)
    if (!Number.isFinite(length) || length === 0) {
        throw new Error(`Runtime AnimationClip quaternion is invalid: ${clipName}`)
    }
    return array.map((component) => component / length)
}

function unityCrc32(value) {
    let crc = 0xffff_ffff
    for (const byte of new TextEncoder().encode(value)) {
        crc ^= byte
        for (let bit = 0; bit < 8; bit++) {
            crc = (crc >>> 1) ^ (crc & 1 ? 0xedb8_8320 : 0)
        }
    }
    return (crc ^ 0xffff_ffff) >>> 0
}
