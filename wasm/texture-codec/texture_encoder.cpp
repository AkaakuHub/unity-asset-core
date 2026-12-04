#include "astcenc.h"

#include <cstdint>
#include <cstdlib>

namespace std {
[[noreturn]] void __libcpp_verbose_abort(const char*, ...)
{
    abort();
}
}

void* operator new(size_t size)
{
    void* allocation = malloc(size);
    if (allocation == nullptr) abort();
    return allocation;
}

void* operator new[](size_t size)
{
    return operator new(size);
}

void operator delete(void* allocation) noexcept
{
    free(allocation);
}

void operator delete[](void* allocation) noexcept
{
    free(allocation);
}

void operator delete(void* allocation, size_t) noexcept
{
    free(allocation);
}

void operator delete[](void* allocation, size_t) noexcept
{
    free(allocation);
}

namespace {
astcenc_context* encode_context = nullptr;
astcenc_context* decode_contexts[13][13] = {};

astcenc_error initialize_encode_context()
{
    if (encode_context != nullptr) return ASTCENC_SUCCESS;

    astcenc_config config;
    astcenc_error status = astcenc_config_init(
        ASTCENC_PRF_LDR,
        6,
        6,
        1,
        ASTCENC_PRE_MEDIUM,
        ASTCENC_FLG_USE_DECODE_UNORM8,
        &config);
    if (status != ASTCENC_SUCCESS) return status;
    return astcenc_context_alloc(&config, 1, &encode_context);
}

astcenc_error get_decode_context(
    uint32_t block_width,
    uint32_t block_height,
    astcenc_context** output)
{
    if (block_width > 12 || block_height > 12) return ASTCENC_ERR_BAD_BLOCK_SIZE;
    astcenc_context*& context = decode_contexts[block_width][block_height];
    if (context == nullptr) {
        astcenc_config config;
        astcenc_error status = astcenc_config_init(
            ASTCENC_PRF_LDR,
            block_width,
            block_height,
            1,
            ASTCENC_PRE_MEDIUM,
            ASTCENC_FLG_USE_DECODE_UNORM8,
            &config);
        if (status != ASTCENC_SUCCESS) return status;
        status = astcenc_context_alloc(&config, 1, &context);
        if (status != ASTCENC_SUCCESS) return status;
    }
    *output = context;
    return ASTCENC_SUCCESS;
}
}

extern "C" int encode_astc_rgba6x6(
    uint8_t* rgba,
    uint32_t width,
    uint32_t height,
    uint8_t* output,
    uint32_t output_size)
{
    if (rgba == nullptr || output == nullptr || width == 0 || height == 0) {
        return ASTCENC_ERR_BAD_PARAM;
    }
    uint64_t required_size =
        static_cast<uint64_t>((width + 5) / 6) *
        static_cast<uint64_t>((height + 5) / 6) * 16;
    if (required_size != output_size) return ASTCENC_ERR_BAD_PARAM;

    astcenc_error status = initialize_encode_context();
    if (status != ASTCENC_SUCCESS) return status;

    void* slices[] = { rgba };
    astcenc_image image {
        width,
        height,
        1,
        ASTCENC_TYPE_U8,
        slices,
    };
    astcenc_swizzle swizzle {
        ASTCENC_SWZ_R,
        ASTCENC_SWZ_G,
        ASTCENC_SWZ_B,
        ASTCENC_SWZ_A,
    };
    status = astcenc_compress_image(encode_context, &image, &swizzle, output, output_size, 0);
    if (status == ASTCENC_SUCCESS) status = astcenc_compress_reset(encode_context);
    return status;
}

extern "C" int decode_astc_rgba(
    const uint8_t* input,
    uint32_t input_size,
    uint32_t width,
    uint32_t height,
    uint32_t block_width,
    uint32_t block_height,
    uint8_t* output)
{
    if (
        input == nullptr ||
        output == nullptr ||
        width == 0 ||
        height == 0 ||
        block_width == 0 ||
        block_height == 0) {
        return ASTCENC_ERR_BAD_PARAM;
    }
    uint64_t required_size =
        static_cast<uint64_t>((width + block_width - 1) / block_width) *
        static_cast<uint64_t>((height + block_height - 1) / block_height) * 16;
    if (required_size > input_size) return ASTCENC_ERR_BAD_PARAM;

    astcenc_context* context = nullptr;
    astcenc_error status = get_decode_context(block_width, block_height, &context);
    if (status != ASTCENC_SUCCESS) return status;

    void* slices[] = { output };
    astcenc_image image {
        width,
        height,
        1,
        ASTCENC_TYPE_U8,
        slices,
    };
    astcenc_swizzle swizzle {
        ASTCENC_SWZ_R,
        ASTCENC_SWZ_G,
        ASTCENC_SWZ_B,
        ASTCENC_SWZ_A,
    };
    status = astcenc_decompress_image(context, input, required_size, &image, &swizzle, 0);
    if (status == ASTCENC_SUCCESS) status = astcenc_decompress_reset(context);
    return status;
}
