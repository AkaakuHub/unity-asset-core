import { expect, test } from 'bun:test'
import { projectUnityRuntimeUrpParticleAlphaSource } from '../../runtime/projectUnityRuntimeUrpParticleBlend.js'

const material = {
    name: 'Fountain',
    savedProperties: {
        floats: [
            { key: '_Surface', value: 1 },
            { key: '_Blend', value: 2 },
            { key: '_SrcBlend', value: 5 },
            { key: '_DstBlend', value: 1 },
        ],
        ints: [],
    },
}

function shader(separateAlphaFactors) {
    return {
        parsedForm: {
            propInfo: { properties: [
                { name: '_SrcBlendAlpha', defaultValue: [1, 0, 0, 0] },
                { name: '_DstBlendAlpha', defaultValue: [1, 0, 0, 0] },
            ] },
            subShaders: [{ passes: [{ state: {
                name: 'ForwardLit',
                rtSeparateBlend: false,
                rtBlend: [{
                    sourceBlend: { name: '_SrcBlend' },
                    destinationBlend: { name: '_DstBlend' },
                    sourceBlendAlpha: { name: separateAlphaFactors ? '_SrcBlendAlpha' : '_SrcBlend' },
                    destinationBlendAlpha: { name: separateAlphaFactors ? '_DstBlendAlpha' : '_DstBlend' },
                }],
            } }] }],
        },
    }
}

test('ForwardLit without separate blending uses the RGB source factor for alpha', () => {
    expect(projectUnityRuntimeUrpParticleAlphaSource(material, shader(false))).toBe('source-alpha')
})

test('ForwardLit with separate blending reads the declared alpha factors', () => {
    expect(projectUnityRuntimeUrpParticleAlphaSource(material, shader(true))).toBe('one')
})
