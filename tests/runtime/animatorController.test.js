import { expect, test } from 'bun:test'
import { resolveUnityRuntimeAnimatorControllerObject } from '../../runtime/decodeUnityRuntimeAnimatorController.js'
import { projectUnityRuntimeAnimatorController } from '../../runtime/projectUnityRuntimeAnimatorController.js'

const wrapped = (data) => ({ data })

test('AnimatorControllerのcompiled値とTOSを同じsemanticへ投影する', () => {
    const controller = projectUnityRuntimeAnimatorController(controllerTree(), {
        identity: {
            id: 'CAB-controller:2',
            sourceName: 'android/controller',
            serializedFileName: 'CAB-controller',
            pathId: '2',
        },
        externals: [],
        dependencyLabels: [],
    })

    expect(controller.semantic).toEqual({
        parameters: [
            {
                index: 0,
                name: 'Speed',
                nameId: 10,
                type: 1,
                defaultValue: { kind: 'float', value: 0.5 },
            },
        ],
        layers: [{ index: 0, name: 'Base Layer', nameId: 20, stateMachineIndex: 0 }],
        stateMachines: [
            { index: 0, states: [{ index: 0, name: 'Idle', nameId: 30 }] },
        ],
    })
    expect(controller.animationClips).toEqual([{ fileId: 1, pathId: '-4' }])
})

test('AnimatorControllerを入力source、名前、PathIDで一意に選択する', () => {
    const selected = { name: 'controller' }
    const info = { pathID: 2n, object: selected }
    const manager = {
        options: { name: 'android/controller' },
        getObjectInfosByClass: () => [info],
    }

    expect(
        resolveUnityRuntimeAnimatorControllerObject([manager], {
            sourceName: 'android/controller',
            name: 'controller',
            pathId: '2',
        }),
    ).toEqual({ manager, info, controller: selected })
})

function controllerTree() {
    return {
        m_Name: 'controller',
        m_ControllerSize: 1,
        m_Controller: {
            m_LayerArray: [
                wrapped({
                    m_StateMachineIndex: 0,
                    m_StateMachineSynchronizedLayerIndex: 0,
                    m_BodyMask: { word0: 0, word1: 0, word2: 0 },
                    m_SkeletonMask: wrapped({ m_Data: [] }),
                    m_Binding: 20,
                    '(int&)m_LayerBlendingMode': 0,
                    m_DefaultWeight: 1,
                    m_IKPass: false,
                    m_SyncedLayerAffectsTiming: false,
                }),
            ],
            m_StateMachineArray: [
                wrapped({
                    m_StateConstantArray: [wrapped(state())],
                    m_AnyStateTransitionConstantArray: [],
                    m_SelectorStateConstantArray: [],
                    m_DefaultState: 0,
                    m_SynchronizedLayerCount: 0,
                }),
            ],
            m_Values: wrapped({ m_ValueArray: [{ m_ID: 10, m_Type: 1, m_Index: 0 }] }),
            m_DefaultValues: wrapped({
                m_PositionValues: [],
                m_QuaternionValues: [],
                m_ScaleValues: [],
                m_FloatValues: [0.5],
                m_IntValues: [],
                m_BoolValues: [],
            }),
        },
        m_TOS: [
            [10, 'Speed'],
            [20, 'Base Layer'],
            [30, 'Idle'],
        ],
        m_AnimationClips: [{ m_FileID: 1, m_PathID: '-4' }],
        m_StateMachineBehaviourVectorDescription: {
            m_StateMachineBehaviourRanges: [],
            m_StateMachineBehaviourIndices: [],
        },
        m_StateMachineBehaviours: [],
        m_MultiThreadedStateMachine: true,
    }
}

function state() {
    return {
        m_TransitionConstantArray: [],
        m_BlendTreeConstantIndexArray: [],
        m_BlendTreeConstantArray: [],
        m_NameID: 30,
        m_PathID: 31,
        m_FullPathID: 32,
        m_TagID: 0,
        m_SpeedParamID: 0,
        m_MirrorParamID: 0,
        m_CycleOffsetParamID: 0,
        m_TimeParamID: 0,
        m_Speed: 1,
        m_CycleOffset: 0,
        m_IKOnFeet: false,
        m_WriteDefaultValues: true,
        m_Loop: true,
        m_Mirror: false,
    }
}
