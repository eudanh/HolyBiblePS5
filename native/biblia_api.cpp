#include "biblia_api.hpp"
#include "biblia_audio.hpp"
#include "biblia_db.hpp"
#include "host_api.hpp"
#include "system_language.hpp"

#include <ctime>
#include <cstring>
#include <string>

extern "C" {
#include "er_runtime.h"
int sceSystemServiceParamGetInt(int param_id, int* value);
}

namespace {

bool g_exit_requested = false;
GamepadState g_pad_state{};

std::string js_str(JSContext* ctx, JSValueConst val) {
    const char* s = JS_ToCString(ctx, val);
    if (!s) return "";
    std::string out(s);
    JS_FreeCString(ctx, s);
    return out;
}

int js_int(JSContext* ctx, JSValueConst val, int fallback = 0) {
    int32_t out = fallback;
    if (JS_ToInt32(ctx, &out, val) != 0) return fallback;
    return out;
}

JSValue fn_exit_app(JSContext*, JSValueConst, int, JSValueConst*) {
    g_exit_requested = true;
    return JS_UNDEFINED;
}

JSValue fn_pad_state(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    JSValue out = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, out, "connected", JS_NewBool(ctx, g_pad_state.connected ? 1 : 0));
    JS_SetPropertyStr(ctx, out, "leftX", JS_NewFloat64(ctx, g_pad_state.left_x));
    JS_SetPropertyStr(ctx, out, "leftY", JS_NewFloat64(ctx, g_pad_state.left_y));
    JS_SetPropertyStr(ctx, out, "rightX", JS_NewFloat64(ctx, g_pad_state.right_x));
    JS_SetPropertyStr(ctx, out, "rightY", JS_NewFloat64(ctx, g_pad_state.right_y));
    JS_SetPropertyStr(ctx, out, "l2", JS_NewFloat64(ctx, g_pad_state.l2));
    JS_SetPropertyStr(ctx, out, "r2", JS_NewFloat64(ctx, g_pad_state.r2));
    JS_SetPropertyStr(ctx, out, "buttons", JS_NewUint32(ctx, g_pad_state.buttons));
    return out;
}

JSValue fn_list_translations(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    const auto list = biblia::db_list_translations();
    JSValue arr = JS_NewArray(ctx);
    for (std::size_t i = 0; i < list.size(); ++i) {
        JSValue obj = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, obj, "code", JS_NewString(ctx, list[i].code.c_str()));
        JS_SetPropertyStr(ctx, obj, "name", JS_NewString(ctx, list[i].name.c_str()));
        JS_SetPropertyStr(ctx, obj, "shortName", JS_NewString(ctx, list[i].short_name.c_str()));
        JS_SetPropertyStr(ctx, obj, "license", JS_NewString(ctx, list[i].license.c_str()));
        JS_SetPropertyStr(ctx, obj, "languageCode", JS_NewString(ctx, list[i].language_code.c_str()));
        JS_SetPropertyStr(ctx, obj, "languageName", JS_NewString(ctx, list[i].language_name.c_str()));
        JS_SetPropertyStr(ctx, obj, "external", JS_NewBool(ctx, list[i].external ? 1 : 0));
        JS_SetPropertyUint32(ctx, arr, static_cast<std::uint32_t>(i), obj);
    }
    return arr;
}

JSValue fn_list_books(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    const auto list = biblia::db_list_books();
    JSValue arr = JS_NewArray(ctx);
    for (std::size_t i = 0; i < list.size(); ++i) {
        JSValue obj = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, obj, "id", JS_NewInt32(ctx, list[i].id));
        JS_SetPropertyStr(ctx, obj, "usfx", JS_NewString(ctx, list[i].usfx.c_str()));
        JS_SetPropertyStr(ctx, obj, "testament", JS_NewString(ctx, list[i].testament.c_str()));
        JS_SetPropertyStr(ctx, obj, "name", JS_NewString(ctx, list[i].name.c_str()));
        JS_SetPropertyStr(ctx, obj, "abbr", JS_NewString(ctx, list[i].abbr.c_str()));
        JS_SetPropertyStr(ctx, obj, "aliases", JS_NewString(ctx, list[i].aliases.c_str()));
        JS_SetPropertyStr(ctx, obj, "chapters", JS_NewInt32(ctx, list[i].chapters));
        JS_SetPropertyUint32(ctx, arr, static_cast<std::uint32_t>(i), obj);
    }
    return arr;
}

