#pragma once
extern "C" {
#include "quickjs.h"
}

void ps5_react_install_host_api(JSContext* ctx);
bool ps5_react_frame(JSContext* ctx, double elapsed_ms);
bool ps5_react_exit_requested();
