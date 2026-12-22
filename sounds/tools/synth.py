#!/usr/bin/env python3
"""صداهای ساخته‌شده با کد (بدون هزینه و بدون محدودیت ElevenLabs).

استفاده:  python3 sounds/tools/synth.py <پوشهٔ خروجی>
نیاز:     numpy، scipy، ffmpeg
هر صدا WAV موقت می‌شود، با اوج ۱- دسی‌بل یکدست و به MP3 تبدیل می‌شود.
برای نسخهٔ تازه، پارامترهای جدول SOUNDS را عوض کن (فرکانس، طول، ...).
ریشه: میکس نسخهٔ ۳ موشن «سامانه سوم خرداد»، دسامبر ۲۰۲۶.
"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 48000
rng = np.random.default_rng(8)

def filt(a, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), a, axis=0)
def t_(d): return np.arange(int(d * SR)) / SR
def nz(d): return rng.normal(size=int(d * SR))
def pan(m, p=0.): return np.stack([m * np.cos((p + 1) * np.pi / 4), m * np.sin((p + 1) * np.pi / 4)], -1) * 1.2

def dohol(f0=62, d=1.1, rim=.5):
    t = t_(d); ph = 2 * np.pi * np.cumsum(f0 * (1 + 1.6 * np.exp(-t * 38))) / SR
    a = np.sin(ph) * np.exp(-t * 4.2) + .45 * np.sin(ph * 1.58 + .4) * np.exp(-t * 9) + .3 * np.sin(ph * 2.24) * np.exp(-t * 13)
    s = filt(nz(d), 'bandpass', [900, 5200]) * np.exp(-t * 60) * 1.1 * rim + filt(nz(d), 'lowpass', 500) * np.exp(-t * 30) * .8
    return pan(np.tanh(1.7 * (a + s)))

def sub(f=42, d=1.8, dr=.5):
    t = t_(d); return pan(np.tanh(1.5 * np.sin(2 * np.pi * np.cumsum(f * (1 + dr * np.exp(-t * 9))) / SR) * np.exp(-t * 2.3)))

def shing(d=1.4, b=2100):
    t = t_(d)
    a = sum(np.sin(2 * np.pi * b * r * t * (1 + .0008 * np.sin(2 * np.pi * 5 * t)) + rng.uniform(0, 6)) * np.exp(-t * (2.6 + i * .8)) / (1 + i * .35)
            for i, r in enumerate((1, 1.51, 2.27, 2.93, 3.61, 4.4)))
    sc = filt(nz(d), 'highpass', 4200) * np.exp(-((t - .07) / .05) ** 2) * 2.2
    return np.stack([a * .42 + sc, np.roll(a, 310) * .42 + np.roll(sc, 90)], -1) * .5

def gravel(d=.55):
    a = np.zeros(int(d * SR))
    for _ in range(170):
        i = int(rng.power(.55) * (len(a) - 2400)); n = rng.integers(200, 1500)
        a[i:i + n] += rng.normal(size=n) * np.exp(-np.arange(n) / n * 5) * rng.uniform(.2, 1)
    return pan(filt(a, 'bandpass', [350, 7000]) * np.exp(-t_(d) * 5)) * .8

def surge(d=.8):
    t = t_(d)
    z = np.sign(np.sin(2 * np.pi * 100 * t)) * .4 + np.sin(2 * np.pi * 200 * t) * .4 + filt(nz(d), 'highpass', 3000) * .3 * (np.sin(2 * np.pi * 100 * t) > .4)
    return pan(filt(z * np.exp(-t * 4.5) * np.clip(t / .05, 0, 1), 'bandpass', [120, 6500]) + np.pad(dohol(120, .25, 1.2)[:, 0], (0, len(t) - int(.25 * SR))) * .9)

def whoosh(d=.6, pk=.7, lo=250, hi=3800, p0=-.7, p1=.7):
    """pk: جای اوج از ۰ تا ۱؛ p0 و p1: حرکت از چپ (۱-) به راست (۱)."""
    t = t_(d) / d; e = np.where(t < pk, (t / pk) ** 2.6, ((1 - t) / (1 - pk)) ** 1.6)
    a = filt(nz(d), 'bandpass', [lo, hi]); b = filt(nz(d), 'bandpass', [lo * 2.4, hi * 2]) * (t / pk).clip(0, 1)
    p = (p0 + (p1 - p0) * t + 1) * np.pi / 4; m = (a + b) * e
    return np.stack([m * np.cos(p), m * np.sin(p)], -1)

def beep(f=1480, d=.07):
    t = t_(d); return pan(np.sin(2 * np.pi * f * t) * np.clip(t / .003, 0, 1) * np.clip((d - t) / .02, 0, 1) * (1 + .3 * np.sin(2 * np.pi * f * 2 * t)))

def target_lock():
    """بوق‌های تندشونده و تُن ممتد پایان؛ زمان‌بندی همان میکس نسخهٔ ۳ (۲۴ فریم)."""
    out = np.zeros((int(1.35 * SR), 2)); f, g = 0., 9.5
    def put(a, fr):
        i = int(fr / 24 * SR); out[i:i + len(a)] += a
    while f < 26:
        put(beep(1320 if f < 18 else 1560, .055), f); f += g; g = max(1.9, g * .80)
    t = t_(.16); put(pan(np.sin(2 * np.pi * 1760 * t) * np.clip(t / .003, 0, 1) * np.clip((.16 - t) / .02, 0, 1)), 26.5)
    return out

def launcher_motor(d=1.85):
    t = t_(d); k = np.sin(np.pi * t / d)
    return pan(filt(np.sin(2 * np.pi * np.cumsum(70 + 95 * k) / SR) * k.clip(0) ** .7 * .5 + filt(nz(d), 'bandpass', [1800, 6000]) * .10 * k, 'lowpass', 5000))

def rumble(d=4.):
    r = np.cumsum(nz(d)) * .02; return pan(filt(r, 'bandpass', [35, 240]) * np.exp(-t_(d) * .55))

SOUNDS = {
    'dohol-hit-deep': lambda: dohol(50, 1.4, 1.),
    'dohol-hit-high': lambda: dohol(88, .7, .9),
    'sub-drop': lambda: sub(33, 2.8, .9),
    'metal-shing': lambda: shing(1.3),
    'gravel-crunch': lambda: gravel(.55),
    'electric-surge': lambda: surge(.8),
    'whoosh-to-cut': lambda: whoosh(.62, .9, 200, 4200, -.8, .5),
    'whoosh-blast': lambda: whoosh(1.4, .10, 150, 3200, -.2, .8),
    'target-lock-beeps': target_lock,
    'launcher-motor': launcher_motor,
    'low-rumble': rumble,
}

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for name, make in SOUNDS.items():
        a = make(); n = min(len(a) // 4, int(.03 * SR)); a[-n:] *= np.linspace(1, 0, n)[:, None]
        a = a / np.abs(a).max() * 10 ** (-1 / 20)
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            wavfile.write(w.name, SR, (a * 32767).astype(np.int16))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-c:a', 'libmp3lame', '-b:a', '160k', str(out / f'{name}.mp3')], check=True)
        print(name)
