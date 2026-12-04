import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'

export function projectUnityRuntimeShader(shader) {
    const parsed = shader.parsedForm
    if (!parsed || typeof parsed.name !== 'string' || parsed.name.length === 0) {
        throw new Error(`Unity Shader parsed form is invalid: ${shader.pathID}`)
    }
    if (!Array.isArray(parsed.subShaders)) {
        throw new Error(`Unity Shader subshaders are invalid: ${parsed.name}`)
    }
    return {
        id: unityRuntimeObjectId(shader),
        sourceName: unityRuntimeObjectSourceName(shader),
        pathId: unityRuntimeObjectPathId(shader),
        name: parsed.name,
        subShaders: parsed.subShaders.map((subShader) => {
            if (!Array.isArray(subShader.passes)) {
                throw new Error(`Unity Shader passes are invalid: ${parsed.name}`)
            }
            return {
                passes: subShader.passes.map((pass) => ({
                    renderState: projectRenderState(pass.state, parsed.name),
                })),
            }
        }),
    }
}

function projectRenderState(state, shaderName) {
    if (!state || !Array.isArray(state.rtBlend)) {
        throw new Error(`Unity Shader render state is invalid: ${shaderName}`)
    }
    return {
        blends: state.rtBlend.map((blend) => ({
            sourceBlend: requireShaderFloat(blend.sourceBlend, shaderName),
            destinationBlend: requireShaderFloat(blend.destinationBlend, shaderName),
            sourceBlendAlpha: requireShaderFloat(blend.sourceBlendAlpha, shaderName),
            destinationBlendAlpha: requireShaderFloat(blend.destinationBlendAlpha, shaderName),
            blendOperation: requireShaderFloat(blend.blendOperation, shaderName),
            blendOperationAlpha: requireShaderFloat(blend.blendOperationAlpha, shaderName),
            colorMask: requireShaderFloat(blend.colorMask, shaderName),
        })),
        zWrite: requireShaderFloat(state.zWrite, shaderName),
        cull: requireShaderFloat(state.culling, shaderName),
    }
}

function requireShaderFloat(value, shaderName) {
    if (typeof value?.value !== 'number' || !Number.isFinite(value.value)) {
        throw new Error(`Unity Shader float value is invalid: ${shaderName}`)
    }
    return value.value
}
