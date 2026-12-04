#!/usr/bin/env bash

set -euo pipefail

sourceDirectory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

clang++ \
    --target=wasm32-wasi \
    -mexec-model=reactor \
    -std=c++17 \
    -O3 \
    -DNDEBUG \
    -fno-exceptions \
    -D__LITTLE_ENDIAN__=1 \
    -I"$sourceDirectory/decoder-source" \
    -Wl,--export=decode_texture \
    -Wl,--export=malloc \
    -Wl,--export=free \
    -Wl,--export-memory \
    -Wl,--initial-memory=16777216 \
    -Wl,--max-memory=2147483648 \
    -Wl,--strip-all \
    "$sourceDirectory/decoder-source/bcn.cpp" \
    "$sourceDirectory/decoder-source/etc.cpp" \
    "$sourceDirectory/texture_decoder.cpp" \
    -o "$sourceDirectory/texture_decoder.wasm"
