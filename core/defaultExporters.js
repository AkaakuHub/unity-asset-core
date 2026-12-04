export async function processAudioClip(...arguments_) {
    const module = await import('../exporters/audioClipExporter.js')
    return module.processAudioClip(...arguments_)
}

export async function processTextAsset(...arguments_) {
    const module = await import('../exporters/textAssetExporter.js')
    return module.processTextAsset(...arguments_)
}

export async function processTexture2D(...arguments_) {
    const module = await import('../exporters/texture2DExporter.js')
    return module.processTexture2D(...arguments_)
}

export async function processMonoBehaviour(...arguments_) {
    const module = await import('../exporters/monoBehaviourExporter.js')
    return module.processMonoBehaviour(...arguments_)
}

export async function exportSprite(...arguments_) {
    const module = await import('../exporters/spriteExporter.js')
    return module.exportSprite(...arguments_)
}

export async function processMesh(...arguments_) {
    const module = await import('../exporters/meshExporter.js')
    return module.processMesh(...arguments_)
}
