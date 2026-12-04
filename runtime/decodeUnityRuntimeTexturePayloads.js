import { AssetDocument } from '../assetDocument.js'
import { parseUnityRuntimeSources } from './parseUnityRuntimeSources.js'
import { projectUnityRuntimeSourceIdentities } from './projectUnityRuntimeSourceIdentities.js'
import { projectUnityRuntimeTexture } from './projectUnityRuntimeTexture.js'

export async function projectUnityRuntimeTexturePayload(texture) {
    const runtimeTexture = await projectUnityRuntimeTexture(texture)
    if (runtimeTexture.dimension !== '2d') {
        throw new Error(`Unity Texture payload must be two-dimensional: ${runtimeTexture.name}`)
    }
    if (!(texture.data instanceof Uint8Array) || texture.data.byteLength === 0) {
        throw new Error(`Unity Texture source payload is absent: ${runtimeTexture.name}`)
    }
    return {
        texture: runtimeTexture,
        sourcePayload: {
            textureFormat: texture.textureFormat,
            bytes: texture.data.slice(),
        },
    }
}

export async function decodeUnityRuntimeTexturePayloads(sources) {
    const document = new AssetDocument()
    try {
        const managers = await parseUnityRuntimeSources(sources, document)
        return {
            kind: 'unity-runtime-texture-payloads',
            sources: projectUnityRuntimeSourceIdentities(sources, managers),
            textures: await Promise.all(
                managers.flatMap((manager) =>
                    manager
                        .getObjectInfosByClass('Texture2D')
                        .map((info) => projectUnityRuntimeTexturePayload(info.object)),
                ),
            ),
        }
    } finally {
        document.dispose()
    }
}
