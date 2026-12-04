import { describe, expect, test } from 'bun:test'
import { evaluateUnityRuntimeHumanoidAnimationFrame } from '../../runtime/animation.js'

describe('Humanoid AnimationClip frame', () => {
    test('m_IndexArrayからbody、IK goal、95 muscleを同じscalar frameへ復元する', () => {
        const values = Float32Array.from({ length: 130 }, (_, index) => index / 100)
        const genericBindings = Array.from({ length: 130 }, (_, index) => ({
            path: 0,
            attribute: index + 7,
            typeId: 95,
            customType: 8,
            isPPtrCurve: 0,
            isIntCurve: 0,
            isSerializeReferenceCurve: 0,
        }))
        const clip = {
            muscleClip: {
                startTime: 0,
                stopTime: 1,
                indexArray: Int32Array.from(
                    { length: 200 },
                    (_, index) => index >= 7 && index < 137 ? index - 7 : -1,
                ),
                clip: {
                    streamedClip: { rawWords: new Uint32Array(), curveCount: 0, discreteCurveCount: 0 },
                    denseClip: { frameCount: 0, curveCount: 0, sampleRate: 0, beginTime: 0, samples: new Float32Array() },
                    constantClip: { values },
                },
            },
            clipBindingConstant: { genericBindings },
        }
        const frame = evaluateUnityRuntimeHumanoidAnimationFrame(clip, 0.5)

        expect(frame.bodyPosition.x).toBe(0)
        expect(frame.bodyPosition.y).toBeCloseTo(0.01, 6)
        expect(frame.bodyPosition.z).toBeCloseTo(0.02, 6)
        expect(frame.bodyRotation.x).toBeCloseTo(0.03, 6)
        expect(frame.bodyRotation.w).toBeCloseTo(0.06, 6)
        expect(frame.goals.leftFoot.position.x).toBeCloseTo(0.07, 6)
        expect(frame.goals.rightHand.rotation.w).toBeCloseTo(0.34, 6)
        expect(frame.muscles).toHaveLength(95)
        expect(frame.muscles[0]).toBeCloseTo(0.35, 6)
        expect(frame.muscles[94]).toBeCloseTo(1.29, 6)
    })
})
