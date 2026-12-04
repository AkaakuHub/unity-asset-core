export function projectUnityRuntimeUrpParticleAlphaSource(material, shader) {
    const label = material.name
    if (shader === null || shader === undefined) throw new Error(`URP Particle Shader is absent: ${label}`)
    const property = (name) => {
        const saved = [...material.savedProperties.floats, ...material.savedProperties.ints].filter(({ key }) => key === name)
        const declared = shader.parsedForm.propInfo.properties.filter((entry) => entry.name === name)
        const value = saved.length === 0 && declared.length === 1 ? declared[0].defaultValue[0]
            : saved.length === 1 ? saved[0].value : undefined
        if (!Number.isFinite(value)) throw new Error(`URP Particle blend property differs: ${label}/${name}`)
        return value
    }
    const blendMode = property('_Blend')
    if (property('_Surface') !== 1 || (blendMode !== 0 && blendMode !== 2)) return null
    const expectedDestination = blendMode === 2 ? 1 : 10
    const factor = (binding) => binding.name === '<noninit>' ? binding.value : property(binding.name)
    const states = shader.parsedForm.subShaders.flatMap(({ passes }) =>
        passes.filter(({ state }) => state.name === 'ForwardLit').map(({ state }) => state))
    const sources = new Set(states.map(({ rtBlend }) => {
        const blend = rtBlend[0]
        const sourceRgb = factor(blend.sourceBlend)
        const destinationRgb = factor(blend.destinationBlend)
        const sourceAlpha = factor(blend.sourceBlendAlpha)
        const destinationAlpha = factor(blend.destinationBlendAlpha)
        if (sourceRgb !== 5 || destinationRgb !== expectedDestination ||
            (sourceAlpha !== 1 && sourceAlpha !== 5) || destinationAlpha !== expectedDestination)
            throw new Error(`URP Particle ForwardLit blend differs: ${label}`)
        return sourceAlpha === 1 ? 'one' : 'source-alpha'
    }))
    if (sources.size !== 1) throw new Error(`URP Particle ForwardLit alpha is absent or ambiguous: ${label}`)
    return [...sources][0]
}
