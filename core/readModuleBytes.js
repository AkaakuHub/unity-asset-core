export async function readModuleBytes(url) {
    if (url.protocol === 'file:' && globalThis.process?.getBuiltinModule) {
        const { readFile } = globalThis.process.getBuiltinModule('node:fs/promises')
        return new Uint8Array(await readFile(url))
    }
    const response = await fetch(url)
    if (!response.ok) throw new Error(`Unity module resource fetch failed: ${response.status} ${url}`)
    return new Uint8Array(await response.arrayBuffer())
}
