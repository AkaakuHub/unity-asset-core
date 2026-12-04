import { expect, test } from 'bun:test'
import { projectUnityRuntimeAnimatorTracks } from '../../runtime/projectUnityRuntimeAnimatorTracks.js'

test('projects default and trigger states to direct AnimationClip references', () => {
    expect(
        projectUnityRuntimeAnimatorTracks([
            {
                projection: { id: 'animator', nodeId: 'root', enabled: true },
                clips: [
                    { id: 'idle', name: 'Idle', muscleClip: { loopTime: true } },
                    { id: 'react', name: 'React', muscleClip: { loopTime: false } },
                ],
                controller: {
                    name: 'ExampleController',
                    tos: [{ key: 42, value: 'React' }],
                    controller: {
                        layers: [{ stateMachineIndex: 0 }],
                        values: { values: [{ id: 42, type: 9, index: 0 }] },
                        stateMachines: [
                            {
                                defaultState: 0,
                                anyStateTransitionConstants: [
                                    {
                                        destinationState: 1,
                                        conditionConstants: [
                                            { conditionMode: 1, eventID: 42 },
                                        ],
                                        transitionDuration: 0.25,
                                        transitionOffset: 0.125,
                                        hasFixedDuration: true,
										interruptionSource: 0,
										orderedInterruption: true,
										canTransitionToSelf: true,
                                    },
                                ],
                                stateConstants: [
                                    {
                                        loop: false,
                                        transitionConstants: [],
                                        blendTreeConstants: [{ nodes: [{ clipID: 0 }] }],
                                    },
                                    {
                                        loop: false,
                                        transitionConstants: [],
                                        blendTreeConstants: [{ nodes: [{ clipID: 1 }] }],
                                    },
                                ],
                            },
                        ],
                    },
                },
            },
        ]),
    ).toEqual([
        {
            id: 'animator',
            nodeId: 'root',
            enabled: true,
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
                            duration: 0.25,
                            offset: 0.125,
                            hasFixedDuration: true,
							interruptionSource: 0,
							orderedInterruption: true,
							canTransitionToSelf: true,
                        },
                    ],
                    loop: false,
                },
            ],
        },
    ])
})

test('empty AnimatorController has no animation tracks', () => {
    expect(projectUnityRuntimeAnimatorTracks([{
        projection: { id: 'animator', nodeId: 'gondola', enabled: true },
        clips: [],
        controller: {
            name: 'Gondola_move_animation',
            tos: [],
            controller: {
                layers: [{ stateMachineIndex: 0 }],
                values: { values: [] },
                stateMachines: [{
                    defaultState: 0,
                    stateConstants: [],
                    anyStateTransitionConstants: [],
                }],
            },
        },
    }])).toEqual([])
})

test('nonempty AnimatorController still rejects an unresolved default state', () => {
    expect(() => projectUnityRuntimeAnimatorTracks([{
        projection: { id: 'animator', nodeId: 'invalid', enabled: true },
        clips: [],
        controller: {
            name: 'Invalid',
            tos: [],
            controller: {
                layers: [{ stateMachineIndex: 0 }],
                values: { values: [] },
                stateMachines: [{
                    defaultState: 1,
                    stateConstants: [{ transitionConstants: [], blendTreeConstants: [] }],
                    anyStateTransitionConstants: [],
                }],
            },
        },
    }])).toThrow('Animator default state is unresolved: Invalid')
})