JSValue fn_get_chapter(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 3) return JS_NULL;
    const std::string tr = js_str(ctx, argv[0]);
    const int book = js_int(ctx, argv[1], 19);
    const int chapter = js_int(ctx, argv[2], 23);
    const auto data = biblia::db_get_chapter(tr, book, chapter);

    JSValue out = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, out, "book", JS_NewInt32(ctx, data.book));
    JS_SetPropertyStr(ctx, out, "chapter", JS_NewInt32(ctx, data.chapter));

    JSValue h_arr = JS_NewArray(ctx);
    for (std::size_t i = 0; i < data.headings.size(); ++i) {
        JSValue h = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, h, "verse", JS_NewInt32(ctx, data.headings[i].verse));
        JS_SetPropertyStr(ctx, h, "title", JS_NewString(ctx, data.headings[i].title.c_str()));
        JS_SetPropertyUint32(ctx, h_arr, static_cast<std::uint32_t>(i), h);
    }
    JS_SetPropertyStr(ctx, out, "headings", h_arr);

    JSValue v_arr = JS_NewArray(ctx);
    for (std::size_t i = 0; i < data.verses.size(); ++i) {
        JSValue v = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, v, "verse", JS_NewInt32(ctx, data.verses[i].verse));
        JS_SetPropertyStr(ctx, v, "text", JS_NewString(ctx, data.verses[i].text.c_str()));
        JS_SetPropertyUint32(ctx, v_arr, static_cast<std::uint32_t>(i), v);
    }
    JS_SetPropertyStr(ctx, out, "verses", v_arr);
    return out;
}

JSValue fn_search(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 2) return JS_NULL;
    const std::string tr = js_str(ctx, argv[0]);
    const std::string q = js_str(ctx, argv[1]);
    const std::string filter = argc >= 3 ? js_str(ctx, argv[2]) : "all";
    const int limit = argc >= 4 ? js_int(ctx, argv[3], 60) : 60;
    const int offset = argc >= 5 ? js_int(ctx, argv[4], 0) : 0;
    const auto res = biblia::db_search(tr, q, filter, limit, offset);

    JSValue out = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, out, "total", JS_NewInt32(ctx, res.total));
    JSValue arr = JS_NewArray(ctx);
    for (std::size_t i = 0; i < res.hits.size(); ++i) {
        JSValue hit = JS_NewObject(ctx);
        JS_SetPropertyStr(ctx, hit, "book", JS_NewInt32(ctx, res.hits[i].book));
        JS_SetPropertyStr(ctx, hit, "bookName", JS_NewString(ctx, res.hits[i].book_name.c_str()));
        JS_SetPropertyStr(ctx, hit, "chapter", JS_NewInt32(ctx, res.hits[i].chapter));
        JS_SetPropertyStr(ctx, hit, "verse", JS_NewInt32(ctx, res.hits[i].verse));
        JS_SetPropertyStr(ctx, hit, "text", JS_NewString(ctx, res.hits[i].text.c_str()));
        JS_SetPropertyUint32(ctx, arr, static_cast<std::uint32_t>(i), hit);
    }
    JS_SetPropertyStr(ctx, out, "results", arr);
    return out;
}

JSValue fn_get_verse(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 4) return JS_NULL;
    const std::string tr = js_str(ctx, argv[0]);
    const int book = js_int(ctx, argv[1], 19);
    const int chapter = js_int(ctx, argv[2], 23);
    const int verse = js_int(ctx, argv[3], 1);
    const auto hit = biblia::db_get_verse(tr, book, chapter, verse);
    if (hit.text.empty()) return JS_NULL;

    JSValue out = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, out, "book", JS_NewInt32(ctx, hit.book));
    JS_SetPropertyStr(ctx, out, "bookName", JS_NewString(ctx, hit.book_name.c_str()));
    JS_SetPropertyStr(ctx, out, "chapter", JS_NewInt32(ctx, hit.chapter));
    JS_SetPropertyStr(ctx, out, "verse", JS_NewInt32(ctx, hit.verse));
    JS_SetPropertyStr(ctx, out, "text", JS_NewString(ctx, hit.text.c_str()));
    return out;
}

JSValue fn_get_random_verse(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 1) return JS_NULL;
    const std::string tr = js_str(ctx, argv[0]);
    const int seed = argc >= 2 ? js_int(ctx, argv[1], 1) : 1;
    const auto hit = biblia::db_get_random_verse(tr, seed);
    if (hit.text.empty()) return JS_NULL;

    JSValue out = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, out, "book", JS_NewInt32(ctx, hit.book));
    JS_SetPropertyStr(ctx, out, "bookName", JS_NewString(ctx, hit.book_name.c_str()));
    JS_SetPropertyStr(ctx, out, "chapter", JS_NewInt32(ctx, hit.chapter));
    JS_SetPropertyStr(ctx, out, "verse", JS_NewInt32(ctx, hit.verse));
    JS_SetPropertyStr(ctx, out, "text", JS_NewString(ctx, hit.text.c_str()));
    return out;
}

