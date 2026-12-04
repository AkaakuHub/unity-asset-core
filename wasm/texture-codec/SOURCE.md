# Texture codec WASM

`decoder-source`は`K0lb3/texture2ddecoder`のcommit`a111654b8b891e72b8dca19a0f06551dcf63b1a0`です。BC、ETC、EACの復号に使用します。

`encoder-source`はArm astcenc 4.8.0のcommit`0d6c9047c5ad19640e2d60fdb8f11a16675e7938`です。ASTCの圧縮と復号に使用します。Browser Workerの単thread実行に合わせ、`astcenc_internal_entry.h`へ`ASTCENC_SINGLE_THREAD`の同期不要な実装を追加しています。圧縮設定は6×6、LDR、mediumで、復号はUnityと同じUNORM8精度です。

```bash
bun run build:wasm:texture-codec
```

生成にはClang 18、WASI libc、libc++、libclang runtimeを使用します。JavaScriptとの境界は`texture_decoder.cpp`と`texture_encoder.cpp`のpointer APIだけで、`codec.js`が両WASMの共通loaderです。ASTCの圧縮または復号要求が来るまでastcenc WASMは取得しません。
