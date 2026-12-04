# unity-asset-core

An MIT-licensed library for reading, converting, and writing Unity assets in browsers and in Node.js 22.3+ or Bun. Based on [unityfs-js](https://github.com/bainiao404/unityfs-js).

UnityFS and SerializedFile parsing share an explicit asset document for cross-file references. The runtime API projects meshes, materials, textures, shaders, animation, and scene hierarchy into data suitable for web renderers. It also supports ASTC and other block texture codecs through WebAssembly.

```js
import { AssetDocument, initializeUnityWasmDecoders, parseUnityFile } from '@akaakuhub/unity-asset-core'

await initializeUnityWasmDecoders()
const document = new AssetDocument()
try {
    const assets = parseUnityFile(bytes, { document })
    const meshes = assets.getObjectInfosByClass('Mesh')
    const rewrittenBundle = assets.bundleFile.serialize()
} finally {
    document.dispose()
}
```

Pass asset bytes as an `ArrayBuffer` or `Uint8Array`. For scene conversion, `decodeUnityRuntimeScenes` accepts optional material and scene projections and a loader for Unity built-in resource bytes. When bundling for a browser, serve the package's WASM codecs and class database as static module assets.

Run `bun test` to verify the library. See `LICENSE` and the bundled codec and class database notices for attribution.