JSValue fn_load_state(JSContext* ctx, JSValueConst, int, JSValueConst*) {
    const std::string s = biblia::store_load_state();
    return JS_NewString(ctx, s.c_str());
}

JSValue fn_save_state(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 1) return JS_FALSE;
    const std::string s = js_str(ctx, argv[0]);
    return JS_NewBool(ctx, biblia::store_save_state(s) ? 1 : 0);
}

JSValue fn_play_sound(JSContext* ctx, JSValueConst, int argc, JSValueConst* argv) {
    if (argc < 1) return JS_FALSE;
    const std::string name = js_str(ctx, argv[0]);
    if (name == "page") {
        biblia::audio_play_page_turn();
        return JS_TRUE;
    }
    if (name == "tick") {
        biblia::audio_play_tick();
        return JS_TRUE;
    }
    return JS_FALSE;
}

} // namespace

void ps5_react_install_host_api(JSContext* ctx) {
    timespec now{};
    if (clock_gettime(CLOCK_REALTIME, &now) == 0) {
        er_runtime_set_wall_clock(static_cast<std::int64_t>(now.tv_sec) * 1000 + now.tv_nsec / 1000000);
    }

    JSValue global = JS_GetGlobalObject(ctx);

    JSValue api = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, api, "platform", JS_NewString(ctx, "ps5"));
    int sys_lang = -1;
    const int lang_status = sceSystemServiceParamGetInt(1, &sys_lang);
    JS_SetPropertyStr(ctx, api, "language", JS_NewString(ctx, biblia::system_language(lang_status, sys_lang)));
    JS_SetPropertyStr(ctx, api, "systemLanguage", JS_NewInt32(ctx, sys_lang));
    JS_SetPropertyStr(ctx, api, "languageReadStatus", JS_NewInt32(ctx, lang_status));
    JS_SetPropertyStr(ctx, api, "exit", JS_NewCFunction(ctx, fn_exit_app, "exit", 0));
    JSValue pad = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, pad, "state", JS_NewCFunction(ctx, fn_pad_state, "state", 0));
    JS_SetPropertyStr(ctx, api, "pad", pad);
    JS_SetPropertyStr(ctx, global, "__ps5ReactNative", api);

    JSValue bib = JS_NewObject(ctx);
    JS_SetPropertyStr(ctx, bib, "listTranslations", JS_NewCFunction(ctx, fn_list_translations, "listTranslations", 0));
    JS_SetPropertyStr(ctx, bib, "listBooks", JS_NewCFunction(ctx, fn_list_books, "listBooks", 0));
    JS_SetPropertyStr(ctx, bib, "getChapter", JS_NewCFunction(ctx, fn_get_chapter, "getChapter", 3));
    JS_SetPropertyStr(ctx, bib, "search", JS_NewCFunction(ctx, fn_search, "search", 5));
    JS_SetPropertyStr(ctx, bib, "getVerse", JS_NewCFunction(ctx, fn_get_verse, "getVerse", 4));
    JS_SetPropertyStr(ctx, bib, "getRandomVerse", JS_NewCFunction(ctx, fn_get_random_verse, "getRandomVerse", 2));
    JS_SetPropertyStr(ctx, bib, "loadState", JS_NewCFunction(ctx, fn_load_state, "loadState", 0));
    JS_SetPropertyStr(ctx, bib, "saveState", JS_NewCFunction(ctx, fn_save_state, "saveState", 1));
    JS_SetPropertyStr(ctx, bib, "playSound", JS_NewCFunction(ctx, fn_play_sound, "playSound", 1));
    JS_SetPropertyStr(ctx, global, "__bibliaNative", bib);

    JS_FreeValue(ctx, global);
}

bool ps5_react_exit_requested() { return g_exit_requested; }
void ps5_react_set_gamepad(const GamepadState& value) { g_pad_state = value; }

bool ps5_react_frame(JSContext* ctx, double elapsed_ms) {
    JSValue global = JS_GetGlobalObject(ctx);
    JSValue fn = JS_GetPropertyStr(ctx, global, "__ps5ReactFrame");
    bool ok = true;
    if (JS_IsFunction(ctx, fn)) {
        JSValue arg = JS_NewFloat64(ctx, elapsed_ms);
        JSValue result = JS_Call(ctx, fn, global, 1, &arg);
        ok = !JS_IsException(result);
        if (!ok) JS_FreeValue(ctx, JS_GetException(ctx));
        JS_FreeValue(ctx, result);
        JS_FreeValue(ctx, arg);
    }
    JS_FreeValue(ctx, fn);
    JS_FreeValue(ctx, global);
    return ok;
}
