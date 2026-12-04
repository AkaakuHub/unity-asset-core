#!/usr/bin/env bash

set -euo pipefail

sourceDirectory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

clang \
    --target=wasm32-wasi \
    -mexec-model=reactor \
    -O3 \
    -Wl,--export=getLinearMemoryOffset \
    -Wl,--export=lzmaBlockDecode \
    -Wl,--export-memory \
    -Wl,--initial-memory=67108864 \
    -Wl,--max-memory=67108864 \
    -Wl,--strip-all \
    "$sourceDirectory/LzmaDec.c" \
    "$sourceDirectory/lzma-block-codec.c" \
    -o "$sourceDirectory/lzma-block-codec.wasm"
