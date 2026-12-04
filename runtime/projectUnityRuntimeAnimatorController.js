import {
    projectVector3,
    projectVector4,
    requiredArray,
    requiredObject,
} from './animationClip/projectUnityAnimationValues.js'

export function projectUnityRuntimeAnimatorController(typeTree, input) {
    const value = requiredObject(typeTree, [
        'm_Name',
        'm_ControllerSize',
        'm_Controller',
        'm_TOS',
        'm_AnimationClips',
        'm_StateMachineBehaviourVectorDescription',
        'm_StateMachineBehaviours',
        'm_MultiThreadedStateMachine',
    ], 'AnimatorController')
    const controller = requiredObject(value.m_Controller, [
        'm_LayerArray',
        'm_StateMachineArray',
        'm_Values',
        'm_DefaultValues',
    ], 'AnimatorController compiled controller')
    const layers = requiredArray(controller.m_LayerArray, 'AnimatorController layers').map(projectLayer)
    const stateMachines = requiredArray(
        controller.m_StateMachineArray,
        'AnimatorController state machines',
    ).map(projectStateMachine)
    const values = projectValues(controller.m_Values)
    const defaultValues = projectDefaultValues(controller.m_DefaultValues)
    const tos = projectTos(value.m_TOS)
    return {
        ...input.identity,
        name: value.m_Name,
        controllerSize: value.m_ControllerSize,
        compiledController: { layers, stateMachines, values, defaultValues },
        tos,
        animationClips: requiredArray(
            value.m_AnimationClips,
            'AnimatorController AnimationClips',
        ).map((pointer) => projectControllerPPtr(pointer, 'AnimatorController AnimationClip')),
        stateMachineBehaviourVectorDescription: projectBehaviourVectorDescription(
            value.m_StateMachineBehaviourVectorDescription,
        ),
        stateMachineBehaviours: requiredArray(
            value.m_StateMachineBehaviours,
            'AnimatorController state machine behaviours',
        ).map((pointer) => projectControllerPPtr(pointer, 'AnimatorController state machine behaviour')),
        multiThreadedStateMachine: value.m_MultiThreadedStateMachine,
        externals: input.externals.map((external) => ({ ...external })),
        dependencyLabels: [...input.dependencyLabels],
        semantic: projectSemantic(values, defaultValues, layers, stateMachines, tos),
    }
}

function projectLayer(value) {
    const layer = unwrap(value, [
        'm_StateMachineIndex',
        'm_StateMachineSynchronizedLayerIndex',
        'm_BodyMask',
        'm_SkeletonMask',
        'm_Binding',
        '(int&)m_LayerBlendingMode',
        'm_DefaultWeight',
        'm_IKPass',
        'm_SyncedLayerAffectsTiming',
    ], 'AnimatorController layer')
    const bodyMask = requiredObject(layer.m_BodyMask, ['word0', 'word1', 'word2'], 'AnimatorController body mask')
    const skeletonMask = unwrap(layer.m_SkeletonMask, ['m_Data'], 'AnimatorController skeleton mask')
    return {
        stateMachineIndex: layer.m_StateMachineIndex,
        stateMachineSynchronizedLayerIndex: layer.m_StateMachineSynchronizedLayerIndex,
        bodyMask: { word0: bodyMask.word0, word1: bodyMask.word1, word2: bodyMask.word2 },
        skeletonMask: requiredArray(skeletonMask.m_Data, 'AnimatorController skeleton mask data').map(
            (item) => {
                const element = requiredObject(
                    item,
                    ['m_PathHash', 'm_Weight'],
                    'AnimatorController skeleton mask element',
                )
                return { pathHash: element.m_PathHash, weight: element.m_Weight }
            },
        ),
        binding: layer.m_Binding,
        layerBlendingMode: layer['(int&)m_LayerBlendingMode'],
        defaultWeight: layer.m_DefaultWeight,
        ikPass: layer.m_IKPass,
        syncedLayerAffectsTiming: layer.m_SyncedLayerAffectsTiming,
    }
}

function projectStateMachine(value) {
    const machine = unwrap(value, [
        'm_StateConstantArray',
        'm_AnyStateTransitionConstantArray',
        'm_SelectorStateConstantArray',
        'm_DefaultState',
        'm_SynchronizedLayerCount',
    ], 'AnimatorController state machine')
    return {
        states: requiredArray(machine.m_StateConstantArray, 'AnimatorController states').map(projectState),
        anyStateTransitions: requiredArray(
            machine.m_AnyStateTransitionConstantArray,
            'AnimatorController any-state transitions',
        ).map(projectTransition),
        selectorStates: requiredArray(
            machine.m_SelectorStateConstantArray,
            'AnimatorController selector states',
        ).map(projectSelectorState),
        defaultState: machine.m_DefaultState,
        synchronizedLayerCount: machine.m_SynchronizedLayerCount,
    }
}

