#include "biblia_audio.hpp"
#include "audio/mixer.hpp"
#include "platform/ps5/audio_out.hpp"

#include <cmath>
#include <cstdint>
#include <vector>

namespace biblia {
namespace {

hui::audio::Mixer g_mixer;
hui::ps5::AudioOut g_out;
bool g_started = false;

std::vector<float> g_page_pcm;
std::vector<float> g_tick_pcm;
hui::audio::Clip g_page_clip{};
hui::audio::Clip g_tick_clip{};

void build_clips() {
    constexpr int rate = hui::audio::kSampleRate;
    constexpr double kPi = 3.14159265358979323846;

    // 1. Soft dry paper page-turn (~165ms)
    const int page_frames = (rate * 165) / 1000;
    g_page_pcm.resize(static_cast<std::size_t>(page_frames) * 2);
    std::uint32_t rng = 0x23119u;
    float lp1 = 0.0f, lp2 = 0.0f, hp = 0.0f, prev = 0.0f;
    for (int i = 0; i < page_frames; ++i) {
        const float t = static_cast<float>(i) / static_cast<float>(page_frames);
        const float env = std::pow(std::sin(static_cast<float>(kPi) * t), 1.6f) *
                          (0.65f + 0.35f * std::sin(static_cast<float>(kPi) * (t * 2.2f < 1.0f ? t * 2.2f : 1.0f)));
        rng ^= rng << 13;
        rng ^= rng >> 17;
        rng ^= rng << 5;
        const float white = (static_cast<float>(rng & 0xFFFFu) / 32768.0f) - 1.0f;
        lp1 += 0.22f * (white - lp1);
        lp2 += 0.16f * (lp1 - lp2);
        hp = 0.88f * (hp + lp2 - prev);
        prev = lp2;
        const float s = hp * env * 0.28f;
        g_page_pcm[static_cast<std::size_t>(i) * 2] = s;
        g_page_pcm[static_cast<std::size_t>(i) * 2 + 1] = s * 0.96f;
    }
    g_page_clip.samples = g_page_pcm.data();
    g_page_clip.frames = static_cast<std::size_t>(page_frames);

    // 2. Subtle quiet UI tick (~24ms)
    const int tick_frames = (rate * 24) / 1000;
    g_tick_pcm.resize(static_cast<std::size_t>(tick_frames) * 2);
    for (int i = 0; i < tick_frames; ++i) {
        const float t = static_cast<float>(i) / static_cast<float>(rate);
        const float env = std::exp(-t * 150.0f);
        const float s = (std::sin(2.0f * static_cast<float>(kPi) * 620.0f * t) * 0.6f +
                         std::sin(2.0f * static_cast<float>(kPi) * 1240.0f * t) * 0.4f) * env * 0.12f;
        g_tick_pcm[static_cast<std::size_t>(i) * 2] = s;
        g_tick_pcm[static_cast<std::size_t>(i) * 2 + 1] = s;
    }
    g_tick_clip.samples = g_tick_pcm.data();
    g_tick_clip.frames = static_cast<std::size_t>(tick_frames);
}

} // namespace

void audio_start() {
    if (g_started) return;
    build_clips();
    g_mixer.set_master_gain(0.85f);
    g_started = g_out.start(g_mixer);
}

void audio_stop() {
    if (!g_started) return;
    g_mixer.stop_all();
    g_out.stop();
    g_started = false;
}

void audio_play_page_turn() {
    if (!g_started || !g_page_clip.samples) return;
    hui::audio::PlayParams p{};
    p.gain = 0.85f;
    p.bus = hui::audio::Bus::sfx;
    g_mixer.play_clip(&g_page_clip, p);
}

void audio_play_tick() {
    if (!g_started || !g_tick_clip.samples) return;
    hui::audio::PlayParams p{};
    p.gain = 0.65f;
    p.bus = hui::audio::Bus::ui;
    g_mixer.play_clip(&g_tick_clip, p);
}

} // namespace biblia
