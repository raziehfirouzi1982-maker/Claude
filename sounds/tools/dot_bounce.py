#!/usr/bin/env python3
"""افکت‌های «نقطهٔ جهنده»: ماریمبا، تیغهٔ کات، کلید کیبورد، بوق پایان رندر، پیکسل، سروو؛ همه ساخته‌شده با کد.

استفاده:  python3 sounds/tools/dot_bounce.py <پوشهٔ خروجی>
نیاز:     numpy، scipy، ffmpeg (سازهای پایه از reels_bounce.py)
ایده: هر فرود نقطه یک نت ماریمبا از آکورد زیرش است: mar(نت)، بعد rev.
ریشه: ویدیوی معرفی برای پیج شخصی، ۲۴ دسامبر ۲۰۲۶.
"""
import math, subprocess, sys
from pathlib import Path
import numpy as np, scipy.signal as ss
out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
exec((Path(__file__).parent / 'reels_bounce.py').read_text(encoding='utf8').split('# ---------- arrangement')[0])
rng = np.random.default_rng(21)
fade = lambda x, a=.002, b=.02: x * np.minimum(1, np.arange(x.shape[-1]) / (a * SR)) * np.minimum(1, (x.shape[-1] - 1 - np.arange(x.shape[-1])) / (b * SR))
nz = lambda d, c=1: rng.normal(size=(c, int(d * SR))) if c > 1 else rng.normal(size=int(d * SR))
# ---------------- new instruments
def mar(m, d=.55, hard=.5):       # marimba / wood: the voice of the dot
    t = L(d); f = hz(m); y = np.sin(2*np.pi*f*t)*np.exp(-t/.16) + .32*np.sin(2*np.pi*f*3.93*t)*np.exp(-t/.045) + .12*np.sin(2*np.pi*f*9.2*t)*np.exp(-t/.018); y += hard*flt(nz(d), 'bandpass', [1400, 5200])*np.exp(-t/.005); return fade(y, .0008, .05)
def pad(ns, d, cut=1200, at=.5, rl=.8):
    t = L(d); o = []
    for ch in (-1, 1): o.append(sum(ss.sawtooth(2*np.pi*hz(n + de + ch*.05)*t + n*1.7 + k) for n in ns for k, de in enumerate((-.08, 0, .09))) / (3*len(ns)))
    return flt(np.array(o), 'lowpass', cut, 2) * np.minimum(1, t/at) * np.minimum(1, (d - t)/rl)
def pluck(m, d=.32, cut=2600): t = L(d); f = hz(m); y = ss.sawtooth(2*np.pi*f*t) + ss.square(2*np.pi*f*1.003*t)*.5; a = flt(y, 'lowpass', cut)*np.exp(-t/.05) + flt(y, 'lowpass', 700)*np.exp(-t/.13); return fade(a, .001, .03)*.5
def subhit(f0=40, d=1.6, k=2.2): t = L(d); return fade(np.tanh(2.4*np.sin(2*np.pi*np.cumsum(f0*(1 + 2.6*np.exp(-t/.035)))/SR))*np.exp(-t*k), .001, .05)
def slam(): d = 1.1; t = L(d); return np.tanh(1.5*(subhit(44, d, 3.) + .6*flt(nz(d), 'lowpass', 1600)*np.exp(-t/.05) + .35*flt(nz(d), 'highpass', 3000)*np.exp(-t/.02)))
def shing(d=.9): 
    t = L(d); y = sum(np.sin(2*np.pi*f*(1 + .012*np.exp(-t/.05))*t + i)*np.exp(-t/(.30 - .03*i)) for i, f in enumerate((2310, 3470, 4890, 6120, 7930))); return fade(.22*y + .5*flt(nz(d), 'highpass', 5200)*np.exp(-t/.05), .001, .08)
def whoosh(d=.5, pk=.6, lo=300, hi=5200):
    t = L(d); u = t/d; e = np.where(u < pk, (u/pk)**2.4, ((1 - u)/(1 - pk))**1.6); n = nz(d, 2); a = flt(n, 'bandpass', [lo, lo*4]); b = flt(n, 'bandpass', [hi*.35, hi]); y = a*(1 - e) + b*e; pn = np.linspace(-.7, .7, len(t)); return y*e*np.vstack([np.sqrt((1 - pn)/2), np.sqrt((1 + pn)/2)])*1.3