function projectState(value) {
    const state = unwrap(value, [
        'm_TransitionConstantArray',
        'm_BlendTreeConstantIndexArray',
        'm_BlendTreeConstantArray',
        'm_NameID',
        'm_PathID',
        'm_FullPathID',
        'm_TagID',
        'm_SpeedParamID',
        'm_MirrorParamID',
        'm_CycleOffsetParamID',
        'm_TimeParamID',
        'm_Speed',
        'm_CycleOffset',
        'm_IKOnFeet',
        'm_WriteDefaultValues',
        'm_Loop',
        'm_Mirror',
    ], 'AnimatorController state')
    return {
        transitions: requiredArray(state.m_TransitionConstantArray, 'AnimatorController transitions').map(
            projectTransition,
        ),
        blendTreeConstantIndices: [
            ...requiredArray(state.m_BlendTreeConstantIndexArray, 'AnimatorController blend tree indices'),
        ],
        blendTrees: requiredArray(
            state.m_BlendTreeConstantArray,
            'AnimatorController blend trees',
        ).map(projectBlendTree),
        nameId: state.m_NameID,
        pathId: state.m_PathID,
        fullPathId: state.m_FullPathID,
        tagId: state.m_TagID,
        speedParamId: state.m_SpeedParamID,
        mirrorParamId: state.m_MirrorParamID,
        cycleOffsetParamId: state.m_CycleOffsetParamID,
        timeParamId: state.m_TimeParamID,
        speed: state.m_Speed,
        cycleOffset: state.m_CycleOffset,
        ikOnFeet: state.m_IKOnFeet,
        writeDefaultValues: state.m_WriteDefaultValues,
        loop: state.m_Loop,
        mirror: state.m_Mirror,
    }
}

function projectTransition(value) {
    const transition = unwrap(value, [
        'm_ConditionConstantArray',
        'm_DestinationState',
        'm_FullPathID',
        'm_ID',
        'm_UserID',
        'm_TransitionDuration',
        'm_TransitionOffset',
        'm_ExitTime',
        'm_HasExitTime',
        'm_HasFixedDuration',
        'm_InterruptionSource',
        'm_OrderedInterruption',
        'm_CanTransitionToSelf',
    ], 'AnimatorController transition')
    return {
        conditions: requiredArray(
            transition.m_ConditionConstantArray,
            'AnimatorController transition conditions',
        ).map(projectCondition),
        destinationState: transition.m_DestinationState,
        fullPathId: transition.m_FullPathID,
        id: transition.m_ID,
        userId: transition.m_UserID,
        transitionDuration: transition.m_TransitionDuration,
        transitionOffset: transition.m_TransitionOffset,
        exitTime: transition.m_ExitTime,
        hasExitTime: transition.m_HasExitTime,
        hasFixedDuration: transition.m_HasFixedDuration,
        interruptionSource: transition.m_InterruptionSource,
        orderedInterruption: transition.m_OrderedInterruption,
        canTransitionToSelf: transition.m_CanTransitionToSelf,
    }
}

function projectCondition(value) {
    const condition = unwrap(value, [
        'm_ConditionMode',
        'm_EventID',
        'm_EventThreshold',
        'm_ExitTime',
    ], 'AnimatorController condition')
    return {
        conditionMode: condition.m_ConditionMode,
        eventId: condition.m_EventID,
        eventThreshold: condition.m_EventThreshold,
        exitTime: condition.m_ExitTime,
    }
}

function projectBlendTree(value) {
    const tree = unwrap(value, ['m_NodeArray'], 'AnimatorController blend tree')
    return {
        nodes: requiredArray(tree.m_NodeArray, 'AnimatorController blend tree nodes').map(projectBlendTreeNode),
    }
}

