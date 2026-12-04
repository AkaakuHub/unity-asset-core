#include "fpng.h"
#include <stdlib.h>
#include <string.h>
#include <vector>

namespace std {
[[noreturn]] void __libcpp_verbose_abort(const char*, ...) {
    abort();
}
}

void* operator new(size_t size) {
    void* allocation = malloc(size);
    if (allocation == nullptr) abort();
    return allocation;
}

void* operator new[](size_t size) {
    return operator new(size);
}

void operator delete(void* allocation) noexcept {
    free(allocation);
}

void operator delete[](void* allocation) noexcept {
    free(allocation);
}

void operator delete(void* allocation, size_t) noexcept {
    free(allocation);
}

void operator delete[](void* allocation, size_t) noexcept {
    free(allocation);
}

extern "C" {

void fpng_init_wasm() {
    fpng::fpng_init();
}

int fpng_encode_rgba_wasm(const void* pImage, uint32_t w, uint32_t h, void** out_buf, uint32_t* out_size) {
    if (!pImage || !w || !h || !out_buf || !out_size) return 1;

    std::vector<uint8_t> out_vector;
    bool success = fpng::fpng_encode_image_to_memory(pImage, w, h, 4, out_vector, 0);
    if (!success || out_vector.empty()) {
        return 1;
    }

    uint32_t sz = static_cast<uint32_t>(out_vector.size());
    void* ptr = malloc(sz);
    if (!ptr) return 1;

    memcpy(ptr, out_vector.data(), sz);
    *out_buf = ptr;
    *out_size = sz;
    return 0;
}

}
