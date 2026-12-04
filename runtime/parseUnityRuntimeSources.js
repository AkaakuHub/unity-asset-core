import { parseUnityFile } from '../parseUnityFile.js'
import { initializeUnityWasmDecoders } from '../wasm/wasmDecoders.js'

export async function parseUnityRuntimeSources(sources, document) {
    await initializeUnityWasmDecoders()
    if (!Array.isArray(sources) || sources.length === 0) {
        throw new TypeError('Unity runtime decode requires at least one source')
    }
    return sources.map(({ name, bytes }) =>
        parseUnityFile(bytes, { document, name }),
    )
}