function projectBlendTreeNode(value) {
    const node = unwrap(value, [
        'm_BlendType',
        'm_BlendEventID',
        'm_BlendEventYID',
        'm_ChildIndices',
        'm_Blend1dData',
        'm_Blend2dData',
        'm_BlendDirectData',
        'm_ClipID',
        'm_Duration',
        'm_CycleOffset',
        'm_Mirror',
    ], 'AnimatorController blend tree node')
    const blend1d = unwrap(node.m_Blend1dData, ['m_ChildThresholdArray'], 'AnimatorController 1D blend')
    const blend2d = unwrap(node.m_Blend2dData, [
        'm_ChildPositionArray',
        'm_ChildMagnitudeArray',
        'm_ChildPairVectorArray',
        'm_ChildPairAvgMagInvArray',
        'm_ChildNeighborListArray',
    ], 'AnimatorController 2D blend')
    const direct = unwrap(
        node.m_BlendDirectData,
        ['m_ChildBlendEventIDArray', 'm_NormalizedBlendValues'],
        'AnimatorController direct blend',
    )
    return {
        blendType: node.m_BlendType,
        blendEventId: node.m_BlendEventID,
        blendEventYId: node.m_BlendEventYID,
        childIndices: [...requiredArray(node.m_ChildIndices, 'AnimatorController blend child indices')],
        blend1dData: {
            childThresholds: [
                ...requiredArray(blend1d.m_ChildThresholdArray, 'AnimatorController blend thresholds'),
            ],
        },
        blend2dData: {
            childPositions: requiredArray(
                blend2d.m_ChildPositionArray,
                'AnimatorController blend child positions',
            ).map((item) => projectVector2(item, 'AnimatorController blend child position')),
            childMagnitudes: [
                ...requiredArray(blend2d.m_ChildMagnitudeArray, 'AnimatorController blend child magnitudes'),
            ],
            childPairVectors: requiredArray(
                blend2d.m_ChildPairVectorArray,
                'AnimatorController blend child pair vectors',
            ).map((item) => projectVector2(item, 'AnimatorController blend child pair vector')),
            childPairAverageMagnitudeInverses: [
                ...requiredArray(
                    blend2d.m_ChildPairAvgMagInvArray,
                    'AnimatorController blend child pair average magnitude inverses',
                ),
            ],
            childNeighborLists: requiredArray(
                blend2d.m_ChildNeighborListArray,
                'AnimatorController blend child neighbor lists',
            ).map((item) => {
                const list = requiredObject(item, ['m_NeighborArray'], 'AnimatorController neighbor list')
                return [...requiredArray(list.m_NeighborArray, 'AnimatorController neighbors')]
            }),
        },
        blendDirectData: {
            childBlendEventIds: [
                ...requiredArray(direct.m_ChildBlendEventIDArray, 'AnimatorController direct blend event IDs'),
            ],
            normalizedBlendValues: direct.m_NormalizedBlendValues,
        },
        clipId: node.m_ClipID,
        duration: node.m_Duration,
        cycleOffset: node.m_CycleOffset,
        mirror: node.m_Mirror,
    }
}

function projectSelectorState(value) {
    const state = unwrap(
        value,
        ['m_TransitionConstantArray', 'm_FullPathID', 'm_IsEntry'],
        'AnimatorController selector state',
    )
    return {
        transitions: requiredArray(
            state.m_TransitionConstantArray,
            'AnimatorController selector transitions',
        ).map((item) => {
            const transition = unwrap(
                item,
                ['m_Destination', 'm_ConditionConstantArray'],
                'AnimatorController selector transition',
            )
            return {
                destination: transition.m_Destination,
                conditions: requiredArray(
                    transition.m_ConditionConstantArray,
                    'AnimatorController selector conditions',
                ).map(projectCondition),
            }
        }),
        fullPathId: state.m_FullPathID,
        isEntry: state.m_IsEntry,
    }
}

function projectValues(value) {
    const values = unwrap(value, ['m_ValueArray'], 'AnimatorController values')
    return requiredArray(values.m_ValueArray, 'AnimatorController value array').map((item) => {
        const entry = requiredObject(item, ['m_ID', 'm_Type', 'm_Index'], 'AnimatorController value')
        return { id: entry.m_ID, type: entry.m_Type, index: entry.m_Index }
    })
}

function projectDefaultValues(value) {
    const defaults = unwrap(value, [
        'm_PositionValues',
        'm_QuaternionValues',
        'm_ScaleValues',
        'm_FloatValues',
        'm_IntValues',
        'm_BoolValues',
    ], 'AnimatorController default values')
    return {
        positions: requiredArray(defaults.m_PositionValues, 'AnimatorController default positions').map(
            (item) => projectVector3(item, 'AnimatorController default position'),
        ),
        quaternions: requiredArray(
            defaults.m_QuaternionValues,
            'AnimatorController default quaternions',
        ).map((item) => projectVector4(item, 'AnimatorController default quaternion')),
        scales: requiredArray(defaults.m_ScaleValues, 'AnimatorController default scales').map(
            (item) => projectVector3(item, 'AnimatorController default scale'),
        ),
        floats: [...requiredArray(defaults.m_FloatValues, 'AnimatorController default floats')],
        ints: [...requiredArray(defaults.m_IntValues, 'AnimatorController default ints')],
        bools: [...requiredArray(defaults.m_BoolValues, 'AnimatorController default bools')],
    }
}

