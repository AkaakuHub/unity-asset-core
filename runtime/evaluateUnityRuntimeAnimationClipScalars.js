export function evaluateUnityRuntimeAnimationClipScalars(clip, timeSeconds) {
	let evaluator = scalarEvaluators.get(clip)
	if (!evaluator) {
		evaluator = createUnityRuntimeAnimationClipScalarEvaluator(clip)
		scalarEvaluators.set(clip, evaluator)
	}
	return evaluator(timeSeconds)
}

const scalarEvaluators = new WeakMap()

export function createUnityRuntimeAnimationClipScalarEvaluator(clip) {
    const streamed = clip.muscleClip.clip.streamedClip
    const dense = clip.muscleClip.clip.denseClip
    const frames = decodeFrames(streamed.rawWords).filter((frame) => Number.isFinite(frame.time))
    const curves = compileStreamedCurves(frames, streamed.curveCount)
    return (timeSeconds) => {
        const time = Math.min(Math.max(timeSeconds, clip.muscleClip.startTime), clip.muscleClip.stopTime)
        const values = new Map()
        for (const [bindingIndex, curve] of curves.entries()) {
            const key = latestKey(curve, time)
            if (!key) continue
            const [cubic, quadratic, linear, value] = key.coefficients
            const elapsed = key.time < clip.muscleClip.startTime ? 0 : Math.max(0, time - key.time)
            values.set(bindingIndex, ((cubic * elapsed + quadratic) * elapsed + linear) * elapsed + value)
        }
        appendDenseValues(values, dense, streamed.curveCount, time)
        const constantOffset = streamed.curveCount + dense.curveCount
        clip.muscleClip.clip.constantClip.values.forEach((value, index) => {
            values.set(constantOffset + index, value)
        })
        return values
    }
}

function appendDenseValues(values, dense, offset, time) {
    if (dense.curveCount === 0) {
        if (dense.samples.length !== 0) throw new Error('AnimationClip dense samples are unexpected')
        return
    }
    if (
        dense.frameCount <= 0 ||
        dense.sampleRate <= 0 ||
        dense.samples.length !== dense.frameCount * dense.curveCount
    ) {
        throw new Error('AnimationClip dense sample storage is invalid')
    }
    const frame = Math.min(
        Math.max((time - dense.beginTime) * dense.sampleRate, 0),
        dense.frameCount - 1,
    )
    const lowerFrame = Math.floor(frame)
    const upperFrame = Math.ceil(frame)
    const weight = frame - lowerFrame
    for (let curveIndex = 0; curveIndex < dense.curveCount; curveIndex++) {
        const lower = dense.samples[lowerFrame * dense.curveCount + curveIndex]
        const upper = dense.samples[upperFrame * dense.curveCount + curveIndex]
        if (lower === undefined || upper === undefined) {
            throw new Error('AnimationClip dense sample is absent')
        }
        values.set(offset + curveIndex, lower + (upper - lower) * weight)
    }
}

function latestKey(keys, time) {
    let lower = 0
    let upper = keys.length
    while (lower < upper) {
        const middle = lower + Math.floor((upper - lower) / 2)
        const key = keys[middle]
        if (key && key.time <= time) lower = middle + 1
        else upper = middle
    }
    return lower === 0 ? undefined : keys[lower - 1]
}

function compileStreamedCurves(frames, curveCount) {
    const curves = Array.from({ length: curveCount }, () => [])
    let previousTime = Number.NEGATIVE_INFINITY
    for (const frame of frames) {
        if (frame.time < previousTime) {
            throw new Error('AnimationClip streamed frame times are not ordered')
        }
        previousTime = frame.time
        for (const [bindingIndex, coefficients] of frame.keys) {
            const curve = curves[bindingIndex]
            if (!curve) throw new Error('AnimationClip streamed binding index is invalid')
            curve.push({ time: frame.time, coefficients })
        }
    }
    return curves
}

function decodeFrames(words) {
    const frames = []
    let index = 0
    while (index < words.length) {
        const timeWord = words[index]
        const countWord = words[index + 1]
        if (timeWord === undefined || countWord === undefined) {
            throw new Error('AnimationClip streamed frame header is truncated')
        }
        const keyCount = signedInt32(countWord)
        index += 2
        if (keyCount < 0 || index + keyCount * 5 > words.length) {
            throw new Error('AnimationClip streamed key array is invalid')
        }
        const keys = new Map()
        for (let keyIndex = 0; keyIndex < keyCount; keyIndex++) {
            const bindingWord = words[index]
            if (bindingWord === undefined || index + 5 > words.length) {
                throw new Error('AnimationClip streamed key is truncated')
            }
            const bindingIndex = signedInt32(bindingWord)
            if (keys.has(bindingIndex)) {
                throw new Error('AnimationClip streamed frame binding is duplicated')
            }
            keys.set(bindingIndex, [
                float32(words[index + 1]),
                float32(words[index + 2]),
                float32(words[index + 3]),
                float32(words[index + 4]),
            ])
            index += 5
        }
        frames.push({ time: float32(timeWord), keys })
    }
    return frames
}

const conversionBuffer = new ArrayBuffer(4)
const conversionView = new DataView(conversionBuffer)

function float32(word) {
    conversionView.setUint32(0, word, true)
    return conversionView.getFloat32(0, true)
}

function signedInt32(word) {
    return word | 0
}
