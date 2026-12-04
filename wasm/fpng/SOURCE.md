# FPNG WASM

`fpng.cpp`と`fpng.h`は`richgel999/fpng` 1.0.6のcommit`f61458966a0dcb37172305c062d06fd3ce54e7c5`と一致します。ライセンスは`fpng.cpp`末尾に含まれています。

```bash
bun run build:wasm:fpng
```

生成にはClang 18、WASI libc、libc++、libclang runtimeを使用します。
