// BibliaPS5 native process shims. GPL-3.0-or-later.
// Adapted from ps5-homebrew-ui lifecycle/TLS/splash shims; allows sandboxed
// read access to /app0 and read/write access to /download0.
#include <errno.h>
#include <stdint.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

extern int sceKernelUsleep(uint32_t microseconds);
extern int __real_sceKernelDebugOutText(int channel, const char* text);
extern int __real_sceSystemServiceHideSplashScreen(void);

__attribute__((noreturn)) void catchReturnFromMain(int status) {
    (void)status;
    for (;;) sceKernelUsleep(100000);
}

void hui_glapi_tls_context_init(void) __asm__("_ZTH23_mesa_glapi_tls_Context");
void hui_glapi_tls_context_init(void) {}

struct BibliaNotifyRequest {
    char reserved[45];
    char message[3075];
};

extern int sceKernelSendNotificationRequest(int, struct BibliaNotifyRequest*, size_t, int)
    __attribute__((weak));

void biblia_notify(const char* message) {
    if (!message || !*message) return;
    __real_sceKernelDebugOutText(0, message);
    if (sceKernelSendNotificationRequest) {
        struct BibliaNotifyRequest req = {0};
        snprintf(req.message, sizeof req.message, "%s", message);
        (void)sceKernelSendNotificationRequest(0, &req, sizeof req, 0);
    }
}

__attribute__((noreturn)) void __assert(const char* function, const char* file,
                                       int line, const char* expression) {
    const char* basename = file ? strrchr(file, '/') : NULL;
    basename = basename ? basename + 1 : (file ? file : "unknown");
    char message[768];
    snprintf(message, sizeof message,
             "BibliaPS5: erro interno\n%.96s:%d\n%.180s\n%.220s",
             basename, line, function ? function : "unknown",
             expression ? expression : "unknown");
    biblia_notify(message);
    abort();
}

char* __wrap_getcwd(char* buf, size_t size) {
    if (!buf || size < 2) {
        errno = EINVAL;
        return NULL;
    }
    buf[0] = '/';
    buf[1] = '\0';
    return buf;
}

int mkstemps(char* name, int suffix) {
    (void)name;
    (void)suffix;
    errno = EPERM;
    return -1;
}

int mkstemp(char* name) {
    (void)name;
    errno = EPERM;
    return -1;
}

int isatty(int descriptor) {
    (void)descriptor;
    errno = ENOTTY;
    return 0;
}

__attribute__((visibility("hidden"))) void arc4random_buf(void* buf, size_t n) {
    struct timespec ts = {0, 0};
    clock_gettime(CLOCK_MONOTONIC, &ts);
    uint64_t x = ((uint64_t)ts.tv_sec << 32) ^ (uint64_t)ts.tv_nsec ^ 0x9e3779b97f4a7c15ULL;
    uint8_t* p = (uint8_t*)buf;
    for (size_t i = 0; i < n; ++i) {
        x ^= x >> 12;
        x ^= x << 25;
        x ^= x >> 27;
        p[i] = (uint8_t)((x * 0x2545F4914F6CDD1DULL) >> 56);
    }
}

struct tm* gmtime_r(const time_t* timer, struct tm* result) {
    if (!timer || !result) return NULL;
    int64_t secs = (int64_t)*timer;
    int64_t days = secs >= 0 ? secs / 86400 : (secs - 86399) / 86400;
    int64_t rem = secs - days * 86400;
    result->tm_hour = (int)(rem / 3600);
    result->tm_min = (int)((rem % 3600) / 60);
    result->tm_sec = (int)(rem % 60);
    result->tm_wday = (int)((days + 4) % 7);
    if (result->tm_wday < 0) result->tm_wday += 7;
    int64_t z = days + 719468;
    int64_t era = (z >= 0 ? z : z - 146096) / 146097;
    unsigned doe = (unsigned)(z - era * 146097);
    unsigned yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    int64_t y = (int64_t)yoe + era * 400;
    unsigned doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    unsigned mp = (5 * doy + 2) / 153;
    unsigned d = doy - (153 * mp + 2) / 5 + 1;
    unsigned m = mp < 10 ? mp + 3 : mp - 9;
    y += (m <= 2);
    result->tm_year = (int)(y - 1900);
    result->tm_mon = (int)(m - 1);
    result->tm_mday = (int)d;
    result->tm_yday = (int)(doy < 306 ? doy + 59 + (((y % 4 == 0) && (y % 100 != 0 || y % 400 == 0)) ? 1 : 0) : doy - 306);
    result->tm_isdst = 0;
    return result;
}

static int splash_released = 0;
void hui_release_splash(void) { splash_released = 1; }

int __wrap_sceSystemServiceHideSplashScreen(void) {
    return splash_released ? __real_sceSystemServiceHideSplashScreen() : 0;
}

int __wrap_sceKernelDebugOutText(int channel, const char* text) {
    return __real_sceKernelDebugOutText(channel, text);
}

void openlog(const char* identifier, int option, int facility) {
    (void)identifier;
    (void)option;
    (void)facility;
}

FILE* popen(const char* command, const char* mode) {
    (void)command;
    (void)mode;
    errno = EPERM;
    return NULL;
}

int pclose(FILE* stream) {
    (void)stream;
    errno = EPERM;
    return -1;
}

char* __wrap_getenv(const char* name) {
    (void)name;
    return NULL;
}

int __wrap_system(const char* command) {
    (void)command;
    errno = EPERM;
    return -1;
}

FILE* __wrap_fdopen(int descriptor, const char* mode) {
    (void)descriptor;
    (void)mode;
    errno = EPERM;
    return NULL;
}
