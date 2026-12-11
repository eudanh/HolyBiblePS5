#pragma once
#include "core/input.hpp"
#include <cstdint>
#include <span>

namespace biblia {

enum class TouchSwipe : std::uint8_t {
    none = 0,
    left,   // finger moved right-to-left -> next page
    right,  // finger moved left-to-right -> previous page
};

// DualSense wrapper around scePad that returns standard hui::PadSample
// plus horizontal touchpad swipe gesture detection.
class DualSensePad {
public:
    ~DualSensePad();
    bool open();
    void close();
    std::size_t read(std::span<hui::PadSample> out, std::int64_t now_us, TouchSwipe& swipe_out);
    int handle() const { return handle_; }

private:
    int user_ = -1;
    int handle_ = -1;
    bool owns_user_service_ = false;

    // Touchpad swipe state
    bool touching_ = false;
    bool fired_this_touch_ = false;
    std::uint8_t touch_id_ = 0;
    std::uint16_t start_x_ = 0;
    std::uint16_t start_y_ = 0;
    std::int64_t last_swipe_us_ = 0;
};

} // namespace biblia
