#include "decoder-source/bcn.h"
#include "decoder-source/etc.h"

#include <stdint.h>
#include <stdlib.h>

enum TextureCompressionFormat : uint32_t {
    BC1 = 1,
    BC3 = 2,
    BC7 = 3,
    ETC1 = 4,
    ETC2 = 5,
    ETC2A1 = 6,
    ETC2A8 = 7,
    EACR = 8,
    EACRSigned = 9,
    EACRG = 10,
    EACRGSigned = 11,
};

static bool has_required_blocks(
    uint32_t dataSize,
    uint32_t width,
    uint32_t height,
    uint32_t blockWidth,
    uint32_t blockHeight,
    uint32_t bytesPerBlock
) {
    if (width == 0 || height == 0 || blockWidth == 0 || blockHeight == 0) return false;
    const uint64_t blocksWide = (static_cast<uint64_t>(width) + blockWidth - 1) / blockWidth;
    const uint64_t blocksHigh = (static_cast<uint64_t>(height) + blockHeight - 1) / blockHeight;
    return blocksWide * blocksHigh * bytesPerBlock <= dataSize;
}

static void convert_bgra_to_rgba(uint32_t* image, uint32_t width, uint32_t height) {
    uint8_t* bytes = reinterpret_cast<uint8_t*>(image);
    const uint64_t pixelCount = static_cast<uint64_t>(width) * height;
    for (uint64_t pixel = 0; pixel < pixelCount; ++pixel) {
        const uint64_t offset = pixel * 4;
        const uint8_t blue = bytes[offset];
        bytes[offset] = bytes[offset + 2];
        bytes[offset + 2] = blue;
    }
}

extern "C" int decode_texture(
    const uint8_t* data,
    uint32_t dataSize,
    uint32_t width,
    uint32_t height,
    uint32_t format,
    uint32_t blockWidth,
    uint32_t blockHeight,
    uint32_t* image
) {
    if (data == nullptr || image == nullptr) return 0;
    if (static_cast<uint64_t>(width) * height > UINT32_MAX / 4) return 0;

    int decoded = 0;
    switch (format) {
        case BC1:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_bc1(data, width, height, image);
            break;
        case BC3:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 16)) return 0;
            decoded = decode_bc3(data, width, height, image);
            break;
        case BC7:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 16)) return 0;
            decoded = decode_bc7(data, width, height, image);
            break;
        case ETC1:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_etc1(data, width, height, image);
            break;
        case ETC2:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_etc2(data, width, height, image);
            break;
        case ETC2A1:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_etc2a1(data, width, height, image);
            break;
        case ETC2A8:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 16)) return 0;
            decoded = decode_etc2a8(data, width, height, image);
            break;
        case EACR:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_eacr(data, width, height, image);
            break;
        case EACRSigned:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 8)) return 0;
            decoded = decode_eacr_signed(data, width, height, image);
            break;
        case EACRG:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 16)) return 0;
            decoded = decode_eacrg(data, width, height, image);
            break;
        case EACRGSigned:
            if (!has_required_blocks(dataSize, width, height, 4, 4, 16)) return 0;
            decoded = decode_eacrg_signed(data, width, height, image);
            break;
        default:
            return 0;
    }

    if (!decoded) return 0;
    convert_bgra_to_rgba(image, width, height);
    return 1;
}
