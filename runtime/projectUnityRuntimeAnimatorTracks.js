function uniqueNamesById(tos) {
    const names = new Map()
    for (const { key, value } of tos) {
        const values = names.get(key) ?? new Set()
        values.add(value)
        names.set(key, values)
    }
    return names
}

function requiredName(namesById, id, label) {
    const names = namesById.get(id)
    if (!names || names.size !== 1) {
        throw new Error(`${label} must resolve to exactly one AnimatorController TOS value`)
    }
    return names.values().next().value
}

function stateClip(state, clips) {
    const clipIndex = state.blendTreeConstants
        .flatMap(({ nodes }) => nodes)
        .map(({ clipID }) => clipID)
        .find((index) => index < clips.length)
    return clipIndex === undefined ? null : clips[clipIndex] ?? null
}

export function projectUnityRuntimeAnimatorTracks(animators) {
    return animators.flatMap(({ projection, controller, clips }) => {
        if (!projection.enabled) return []
        const layer = controller.controller.layers[0]
        if (!layer) return []
        const stateMachine = controller.controller.stateMachines[layer.stateMachineIndex]
        if (!stateMachine) {
            throw new Error(`Animator state machine is unresolved: ${controller.name}`)
        }
        if (stateMachine.stateConstants.length === 0 && clips.length === 0) return []
        if (!stateMachine.stateConstants[stateMachine.defaultState]) {
            throw new Error(`Animator default state is unresolved: ${controller.name}`)
        }
        const namesById = uniqueNamesById(controller.tos)
        const triggerNameById = new Map(
            controller.controller.values.values
                .filter(({ type }) => type === 9)
                .map(({ id }, index) => [
                    id,
                    requiredName(namesById, id, `Animator trigger ${index}`),
                ]),
        )
        const triggerTransitionsByState = new Map()
        for (const transition of [
            ...stateMachine.anyStateTransitionConstants,
            ...stateMachine.stateConstants.flatMap(({ transitionConstants }) =>
                transitionConstants,
            ),
        ]) {
            if (transition.conditionConstants.length !== 1) continue
            const condition = transition.conditionConstants[0]
            if (!condition || condition.conditionMode !== 1) continue
            const triggerName = triggerNameById.get(condition.eventID)
            if (!triggerName) continue
            const transitions = triggerTransitionsByState.get(transition.destinationState) ?? []
            const existing = transitions.find((candidate) => candidate.triggerName === triggerName)
            const projected = {
                triggerName,
                duration: transition.transitionDuration,
                offset: transition.transitionOffset,
                hasFixedDuration: transition.hasFixedDuration,
				interruptionSource: transition.interruptionSource,
				orderedInterruption: transition.orderedInterruption,
				canTransitionToSelf: transition.canTransitionToSelf,
            }
            if (existing && (
                existing.duration !== projected.duration ||
                existing.offset !== projected.offset ||
				existing.hasFixedDuration !== projected.hasFixedDuration ||
				existing.interruptionSource !== projected.interruptionSource ||
				existing.orderedInterruption !== projected.orderedInterruption ||
				existing.canTransitionToSelf !== projected.canTransitionToSelf
            )) {
                throw new Error(`Animator trigger transition is ambiguous: ${controller.name}/${triggerName}`)
            }
            if (!existing) transitions.push(projected)
            triggerTransitionsByState.set(transition.destinationState, transitions)
        }
        const tracksByClip = new Map()
        for (const [stateIndex, state] of stateMachine.stateConstants.entries()) {
            const isDefault = stateIndex === stateMachine.defaultState
            const triggerTransitions = triggerTransitionsByState.get(stateIndex) ?? []
            if (!isDefault && triggerTransitions.length === 0) continue
            const clip = stateClip(state, clips)
            if (!clip) continue
            const loop = clip.muscleClip.loopTime || state.loop
            const current = tracksByClip.get(clip.id)
            if (current && current.loop !== loop) {
                throw new Error(`Animator clip loop is ambiguous: ${controller.name}/${clip.name}`)
            }
            tracksByClip.set(clip.id, {
                clipId: clip.id,
                clipName: clip.name,
                isDefault: isDefault || (current?.isDefault ?? false),
                triggerTransitions: mergeTriggerTransitions(
                    current?.triggerTransitions ?? [],
                    triggerTransitions,
                    controller.name,
                ),
                loop,
            })
        }
        return [{ ...projection, tracks: [...tracksByClip.values()] }]
    })
}

function mergeTriggerTransitions(current, added, controllerName) {
    const transitions = new Map(current.map((transition) => [transition.triggerName, transition]))
    for (const transition of added) {
        const existing = transitions.get(transition.triggerName)
        if (existing && (
            existing.duration !== transition.duration ||
            existing.offset !== transition.offset ||
			existing.hasFixedDuration !== transition.hasFixedDuration ||
			existing.interruptionSource !== transition.interruptionSource ||
			existing.orderedInterruption !== transition.orderedInterruption ||
			existing.canTransitionToSelf !== transition.canTransitionToSelf
        )) {
            throw new Error(
                `Animator trigger transition is ambiguous: ${controllerName}/${transition.triggerName}`,
            )
        }
        transitions.set(transition.triggerName, transition)
    }
    return [...transitions.values()]
}
