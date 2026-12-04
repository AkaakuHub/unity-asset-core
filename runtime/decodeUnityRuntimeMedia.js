import { AssetDocument } from '../assetDocument.js'
import { parseUnityFile } from '../parseUnityFile.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'
import { projectUnityRuntimeMediaAssets } from './projectUnityRuntimeMediaAssets.js'

export async function decodeUnityRuntimeMedia(sources, mediaName) {
    await initializeUnityWasmDecoders()
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('Unity runtime media requires at least one source')
    }
    if (typeof mediaName !== 'string' || mediaName.length === 0) {
        throw new TypeError('Unity runtime media name is required')
    }
    const document = new AssetDocument()
    try {
        const managers = sources.map(({ name, bytes }) =>
            parseUnityFile(bytes, { document, name }),
        )
        const matches = (await projectUnityRuntimeMediaAssets(managers)).filter(
            (media) => media.assetName === mediaName || media.bundleLabel === mediaName,
        )
        if (matches.length !== 1) {
            throw new Error(`Unity runtime media must resolve exactly once: ${mediaName} (${matches.length})`)
        }
        return matches[0]
    } finally {
        document.dispose()
    }
}