def tickk(f=2600, d=.03): t = L(d); return fade(np.sin(2*np.pi*f*t)*np.exp(-t/.005) + .5*nz(d)*np.exp(-t/.0015), .0003, .004)
def keyclack(low=1.):
    d = .22; t = L(d); a = flt(nz(d), 'bandpass', [1800, 6500])*np.exp(-t/.006) + .9*np.sin(2*np.pi*190*low*t)*np.exp(-t/.028); r = np.zeros(len(t)); k = int(.085*SR); r[k:] = (flt(nz(d), 'bandpass', [2600, 8000])*np.exp(-t/.004))[:-k]*.45; return fade(np.tanh(1.6*(a + r)), .0005, .03)
def afbeep(): 
    o = np.zeros(int(.42*SR))
    for i, a in enumerate((0, .13, .26)): x = fade(np.sin(2*np.pi*(2350 if i < 2 else 3130)*L(.07)), .002, .01)*.4; o[int(a*SR):int(a*SR) + len(x)] += x
    return o
def thud(): d = .5; t = L(d); return fade(np.tanh(1.8*np.sin(2*np.pi*np.cumsum(70 + 130*np.exp(-t/.02))/SR))*np.exp(-t/.09) + .4*flt(nz(d), 'bandpass', [600, 3000])*np.exp(-t/.012), .0005, .05)
def crush(d=.45):               # pixel noise resolving
    t = L(d); r = 24; n = np.repeat(rng.normal(size=len(t)//r + 1), r)[:len(t)]; e = np.exp(-t/(d*.35)); f = np.sign(np.sin(2*np.pi*np.cumsum(500 + 2600*(t/d)**2)/SR)); return fade(.5*flt(n, 'highpass', 900)*e + .12*f*e, .002, .03)
def servo(d=.3): t = L(d); return fade(.4*np.sin(2*np.pi*np.cumsum(420 + 500*np.sin(np.pi*t/d))/SR) + .3*flt(nz(d), 'bandpass', [2500, 6000]), .01, .04)*.6
def hum(d): t = L(d); return pad([38, 45], d, 500, .3, .3)
def rwd(d=.7): t = L(d); u = t/d; f = 900 + 2200*np.sin(np.pi*u); return fade(sum(np.where((t*r) % 1 < .5, 1, -1)*.0 for r in (1,)) + .25*np.sin(2*np.pi*np.cumsum(f)/SR)*(.6 + .4*np.sign(np.sin(2*np.pi*24*t))), .02, .05)
def roll(d):                    # accelerating ticks: the wall of works rushing away
    o = np.zeros(int((d + .1)*SR)); p = 0.; i = 0
    while p < d:
        x = tickk(1500 + 2600*(p/d), .03)*(.25 + .75*p/d); a = int(p*SR); o[a:a + len(x)] += x; p += lerp_(.13, .011, (p/d)**.7); i += 1
    return o
lerp_ = lambda a, b, k: a + (b - a)*k
# ---------------- one-shots
def rv(x,d,wet):
    x=np.atleast_2d(x); x=np.vstack([x,x]) if x.shape[0]==1 else x; x=np.pad(x,((0,0),(0,int(d*48000)))); return rev(x,d,wet)
notes=np.zeros(int(2.6*48000))
for i,m in enumerate((74,77,81,84,81,77,74)):
    y=mar(m); a=int(i*.25*48000); notes[a:a+len(y)]+=y
L=dict([('marimba-dot-note',rv(mar(74),.9,.16)),('marimba-dot-run-dminor',rv(notes,.9,.16)),('blade-cut-shing',rv(shing(),.8,.12)),('impact-slam-tight',rv(slam(),.5,.08)),('keyboard-key-clack',keyclack(1.)),('keyboard-enter-heavy',rv(keyclack(.55),.4,.06)),('clip-drop-thud',thud()),('render-done-beep-triple',rv(afbeep(),.5,.08)),('pixel-crush-resolve',crush()),('focus-servo-short',servo()),('tick-roll-accelerating',rv(roll(2.6),.5,.08))])
for n,x in L.items():
    x=np.atleast_2d(x); x=np.vstack([x,x]) if x.shape[0]==1 else x; x=x/np.abs(x).max()*.8; k=np.where(np.abs(x).max(0)>.0006)[0][-1]+1; x=x[:,:k]; f=min(480,k); x[:,-f:]*=np.linspace(1,0,f)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', '48000', '-ac', '2', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '160k', str(out / (n + '.mp3'))], input=x.T.astype('f4').tobytes(), check=True)
