import { describe, expect, test } from 'bun:test'
import { projectUnityHumanoidRig } from '../../runtime/projectUnityHumanoidRig.js'
import {
    unityCompiledHumanBodyPartNames,
    unityCompiledHumanBodyParts,
} from '../../runtime/unityCompiledHumanBodyParts.js'

function avatar() {
    return {
        avatar: {
            human: {
                humanBoneIndex: [0, -1, 1, ...Array.from({ length: 22 }, () => -1)],
                humanBoneMass: [0.1, 0.2, 0.3, ...Array.from({ length: 22 }, () => 0)],
                leftHand: { handBoneIndex: [] },
                rightHand: { handBoneIndex: [] },
                scale: 0.9,
                armTwist: 1,
                foreArmTwist: 0,
                upperLegTwist: 1,
                legTwist: 0,
                skeleton: {
                    id: [101, 202],
                    nodes: [{ axesID: 0 }, { axesID: 1 }],
                    axes: [
                        {
                            preQ: { x: 0, y: 0, z: 0, w: 1 },
                            postQ: { x: 0, y: 0, z: 1, w: 0 },
                            sgn: { x: 1, y: 1, z: 1 },
                        },
                        {
                            preQ: { x: 0.5, y: 0.5, z: 0.5, w: 0.5 },
                            postQ: { x: 0, y: 1, z: 0, w: 0 },
                            sgn: { x: -1, y: 1, z: 1 },
                        },
                    ],
                },
            },
        },
        tos: [
            { key: 101, value: 'Hips' },
            { key: 202, value: 'RightThigh' },
        ],
    }
}

describe('Unity humanoid runtime projection', () => {
    test('compiled Humanの25部位名と身体中心の役割を同じ順序で定義する', () => {
        expect(unityCompiledHumanBodyParts.map(({ humanName }) => humanName)).toEqual(
            unityCompiledHumanBodyPartNames,
        )
        expect(new Set(unityCompiledHumanBodyPartNames).size).toBe(25)
        const names = new Set(unityCompiledHumanBodyPartNames)
        for (const { positionHumanNames } of unityCompiledHumanBodyParts) {
            expect(positionHumanNames.length).toBeGreaterThan(0)
            expect(positionHumanNames.every((humanName) => names.has(humanName))).toBeTrue()
        }
    })

    test('compiled Humanのbone順とTOS pathをscene nodeへ解決する', () => {
        const rig = projectUnityHumanoidRig({
            animatorNodeId: 'root-transform',
            animatorPath: 'Character',
            avatarId: 'avatar:1',
            avatar: avatar(),
            nodeIdByPath: new Map([
                ['Character/Hips', 'hips-transform'],
                ['Character/RightThigh', 'right-thigh-transform'],
            ]),
        })

        expect(rig).toEqual({
            animatorNodeId: 'root-transform',
            avatarId: 'avatar:1',
            rootNodeId: 'root-transform',
            humanScale: 0.9,
            armTwist: 1,
            foreArmTwist: 0,
            upperLegTwist: 1,
            legTwist: 0,
            compiledHumanBodyPartMasses: [
                0.1,
                0.2,
                0.3,
                ...Array.from({ length: 22 }, () => 0),
            ],
            bones: [
                {
                    humanName: 'Hips',
                    nodeId: 'hips-transform',
                    preRotation: [0, 0, 0, 1],
                    postRotation: [0, 0, 1, 0],
                    sign: [1, 1, 1],
                },
                {
                    humanName: 'RightUpperLeg',
                    nodeId: 'right-thigh-transform',
                    preRotation: [0.5, 0.5, 0.5, 0.5],
                    postRotation: [0, 1, 0, 0],
                    sign: [-1, 1, 1],
                },
            ],
        })
    })

    test('TOS pathに対応するscene nodeがなければ失敗する', () => {
        expect(() =>
            projectUnityHumanoidRig({
                animatorNodeId: 'root-transform',
                animatorPath: 'Character',
                avatarId: 'avatar:1',
                avatar: avatar(),
                nodeIdByPath: new Map(),
            }),
        ).toThrow('Unity humanoid scene node is missing: Hips/Character/Hips')
    })

    test('compiled Humanの内部bone順でUpperChest、手指、未割当Jawを正しく割り当てる', () => {
        const source = avatar()
        source.avatar.human.humanBoneIndex = Array.from({ length: 25 }, () => -1)
        source.avatar.human.humanBoneMass = Array.from({ length: 25 }, () => 0)
        source.avatar.human.humanBoneIndex[9] = 0
        source.avatar.human.leftHand.handBoneIndex = Array.from({ length: 15 }, () => -1)
        source.avatar.human.leftHand.handBoneIndex[0] = 1
        source.avatar.human.rightHand.handBoneIndex = Array.from({ length: 15 }, () => -1)
        source.avatar.human.rightHand.handBoneIndex[14] = 2
        source.avatar.human.skeleton.id.push(303)
        source.avatar.human.skeleton.nodes.push({ axesID: 0 })
        source.tos.push({ key: 303, value: 'LeftCalf' })

        const rig = projectUnityHumanoidRig({
            animatorNodeId: 'root-transform',
            animatorPath: 'Character',
            avatarId: 'avatar:1',
            avatar: source,
            nodeIdByPath: new Map([
                ['Character/Hips', 'upper-chest-transform'],
                ['Character/RightThigh', 'left-thumb-transform'],
                ['Character/LeftCalf', 'right-little-distal-transform'],
            ]),
        })

        expect(rig.bones.map(({ humanName, nodeId }) => [humanName, nodeId])).toEqual([
            ['UpperChest', 'upper-chest-transform'],
            ['LeftThumbProximal', 'left-thumb-transform'],
            ['RightLittleDistal', 'right-little-distal-transform'],
        ])
        expect(rig.compiledHumanBodyPartMasses).toHaveLength(25)
    })
})
