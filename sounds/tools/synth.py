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

# --- افزودهٔ «سامانه مجید» نسخهٔ ۳، ۲۲ دسامبر ۲۰۲۶
def lens_servo(d=.32):           # sight head turning
    t=t_(d);f=420+260*np.sin(np.pi*t/d);a=np.sign(np.sin(2*np.pi*np.cumsum(f)/SR))*.18+np.sin(2*np.pi*np.cumsum(f*2)/SR)*.2
    return pan(filt(a,'bandpass',[300,5200])*np.sin(np.pi*t/d)**.6+np.pad(filt(nz(.02),'highpass',2500)*.6,(0,len(t)-int(.02*SR))))
def steel_lock(d=.9):            # all parts snapping together
    t=t_(d);a=np.zeros(len(t))
    for r,g,dc in((1,1,9),(2.76,.6,14),(5.4,.35,20),(1.48,.5,11)):a+=np.sin(2*np.pi*185*r*t+r)*np.exp(-t*dc)*g
    c=filt(nz(d),'bandpass',[700,6000])*np.exp(-t*70)*1.4;x=np.tanh(1.6*(a*.6+c));y=np.roll(c,int(.045*SR))*.6;return pan(x+y)
def ratchet(d=.42):              # quickening clicks into the lock
    a=np.zeros(int(d*SR));p=0.;g=.062
    while p<d-.02:
        i=int(p*SR);n=int(.016*SR);k=rng.normal(size=n)*np.exp(-np.arange(n)/n*7);a[i:i+n]+=k[:len(a)-i]*(.4+.6*p/d);p+=g;g=max(.014,g*.86)
    return pan(filt(a,'bandpass',[1200,8000]),0)*1.1
def rocket_launch(d=4.2):        # ignition crack, roar that climbs away
    t=t_(d);cr=np.tanh(filt(nz(d),'bandpass',[120,9000])*np.exp(-t*26)*5);br=np.cumsum(nz(d));br=filt(br,'highpass',28);br/=np.abs(br).max()
    env=np.clip(t/.03,0,1)*(np.exp(-t*1.05)*.9+.25*np.exp(-t*.5));crk=1+.55*np.sign(filt(nz(d),'lowpass',38))*np.exp(-t*.8)
    hi=filt(nz(d),'bandpass',[500,5200])*np.exp(-t*2.1)*.75;roar=np.tanh((filt(br,'lowpass',420)*7+filt(nz(d),'bandpass',[90,900])*.9+hi)*env*crk*1.3)
    dop=np.interp(np.minimum(t*(1+.0*t)+0,d),t,roar);p=np.clip(-.35+t*.55,-1,.6);an=(p+1)*np.pi/4;m=dop+cr*.9
    return np.stack([m*np.cos(an),m*np.sin(an)],-1)
def dust_wind(d=6.):             # desert wind bed
    t=t_(d);a=filt(nz(d),'bandpass',[180,900]);b=filt(nz(d),'bandpass',[900,3200])*.25;e=.55+.45*np.sin(2*np.pi*t/d*2-1.2)*np.sin(2*np.pi*t/d*3.3);w=np.stack([a*e+b*e**2,np.roll(a,2100)*e+np.roll(b,900)*e**2],-1);return w*np.sin(np.pi*t/d)[:,None]**.5
def war_horn(f=73.4,d=2.6):      # low brass-like swell
    t=t_(d);e=np.clip(t/.35,0,1)**1.4*np.clip((d-t)/.9,0,1);o=np.zeros((len(t),2))
    for k,dt in enumerate((-.35,0,.4)):
        ph=2*np.pi*(f*(1+dt*.01))*t+.012*np.sin(2*np.pi*4.6*t)*8*np.clip(t-.6,0,1)
        h=sum(np.sin(ph*n)/n**(1.55-.75*0.6)*np.clip(e*1.35-(n*.055),0,1) for n in range(1,15));o[:,0]+=h*(1-.3*k/2);o[:,1]+=h*(.7+.3*k/2)
    return np.tanh(o*.42)*e[:,None]
def debris(d=1.6):               # small metal clinks scattered
    o=np.zeros((int(d*SR),2))
    for _ in range(18):
        i=int(rng.power(.7)*(d-.35)*SR);n=int(.3*SR);t=np.arange(n)/SR;f=rng.uniform(1400,5200);c=(np.sin(2*np.pi*f*t)+.5*np.sin(2*np.pi*f*2.76*t))*np.exp(-t*rng.uniform(18,40))*rng.uniform(.15,.7);p=rng.uniform(0,np.pi/2);o[i:i+n]+=np.stack([c*np.cos(p),c*np.sin(p)],-1)
    return o
def desert_war_bed():
    """بستر ۱۴٫۷ ثانیه‌ای: درون ر مینور، ضرب دهل ۱۲۰ و شیپور بم؛ زمان‌بندی کات‌های «سامانه مجید» نسخهٔ ۳."""
    FPS, L = 24, int(353 / 24 * SR)
    t=np.arange(L)/SR;o=np.zeros((L,2))
    def f2t(f):return f/FPS
    for k,(f,g) in enumerate(((36.7,1.),(55.,.55),(73.4,.5),(110.,.18))):
        a=np.sin(2*np.pi*f*t+k)+.35*np.sin(2*np.pi*f*1.004*t);o+=np.stack([a,np.roll(a,400)],-1)*g*.16
    o*=np.interp(t,[0,.8,2.9,3.0,5.0,5.2,7.6,8.2,10.8,10.92,11.4,14.0,14.7],[0,.8,1.1,.7,.9,1.1,1.2,.8,1.25,.25,.9,.8,.0])[:,None]
    def put(a,s,g):
        i=int(s*SR);
        if i<0:a=a[-i:];i=0
        n=min(len(a),L-i)
        if n>0:o[i:i+n]+=a[:n]*g
    # pulse: eighths at 120 bpm (6 frames) in the build parts
    for f in list(range(24,72,6))+list(range(130,186,6))+list(range(200,234,6)):
        put(dohol(70 if f%12 else 52,.42,.7),f2t(f),.20 if f%12 else .32)
    n=236;g=8.
    while n<260:put(dohol(60,.35,.9),f2t(n),.24+.012*(n-236));n+=g;g=max(2.2,g*.78)
    for s,f,d,gn in((.55,73.4,2.5,.50),(5.17,73.4,2.6,.62),(5.17,110.,2.4,.30),(8.25,87.3,1.6,.42),(9.75,98.,1.25,.45),(11.0,73.4,3.4,.55),(11.0,146.8,3.0,.22),(11.0,110.,3.1,.28)):put(war_horn(f,d),s,gn)
    return o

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
    'servo-head-turn': lens_servo,
    'steel-parts-lock': steel_lock,
    'ratchet-quickening': ratchet,
    'rocket-launch-roar': rocket_launch,
    'desert-wind-bed': dust_wind,
    'war-horn-low': war_horn,
    'metal-debris-clinks': debris,
    'desert-war-bed': desert_war_bed,  # موسیقی؛ جایش sounds/music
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