function projectTos(value) {
    return requiredArray(value, 'AnimatorController TOS').map((pair) => {
        if (!Array.isArray(pair) || pair.length !== 2) {
            throw new Error('Unity AnimatorController TOS entry must contain two values')
        }
        return { id: pair[0], value: pair[1] }
    })
}

function projectBehaviourVectorDescription(value) {
    const description = requiredObject(value, [
        'm_StateMachineBehaviourRanges',
        'm_StateMachineBehaviourIndices',
    ], 'AnimatorController state machine behaviour vector description')
    return {
        ranges: requiredArray(
            description.m_StateMachineBehaviourRanges,
            'AnimatorController state machine behaviour ranges',
        ).map((pair) => {
            if (!Array.isArray(pair) || pair.length !== 2) {
                throw new Error('Unity AnimatorController behaviour range must contain two values')
            }
            const key = requiredObject(pair[0], ['m_StateID', 'm_LayerIndex'], 'AnimatorController state key')
            const range = requiredObject(pair[1], ['m_StartIndex', 'm_Count'], 'AnimatorController state range')
            return {
                stateId: key.m_StateID,
                layerIndex: key.m_LayerIndex,
                startIndex: range.m_StartIndex,
                count: range.m_Count,
            }
        }),
        indices: [
            ...requiredArray(
                description.m_StateMachineBehaviourIndices,
                'AnimatorController state machine behaviour indices',
            ),
        ],
    }
}

function projectSemantic(values, defaults, layers, stateMachines, tos) {
    const names = new Map()
    for (const entry of tos) {
        const matches = names.get(entry.id) ?? new Set()
        matches.add(entry.value)
        names.set(entry.id, matches)
    }
    const name = (id, label) => {
        const matches = names.get(id)
        if (!matches || matches.size !== 1) {
            throw new Error(`Unity ${label} ID must resolve to exactly one AnimatorController TOS value`)
        }
        return matches.values().next().value
    }
    return {
        parameters: values.map((value, index) => {
            const definition = parameterDefault(defaults, value.type)
            const defaultValue = definition.values[value.index]
            if (defaultValue === undefined) {
                throw new Error(`Unity AnimatorController parameter ${index} default index is out of range`)
            }
            return {
                index,
                name: name(value.id, `AnimatorController parameter ${index}`),
                nameId: value.id,
                type: value.type,
                defaultValue: { kind: definition.kind, value: defaultValue },
            }
        }),
        layers: layers.map((layer, index) => ({
            index,
            name: name(layer.binding, `AnimatorController layer ${index}`),
            nameId: layer.binding,
            stateMachineIndex: layer.stateMachineIndex,
        })),
        stateMachines: stateMachines.map((machine, machineIndex) => ({
            index: machineIndex,
            states: machine.states.map((state, stateIndex) => ({
                index: stateIndex,
                name: name(
                    state.nameId,
                    `AnimatorController state machine ${machineIndex} state ${stateIndex}`,
                ),
                nameId: state.nameId,
            })),
        })),
    }
}

function parameterDefault(defaults, type) {
    if (type === 1) return { kind: 'float', values: defaults.floats }
    if (type === 3) return { kind: 'int', values: defaults.ints }
    if (type === 4 || type === 9) return { kind: 'bool', values: defaults.bools }
    throw new Error(`Unity AnimatorController parameter type is unsupported: ${type}`)
}

function projectVector2(value, label) {
    const vector = requiredObject(value, ['x', 'y'], label)
    return { x: vector.x, y: vector.y }
}

function projectControllerPPtr(value, label) {
    const pointer = requiredObject(value, ['m_FileID', 'm_PathID'], `${label} PPtr`)
    const pathId = String(pointer.m_PathID)
    if (!/^-?(?:0|[1-9]\d*)$/u.test(pathId)) {
        throw new TypeError(`Unity ${label} PathID must be an integer`)
    }
    return { fileId: pointer.m_FileID, pathId }
}

function unwrap(value, fields, label) {
    const wrapper = requiredObject(value, ['data'], `${label} wrapper`)
    return requiredObject(wrapper.data, fields, label)
}
