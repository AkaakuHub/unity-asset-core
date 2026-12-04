import { expect, test } from 'bun:test'
import { evaluateUnityRuntimeAnimationClipScalars } from '../../runtime/animation.js'

test('streamed、dense、constantを同じscalar indexへ評価する', () => {
    const rawWords = new Uint32Array([
        floatWord(0),
        1,
        0,
        floatWord(0),
        floatWord(0),
        floatWord(1),
        floatWord(2),
        floatWord(1),
        1,
        0,
        floatWord(0),
        floatWord(0),
        floatWord(1),
        floatWord(3),
    ])
	const clip = {
		muscleClip: {
            startTime: 0,
            stopTime: 1,
            clip: {
                streamedClip: { rawWords, curveCount: 1, discreteCurveCount: 0 },
                denseClip: {
                    frameCount: 2,
                    curveCount: 1,
                    sampleRate: 2,
                    beginTime: 0,
                    samples: new Float32Array([10, 20]),
                },
                constantClip: { values: new Float32Array([30]) },
			},
		},
	}
	const values = evaluateUnityRuntimeAnimationClipScalars(clip, 0.25)
	const laterValues = evaluateUnityRuntimeAnimationClipScalars(clip, 0.75)

	expect([...values.entries()]).toEqual([[0, 2.25], [1, 15], [2, 30]])
	expect([...laterValues.entries()]).toEqual([[0, 2.75], [1, 20], [2, 30]])
	expect([...values.entries()]).toEqual([[0, 2.25], [1, 15], [2, 30]])
})

function floatWord(value) {
    const buffer = new ArrayBuffer(4)
    const view = new DataView(buffer)
    view.setFloat32(0, value, true)
    return view.getUint32(0, true)
}
