import { expect, test } from 'bun:test'
import {
    createUnityRuntimeHumanoidAnimationFrameEncoder,
    decodeUnityRuntimeHumanoidAnimationScalars,
    evaluateUnityRuntimeHumanoidAnimationFrame,
} from '../../runtime/animation.js'

function fixture(reverse) {
    const attributes = Array.from({ length: 130 }, (_, index) => index + 7)
    if (reverse) attributes.reverse()
    const values = Float32Array.from(attributes, (attribute) => attribute / 100)
    return {
        muscleClip: {
            startTime: 0,
            stopTime: 1,
            indexArray: Array.from({ length: 200 }, (_, semantic) => attributes.indexOf(semantic)),
            clip: {
                streamedClip: { rawWords: [], curveCount: 0, discreteCurveCount: 0 },
                denseClip: { frameCount: 0, curveCount: 0, sampleRate: 0, beginTime: 0, samples: [] },
                constantClip: { values },
            },
        },
        clipBindingConstant: {
            genericBindings: attributes.map((attribute) => ({
                path: 0, attribute, typeId: 95, customType: 8,
                isPPtrCurve: 0, isIntCurve: 0, isSerializeReferenceCurve: 0,
            })),
        },
    }
}

for (const reverse of [false, true]) {
    test(`Body・4Goal・95muscleを保存binding順へ戻す: reverse=${reverse}`, () => {
        const clip = fixture(reverse)
        const frame = evaluateUnityRuntimeHumanoidAnimationFrame(clip, 0)
        const encode = createUnityRuntimeHumanoidAnimationFrameEncoder(clip)
        expect(encode(frame)).toEqual([...clip.muscleClip.clip.constantClip.values])
        const next = {
            ...frame,
            bodyPosition: { x: 3, y: 4, z: 5 },
            goals: {
                ...frame.goals,
                leftHand: { ...frame.goals.leftHand, position: { x: 6, y: 7, z: 8 } },
            },
            muscles: Float32Array.from(frame.muscles, (value, index) => index === 94 ? -0.75 : value),
        }
        const values = encode(next)
        const restored = decodeUnityRuntimeHumanoidAnimationScalars(clip, values)
        expect(restored).toEqual(next)
        expect(encode(frame)).toEqual([...clip.muscleClip.clip.constantClip.values])
        expect(frame.bodyPosition.x).toBe(Math.fround(0.07))
    })
}

test('不正なbinding・muscle数と非有限またはFloat32範囲外の姿勢を拒否する', () => {
    const clip = fixture(false)
    const frame = evaluateUnityRuntimeHumanoidAnimationFrame(clip, 0)
    const encode = createUnityRuntimeHumanoidAnimationFrameEncoder(clip)
    expect(() => encode({ ...frame, muscles: new Float32Array(94) })).toThrow('95 muscles')
    expect(() => decodeUnityRuntimeHumanoidAnimationScalars(clip, new Float32Array(129))).toThrow('scalar count differs')
    for (const x of [Number.NaN, Number.POSITIVE_INFINITY, Number.MAX_VALUE]) {
        expect(() => encode({ ...frame, bodyPosition: { x, y: 0, z: 0 } })).toThrow('Float32')
    }
    const invalid = fixture(false)
    invalid.clipBindingConstant.genericBindings[0].attribute = 8
    expect(() => createUnityRuntimeHumanoidAnimationFrameEncoder(invalid)).toThrow('binding differs')
    invalid.clipBindingConstant.genericBindings.pop()
    expect(() => createUnityRuntimeHumanoidAnimationFrameEncoder(invalid)).toThrow('130 scalar bindings')
})
