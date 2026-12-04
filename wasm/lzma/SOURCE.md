# LZMA WASM

decoderはIgor PavlovのLZMA SDK 23.01を基礎にしています。`lzma-block-codec.c`がUnityFS block向けの5byte property headerを処理します。

```bash
bun run build:wasm:lzma
```

生成にはClang 18、WASI libc、libclang runtimeを使用します。
