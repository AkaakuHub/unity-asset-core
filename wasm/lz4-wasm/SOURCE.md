# LZ4 WASM

`lz4-block-codec.wat`とJavaScript wrapperは`gorhill/lz4-wasm`のcommit`8995cdef7b3adc4a4d2fc4fc86b84a86789ff858`から取得しています。

```bash
bun run build:wasm:lz4
```

生成にはWABTの`wat2wasm`とBinaryenの`wasm-opt`を使用します。build時に旧WAT命令名を現行表記へ変換し、追跡するupstream source自体は変更しません。
