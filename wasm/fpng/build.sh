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
    -DFPNG_NO_SSE=1 \
    -D_LIBCPP_HAS_NO_EXCEPTIONS \
    -Wl,--export=fpng_init_wasm \
    -Wl,--export=fpng_encode_rgba_wasm \
    -Wl,--export=malloc \
    -Wl,--export=free \
    -Wl,--export-memory \
    -Wl,--initial-memory=16777216 \
    -Wl,--max-memory=2147483648 \
    -Wl,--strip-all \
    "$sourceDirectory/fpng.cpp" \
    "$sourceDirectory/fpng_wrapper.cpp" \
    -o "$sourceDirectory/fpng.wasm"
