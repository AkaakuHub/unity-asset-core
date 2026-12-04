import { expect, test } from 'bun:test'
import { projectUnityRuntimeShader } from '../../runtime/projectUnityRuntimeShader.js'
import { projectUnityRuntimeForwardShaderQueue } from '../../runtime/projectUnityRuntimeShaderRenderQueue.js'

const shaderFloat = (value) => ({ value })

test('Forwardが使うSubShaderのQueueを保持する', () => {
    const subShader = (queue, pass = 'Universal Forward') => ({
        tags: { tags: [{ key: 'QUEUE', value: queue }] },
        passes: [{ state: { name: pass } }],
    })
    const nonForward = subShader('Transparent', 'ShadowCaster')
    expect(projectUnityRuntimeForwardShaderQueue({ parsedForm: {
        subShaders: [nonForward, subShader('AlphaTest'), subShader('AlphaTest')],
    } })).toBe(2450)
    expect(() => projectUnityRuntimeForwardShaderQueue({ parsedForm: {
        subShaders: [subShader('Geometry'), subShader('AlphaTest')],
    } })).toThrow()
})

test('Shaderのpass描画状態をruntimeへ投影する', () => {
    const blend = {
        sourceBlend: shaderFloat(5),
        destinationBlend: shaderFloat(10),
        sourceBlendAlpha: shaderFloat(5),
        destinationBlendAlpha: shaderFloat(10),
        blendOperation: shaderFloat(0),
        blendOperationAlpha: shaderFloat(0),
        colorMask: shaderFloat(15),
    }
    const shader = {
        pathID: 12n,
        reader: {
            assetFile: {
                name: 'sharedassets0.assets',
                context: { options: { name: 'sprite-atlas' } },
            },
        },
        parsedForm: {
            name: 'TextMeshPro/Sprite',
            subShaders: [{ passes: [{ state: { rtBlend: [blend], zWrite: shaderFloat(0), culling: shaderFloat(0) } }] }],
        },
    }

    expect(projectUnityRuntimeShader(shader)).toEqual({
        id: 'sharedassets0.assets:12',
        sourceName: 'sprite-atlas',
        pathId: '12',
        name: 'TextMeshPro/Sprite',
        subShaders: [{
            passes: [{
                renderState: {
                    blends: [{
                        sourceBlend: 5,
                        destinationBlend: 10,
                        sourceBlendAlpha: 5,
                        destinationBlendAlpha: 10,
                        blendOperation: 0,
                        blendOperationAlpha: 0,
                        colorMask: 15,
                    }],
                    zWrite: 0,
                    cull: 0,
                },
            }],
        }],
    })
})
