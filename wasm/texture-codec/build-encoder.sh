#!/usr/bin/env bash

set -euo pipefail

sourceDirectory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
encoderSourceDirectory="$sourceDirectory/encoder-source"

clang++ \
    --target=wasm32-wasi \
    -mexec-model=reactor \
    -std=c++17 \
    -O3 \
    -DNDEBUG \
    -fno-exceptions \
    -D_LIBCPP_HAS_NO_EXCEPTIONS \
    -DASTCENC_SINGLE_THREAD=1 \
    -DASTCENC_NEON=0 \
    -DASTCENC_SSE=0 \
    -DASTCENC_AVX=0 \
    -DASTCENC_POPCNT=0 \
    -DASTCENC_F16C=0 \
    -DASTCENC_BLOCK_MAX_TEXELS=144 \
    -ffp-model=precise \
    -ffp-contract=off \
    -I"$encoderSourceDirectory" \
    "$encoderSourceDirectory/astcenc_averages_and_directions.cpp" \
    "$encoderSourceDirectory/astcenc_block_sizes.cpp" \
    "$encoderSourceDirectory/astcenc_color_quantize.cpp" \
    "$encoderSourceDirectory/astcenc_color_unquantize.cpp" \
    "$encoderSourceDirectory/astcenc_compress_symbolic.cpp" \
    "$encoderSourceDirectory/astcenc_compute_variance.cpp" \
    "$encoderSourceDirectory/astcenc_decompress_symbolic.cpp" \
    "$encoderSourceDirectory/astcenc_diagnostic_trace.cpp" \
    "$encoderSourceDirectory/astcenc_entry.cpp" \
    "$encoderSourceDirectory/astcenc_find_best_partitioning.cpp" \
    "$encoderSourceDirectory/astcenc_ideal_endpoints_and_weights.cpp" \
    "$encoderSourceDirectory/astcenc_image.cpp" \
    "$encoderSourceDirectory/astcenc_integer_sequence.cpp" \
    "$encoderSourceDirectory/astcenc_mathlib.cpp" \
    "$encoderSourceDirectory/astcenc_mathlib_softfloat.cpp" \
    "$encoderSourceDirectory/astcenc_partition_tables.cpp" \
    "$encoderSourceDirectory/astcenc_percentile_tables.cpp" \
    "$encoderSourceDirectory/astcenc_pick_best_endpoint_format.cpp" \
    "$encoderSourceDirectory/astcenc_quantization.cpp" \
    "$encoderSourceDirectory/astcenc_symbolic_physical.cpp" \
    "$encoderSourceDirectory/astcenc_weight_align.cpp" \
    "$encoderSourceDirectory/astcenc_weight_quant_xfer_tables.cpp" \
    "$sourceDirectory/texture_encoder.cpp" \
    -Wl,--export=encode_astc_rgba6x6 \
    -Wl,--export=decode_astc_rgba \
    -Wl,--export=malloc \
    -Wl,--export=free \
    -Wl,--export-memory \
    -Wl,--initial-memory=67108864 \
    -Wl,--max-memory=2147483648 \
    -Wl,--strip-all \
    -o "$sourceDirectory/texture_encoder.wasm"
