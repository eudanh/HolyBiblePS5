// BibliaPS5 native host. GPL-3.0-or-later.
// Display/render lifecycle adapted from PS5 React by half144 and contributors.
#include "app_config.hpp"
#include "biblia_api.hpp"
#include "biblia_audio.hpp"
#include "biblia_db.hpp"
#include "biblia_pad.hpp"
#include "core/input.hpp"
#include "damage_tracker.hpp"
#include "gl_presenter.hpp"
#include "host_api.hpp"
#include "js_heap.hpp"
#include "platform/ps5/display_egl.hpp"
#include "platform/ps5/system.hpp"

#include <algorithm>
#include <cstdio>
#include <pthread.h>
#include <span>
#include <utility>

extern "C" {
#include "er_runtime.h"
#include "er_scene.h"
#include "native_renderer.h"
#include "software_backend.h"
void er_register_assets(void);
void biblia_notify(const char* message);
extern const char proof_bundle[];
extern const unsigned long proof_bundle_length;
}

namespace {

void log_line(const char* line) {
    hui::sys::log("[BIBLIA] %s", line);
}

bool dispatch(const char* action) {
    JSContext* ctx = er_runtime_context();
    JSValue global = JS_GetGlobalObject(ctx);
    JSValue fn = JS_GetPropertyStr(ctx, global, "__ps5ReactDispatch");
    JSValue arg = JS_NewString(ctx, action);
    JSValue result = JS_Call(ctx, fn, global, 1, &arg);
    bool ok = !JS_IsException(result);
    if (!ok) JS_FreeValue(ctx, JS_GetException(ctx));
    JS_FreeValue(ctx, result);
    JS_FreeValue(ctx, arg);
    JS_FreeValue(ctx, fn);
    JS_FreeValue(ctx, global);
    return ok;
}

const char* direction_name(hui::Direction value) {
    switch (value) {
        case hui::Direction::up: return "up";
        case hui::Direction::down: return "down";
        case hui::Direction::left: return "left";
        case hui::Direction::right: return "right";
        default: return nullptr;
    }
}

constexpr std::pair<hui::Action, const char*> kActions[] = {
    {hui::Action::confirm, "confirm"},
    {hui::Action::back, "back"},
    {hui::Action::west, "square"},
    {hui::Action::north, "triangle"},
    {hui::Action::menu, "options"},
    {hui::Action::page_prev, "l1"},
    {hui::Action::page_next, "r1"},
    {hui::Action::jump_prev, "l2"},
    {hui::Action::jump_next, "r2"},
    {hui::Action::touch, "touchpad"},
    {hui::Action::left, "dpad-left"},
    {hui::Action::right, "dpad-right"},
    {hui::Action::up, "dpad-up"},
    {hui::Action::down, "dpad-down"},
};

bool run() {
    hui::ps5::Display display;
    biblia::DualSensePad pad;
    GlPresenter presenter;
    hui::InputTracker tracker;
    hui::PadSample samples[64];

    bool runtime = false;
    bool software = false;
    const char* fail_step = nullptr;
    bool ok = display.open(PS5_REACT_SURFACE_WIDTH, PS5_REACT_SURFACE_HEIGHT);
    if (!ok && !fail_step) fail_step = "display.open";
    if (ok) {
        ok = presenter.init(PS5_REACT_WIDTH, PS5_REACT_HEIGHT);
        if (!ok) fail_step = "presenter.init";
    }
    if (ok) {
        software = er_software_backend_init(PS5_REACT_WIDTH, PS5_REACT_HEIGHT);
        ok = software && damage_tracker_install(PS5_REACT_WIDTH, PS5_REACT_HEIGHT);
        if (!ok) fail_step = "software_backend";
    }
    if (ok) {
        ok = pad.open();
        if (!ok) fail_step = "pad.open";
    }
    if (ok) {
        (void)biblia::db_open();
        biblia::audio_start();
    }
    if (ok) {
        ErRuntimeConfig config{};
        config.screen_width = PS5_REACT_WIDTH;
        config.screen_height = PS5_REACT_HEIGHT;
        config.screen_scale = 1;
        config.log = log_line;
        config.max_stack_size = 1024 * 1024;
        config.memory_limit = 32 * 1024 * 1024;
        config.malloc_functions = js_heap_functions();
        config.install_host_globals = ps5_react_install_host_api;
        runtime = er_runtime_init(&config);
        ok = runtime;
        if (!ok) fail_step = "er_runtime_init";
    }
    if (ok) {
        er_register_assets();
        ok = er_runtime_load_source(proof_bundle, proof_bundle_length, "biblia.bundle.js");
        if (!ok) fail_step = "er_runtime_load_source";
    }

    std::int64_t previous = hui::sys::monotonic_us();
    bool first = true;
    GcScheduler gc(hui::sys::monotonic_us);

    while (ok) {
        const std::int64_t now = hui::sys::monotonic_us();
        if (now <= 0) { fail_step = "monotonic_us"; ok = false; break; }

        biblia::TouchSwipe swipe = biblia::TouchSwipe::none;
        const auto count = pad.read(samples, now, swipe);
        const auto input = tracker.update(std::span<const hui::PadSample>(samples, count), now);

        if (swipe == biblia::TouchSwipe::left) {
            gc.input(now);
            ok = dispatch("swipe-left");
        } else if (swipe == biblia::TouchSwipe::right) {
            gc.input(now);
            ok = dispatch("swipe-right");
        }

        if (ok) {
            if (const char* dir = direction_name(input.nav)) {
                gc.input(now);
                ok = dispatch(dir);
            }
        }
        for (const auto& [button, action] : kActions) {
            if (ok && input.is_pressed(button)) {
                gc.input(now);
                ok = dispatch(action);
            }
        }
        if (!ok) { fail_step = "dispatch"; break; }

        er_runtime_pump();
        const double dt_ms = static_cast<double>(std::clamp<std::int64_t>((now - previous) / 1000, 0, 50));
        ok = ps5_react_frame(er_runtime_context(), dt_ms);
        if (!ok) { fail_step = "ps5_react_frame"; break; }
        er_commit();
        if (*er_runtime_last_error()) {
            fail_step = "er_runtime_last_error";
            ok = false;
            break;
        }
        ok = ok && presenter.draw(er_software_framebuffer(), damage_tracker_rects(),
                                  damage_tracker_moves(), display.width(), display.height());
        damage_tracker_clear();
        if (!ok) { fail_step = "presenter.draw"; break; }
        ok = ok && display.swap();
        if (!ok) { fail_step = "display.swap"; break; }
        if (first && ok) {
            hui::sys::hide_splash_screen();
            first = false;
        }
        (void)gc.frame(JS_GetRuntime(er_runtime_context()), now);
        embedded_renderer_tick(static_cast<std::uint32_t>(dt_ms));
        previous = now;
        if (ps5_react_exit_requested()) break;

        const std::int64_t elapsed = hui::sys::monotonic_us() - now;
        if (elapsed >= 0 && elapsed < 16667) {
            hui::sys::sleep_us(static_cast<std::uint32_t>(16667 - elapsed));
        }
    }

    if (!ok && fail_step) {
        const char* js_err = runtime ? er_runtime_last_error() : "";
        char msg[512];
        if (js_err && *js_err) {
            std::snprintf(msg, sizeof msg, "BibliaPS5 falhou em %s:\n%.360s", fail_step, js_err);
        } else {
            std::snprintf(msg, sizeof msg, "BibliaPS5 falhou em %s", fail_step);
        }
        biblia_notify(msg);
        hui::sys::sleep_us(2000000);
    }

    biblia::audio_stop();
    biblia::db_close();
    if (runtime) er_runtime_shutdown();
    if (software) er_software_backend_destroy();
    pad.close();
    presenter.release();
    display.close();
    return ok;
}

void* render_thread(void*) {
    (void)run();
    hui::sys::quit();
    return nullptr;
}

} // namespace

int main() {
    pthread_attr_t attributes;
    if (pthread_attr_init(&attributes) != 0) {
        hui::sys::quit();
        return 1;
    }
    int result = pthread_attr_setstacksize(&attributes, 4 * 1024 * 1024);
    pthread_t thread{};
    if (!result) result = pthread_create(&thread, &attributes, render_thread, nullptr);
    pthread_attr_destroy(&attributes);
    if (!result) pthread_join(thread, nullptr);
    hui::sys::quit();
    return result;
}
