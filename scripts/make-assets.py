#!/usr/bin/env python3
"""Generate editorial PS5 icon0.png (512x512) and subtle page-turn / tick WAV assets."""
import math
import random
import struct
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / "app" / "assets"
SCE_SYS = ROOT / "app" / "sce_sys"


def make_icon() -> None:
    SCE_SYS.mkdir(parents=True, exist_ok=True)
    svg = """<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#F6F1E7"/>
  <rect x="28" y="28" width="456" height="456" fill="none" stroke="#D8CFC0" stroke-width="2"/>
  <rect x="38" y="38" width="436" height="436" fill="none" stroke="#E5DDD0" stroke-width="1"/>
  <rect x="28" y="28" width="16" height="456" fill="#7A2923"/>
  <polygon points="416,28 452,28 452,120 434,102 416,120" fill="#7A2923"/>
  <text x="264" y="218" text-anchor="middle" font-family="Noto Serif" font-weight="700" font-size="62" fill="#1E1B18" letter-spacing="3">BÍBLIA</text>
  <text x="264" y="286" text-anchor="middle" font-family="Noto Serif" font-weight="700" font-size="54" fill="#1E1B18" letter-spacing="2">SAGRADA</text>
  <line x1="200" y1="322" x2="328" y2="322" stroke="#7A2923" stroke-width="2"/>
  <text x="264" y="364" text-anchor="middle" font-family="Noto Serif" font-style="italic" font-size="26" fill="#6B6257">Edição de Leitura</text>
  <text x="264" y="426" text-anchor="middle" font-family="Noto Sans" font-size="18" fill="#8C8275" letter-spacing="4">66 LIVROS</text>
</svg>
"""
    svg_path = SCE_SYS / "icon0.svg"
    png_path = SCE_SYS / "icon0.png"
    svg_path.write_text(svg, encoding="utf-8")
    subprocess.run(
        ["rsvg-convert", "-w", "512", "-h", "512", str(svg_path), "-o", str(png_path)],
        check=True,
    )
    svg_path.unlink()
    print("Wrote", png_path)


def write_wav(path: Path, samples: list[int], rate: int = 48000) -> None:
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(rate)
        wf.writeframes(struct.pack(f"<{len(samples)}h", *samples))
    print("Wrote", path, f"({len(samples)} frames)")


def make_page_turn_wav() -> None:
    """Synthesize a soft, natural, matte paper page-turn brush sound (~170ms)."""
    rate = 48000
    duration = 0.17
    n = int(rate * duration)
    rng = random.Random(23119)
    samples = []
    lp1 = 0.0
    lp2 = 0.0
    hp = 0.0
    prev = 0.0
    for i in range(n):
        t = i / n
        env = math.sin(math.pi * t) ** 1.6 * (0.65 + 0.35 * math.sin(math.pi * min(1.0, t * 2.2)))
        white = rng.uniform(-1.0, 1.0)
        lp1 += 0.22 * (white - lp1)
        lp2 += 0.16 * (lp1 - lp2)
        hp = 0.88 * (hp + lp2 - prev)
        prev = lp2
        val = hp * env * 0.24
        samples.append(max(-32767, min(32767, int(val * 32767))))
    write_wav(ASSETS / "page-turn.wav", samples, rate)


def make_tick_wav() -> None:
    """Synthesize a very quiet paper/wood UI focus tick (~28ms)."""
    rate = 48000
    n = int(rate * 0.028)
    samples = []
    for i in range(n):
        t = i / rate
        env = math.exp(-t * 140.0)
        sig = (math.sin(2 * math.pi * 620.0 * t) * 0.6 + math.sin(2 * math.pi * 1240.0 * t) * 0.4) * env * 0.14
        samples.append(max(-32767, min(32767, int(sig * 32767))))
    write_wav(ASSETS / "ui-tick.wav", samples, rate)


if __name__ == "__main__":
    make_icon()
    make_page_turn_wav()
    make_tick_wav()
