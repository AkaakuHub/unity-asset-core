#!/usr/bin/env bash

set -euo pipefail

sourceDirectory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
normalizedWat="$(mktemp)"
unoptimizedWasm="$(mktemp)"
trap 'rm -f "$normalizedWat" "$unoptimizedWasm"' EXIT

sed \
    -e 's/get_local/local.get/g' \
    -e 's/set_local/local.set/g' \
    -e 's/tee_local/local.tee/g' \
    "$sourceDirectory/lz4-block-codec.wat" > "$normalizedWat"
wat2wasm "$normalizedWat" -o "$unoptimizedWasm"
wasm-opt "$unoptimizedWasm" -O4 -o "$sourceDirectory/lz4-block-codec.wasm"
