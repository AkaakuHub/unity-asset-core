export const bodyPositionStart = 7
export const bodyRotationStart = 10
export const goalStarts = [14, 21, 28, 35]
export const muscleStart = 42
export const muscleCount = 95
export const humanoidScalarCount = muscleStart + muscleCount - bodyPositionStart

export function humanoidCurveIndex(clip, semanticIndex) {
    const curveIndex = clip.muscleClip.indexArray[semanticIndex]
    if (!Number.isInteger(curveIndex) || curveIndex < 0) {
        throw new Error(`Humanoid AnimationClip semantic scalar is absent: ${semanticIndex}`)
    }
    const binding = clip.clipBindingConstant.genericBindings[curveIndex]
    if (
        !binding ||
        binding.path !== 0 ||
        binding.attribute !== semanticIndex ||
        binding.typeId !== 95 ||
        binding.customType !== 8 ||
        binding.isPPtrCurve !== 0 ||
        binding.isIntCurve !== 0 ||
        binding.isSerializeReferenceCurve !== 0
    ) {
        throw new Error(`Humanoid AnimationClip binding differs: ${semanticIndex}`)
    }
    return curveIndex
}
