#include "biblia_pad.hpp"
#include "platform/ps5/system.hpp"

#include <cmath>
#include <cstddef>
#include <cstdint>

namespace {

// PS5 ScePadData layout (120 bytes) with explicit DualSense touchpad fields.
struct RawTouchPoint {
    std::uint16_t x;
    std::uint16_t y;
    std::uint8_t id;
    std::uint8_t reserve[3];
};
static_assert(sizeof(RawTouchPoint) == 8);

struct RawTouchData {
    std::uint8_t touch_num;
    std::uint8_t reserve[3];
    RawTouchPoint touch[2];
};
static_assert(sizeof(RawTouchData) == 20);

struct RawPadSample {
    std::uint32_t buttons;      // 0x00
    std::uint8_t left_x;        // 0x04
    std::uint8_t left_y;        // 0x05
    std::uint8_t right_x;       // 0x06
    std::uint8_t right_y;       // 0x07
    std::uint8_t l2;            // 0x08
    std::uint8_t r2;            // 0x09
    std::uint8_t pad_motion[42];// 0x0A..0x33 (timestamp + orientation + accel + gyro)
    RawTouchData touch_data;    // 0x34..0x47
    std::uint8_t pad_tail[4];   // 0x48..0x4B
    std::int32_t connected;     // 0x4C
    std::uint64_t timestamp_us; // 0x50
    std::uint8_t extension[16]; // 0x58
    std::uint8_t connected_count;// 0x68
    std::uint8_t reserved1[15]; // 0x69..0x77
};
static_assert(sizeof(RawPadSample) == 120);
static_assert(offsetof(RawPadSample, touch_data) == 0x34);
static_assert(offsetof(RawPadSample, connected) == 0x4c);
static_assert(offsetof(RawPadSample, timestamp_us) == 0x50);

constexpr int kAlreadyInitialized = static_cast<int>(0x80960003);
constexpr int kSwipeThresholdX = 240;     // DualSense touchpad width is 1920
constexpr std::int64_t kSwipeCooldownUs = 260000;

} // namespace

extern "C" {
int sceUserServiceInitialize(const void* params);
int sceUserServiceTerminate(void);
int sceUserServiceGetInitialUser(int* user);
int scePadInit(void);
int scePadOpen(int user, int type, int index, const void* parameters);
int scePadRead(int handle, RawPadSample* samples, int count);
int scePadClose(int handle);
}

namespace biblia {

DualSensePad::~DualSensePad() { close(); }

bool DualSensePad::open() {
    const int init = sceUserServiceInitialize(nullptr);
    owns_user_service_ = (init == 0);
    if (init != 0 && init != kAlreadyInitialized) {
        hui::sys::log("[BIBLIA] sceUserServiceInitialize=0x%08x", static_cast<unsigned>(init));
    }
    if (sceUserServiceGetInitialUser(&user_) != 0) {
        hui::sys::log("[BIBLIA] no initial user");
        return false;
    }
    (void)scePadInit();
    for (int attempt = 0; attempt < 20; ++attempt) {
        handle_ = scePadOpen(user_, 0, 0, nullptr);
        if (handle_ >= 0) {
            hui::sys::log("[BIBLIA] pad open user=0x%08x handle=%d",
                          static_cast<unsigned>(user_), handle_);
            return true;
        }
        hui::sys::sleep_us(50000);
    }
    handle_ = -1;
    return false;
}

void DualSensePad::close() {
    if (handle_ >= 0) {
        scePadClose(handle_);
        handle_ = -1;
    }
    if (owns_user_service_) {
        sceUserServiceTerminate();
        owns_user_service_ = false;
    }
}

std::size_t DualSensePad::read(std::span<hui::PadSample> out, std::int64_t now_us, TouchSwipe& swipe_out) {
    swipe_out = TouchSwipe::none;
    if (out.empty()) return 0;
    if (handle_ < 0) {
        out[0] = hui::PadSample{};
        return 1;
    }
    RawPadSample raw[64];
    const int limit = static_cast<int>(out.size() < 64 ? out.size() : 64);
    const int count = scePadRead(handle_, raw, limit);
    if (count <= 0) return 0;

    for (int i = 0; i < count; ++i) {
        const RawPadSample& r = raw[i];
        hui::PadSample& dst = out[static_cast<std::size_t>(i)];
        dst.buttons = r.buttons;
        dst.left_x = r.left_x;
        dst.left_y = r.left_y;
        dst.right_x = r.right_x;
        dst.right_y = r.right_y;
        dst.l2 = r.l2;
        dst.r2 = r.r2;
        dst.connected = (r.connected != 0);

        if (!dst.connected || (r.buttons & hui::pad_bits::kIntercepted) != 0) {
            touching_ = false;
            fired_this_touch_ = false;
            continue;
        }

        const std::uint8_t num = r.touch_data.touch_num;
        if (num == 1) {
            const RawTouchPoint& pt = r.touch_data.touch[0];
            if (!touching_ || pt.id != touch_id_) {
                touching_ = true;
                fired_this_touch_ = false;
                touch_id_ = pt.id;
                start_x_ = pt.x;
                start_y_ = pt.y;
            } else if (!fired_this_touch_ && (now_us - last_swipe_us_) >= kSwipeCooldownUs) {
                const int dx = static_cast<int>(pt.x) - static_cast<int>(start_x_);
                const int dy = static_cast<int>(pt.y) - static_cast<int>(start_y_);
                if (std::abs(dx) >= kSwipeThresholdX && std::abs(dx) > (std::abs(dy) * 3) / 2) {
                    swipe_out = (dx < 0) ? TouchSwipe::left : TouchSwipe::right;
                    fired_this_touch_ = true;
                    last_swipe_us_ = now_us;
                }
            }
        } else {
            touching_ = false;
            fired_this_touch_ = false;
        }
    }
    return static_cast<std::size_t>(count);
}

} // namespace biblia
