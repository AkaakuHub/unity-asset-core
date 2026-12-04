import { UnityFS } from './unityfs/unityFile.js'

export function parseUnityFile(source, options = {}) {
    if (!(source instanceof ArrayBuffer) && !(source instanceof Uint8Array)) {
        throw new TypeError('Unity source must be an ArrayBuffer or Uint8Array')
    }
    const bytes = source instanceof Uint8Array ? source : new Uint8Array(source)
    const instance = new UnityFS(bytes, options)
    instance.parse()
    if (!instance.assetManager) {
        throw new Error('Unity source does not contain an asset manager')
    }
    if (options.document) {
        options.document.addManager(instance.assetManager)
    }
    return instance.assetManager
}
