import { resolveUnityShaderName } from './unityBuiltinShader.js'
import { projectUnityRuntimeUrpParticleAlphaSource } from './projectUnityRuntimeUrpParticleBlend.js'
import {
    unityRuntimeObjectId,
    unityRuntimeObjectPathId,
    unityRuntimeObjectSourceName,
} from './unityRuntimeObjectSelector.js'
import {
    resolveUnityRuntimeRenderTexture,
    resolveUnityRuntimeSampledTexture,
} from './unityRuntimeMaterialTexture.js'

export function projectUnityRuntimeMaterial(material, projectExtension) {
    const serializedFileName = material.reader?.assetFile?.name
    if (typeof serializedFileName !== 'string' || serializedFileName.length === 0) {
        throw new Error(`Unity Material ${material.pathID} has no asset file name`)
    }
    const shaderName = resolveUnityShaderName(material.reader.assetFile, material.shader)
    const projected = {
        id: unityRuntimeObjectId(material),
        sourceName: unityRuntimeObjectSourceName(material),
        serializedFileName,
        pathId: unityRuntimeObjectPathId(material),
        name: material.name,
        shaderName,
        ...(shaderName === 'Universal Render Pipeline/Particles/Unlit'
            ? { urpParticleAlphaSource: projectUnityRuntimeUrpParticleAlphaSource(material, material.shader.object) }
            : {}),
        shaderKeywords: material.shaderKeywords,
        validKeywords: material.validKeywords ?? [],
        invalidKeywords: material.invalidKeywords ?? [],
        customRenderQueue: material.customRenderQueue,
        lightmapFlags: material.lightmapFlags,
        enableInstancing: material.enableInstancingVariants,
        doubleSidedGI: material.doubleSidedGI,
        textureProperties: material.savedProperties.texEnvs.map(({ key, value }) => {
            const texture = resolveUnityRuntimeSampledTexture(
                value.texture,
                `Material ${material.name} ${key}`,
            )
			const renderTexture = resolveUnityRuntimeRenderTexture(
				value.texture,
				`Material ${material.name} ${key}`,
			)
            return {
                name: key,
                textureId: texture ? unityRuntimeObjectId(texture) : null,
				...(renderTexture
					? { renderTextureId: unityRuntimeObjectId(renderTexture) }
					: {}),
                scale: [value.scale.x, value.scale.y],
                offset: [value.offset.x, value.offset.y],
            }
        }),
        intProperties: material.savedProperties.ints.map(({ key, value }) => ({
            name: key,
            value,
        })),
        floatProperties: material.savedProperties.floats.map(({ key, value }) => ({
            name: key,
            value,
        })),
        colorProperties: material.savedProperties.colors.map(({ key, value }) => ({
            name: key,
            value: [value.r, value.g, value.b, value.a],
        })),
    }
    return projectExtension ? { ...projected, ...projectExtension(projected, () => material.shader.object) } : projected
}
