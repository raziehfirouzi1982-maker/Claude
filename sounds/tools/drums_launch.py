#!/usr/bin/env python3
"""طبل، خودرو و شلیک: صداهای کدی با ریشه در موشن «سامانه مجید» نسخهٔ ۴، دسامبر ۲۰۲۶.

استفاده:  python3 sounds/tools/drums_launch.py <پوشهٔ خروجی>
نیاز:     numpy، scipy، ffmpeg و synth.py کنار همین فایل
برای نسخهٔ تازه، پارامترهای جدول SOUNDS را عوض کن.
"""
import subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve, sosfilt, butter
from synth import *
rng=np.random.default_rng(21)
def nz(d):return rng.normal(size=int(d*SR))
def norm(a,p=1.):return a*(p/(np.abs(a).max()+1e-9))
def st(m,p=0.):return pan(m,p)
def wide(m,ms=9):
    k=int(ms*SR/1000);return np.stack([m,np.roll(m,k)],-1)
_IR={}
def verb(a,sec=2.2,dark=5200,wet=.3,pre=.02):
    k=(sec,dark)
    if k not in _IR:
        n=int(sec*SR);t=np.arange(n)/SR;q=np.stack([rng.normal(size=n) for _ in(0,1)],-1)*np.exp(-t*6.0/sec)[:,None];q=filt(q,'lowpass',dark);q=filt(q,'highpass',140);_IR[k]=q/np.sqrt((q**2).sum(0))
    w=np.stack([fftconvolve(a[:,c],_IR[k][:,c]) for c in(0,1)],-1);o=np.zeros((len(w)+int(pre*SR),2));o[int(pre*SR):]=w*wet;o[:len(a)]+=a;return o
# ---------------- drums
def kick(d=.42,f=48,cl=1.):
    t=t_(d);ph=2*np.pi*np.cumsum(f*(1+4.6*np.exp(-t*55)+.6*np.exp(-t*12)))/SR;a=np.sin(ph)*np.exp(-t*8.5);c=filt(nz(d),'bandpass',[1800,7500])*np.exp(-t*190)*.55*cl;return st(np.tanh(2.3*a+c))
def taiko(f=58,d=1.5,hard=1.):
    t=t_(d);ph=2*np.pi*np.cumsum(f*(1+.55*np.exp(-t*26)))/SR
    a=sum(np.sin(ph*r+r)*np.exp(-t*k)*g for r,k,g in((1,3.2,1.),(1.59,6.5,.55),(2.14,9.,.38),(2.30,11,.25),(2.92,15,.2)))
    s=filt(nz(d),'bandpass',[250,2600])*np.exp(-t*42)*1.5*hard+filt(nz(d),'highpass',3800)*np.exp(-t*160)*.6*hard;m=np.tanh(1.8*a+s);return np.stack([m,np.roll(m,55)*.96],-1)
def daf(kind='dum',v=1.):
    """frame drum with ring jingles"""
    d={'dum':.42,'tak':.20,'ghost':.12}[kind];t=t_(d);jr=filt(nz(d),'bandpass',[5200,14000])*(np.exp(-t*(17 if kind=='dum' else 26))*.30+np.exp(-((t-.028)/.018)**2)*.22)
    for f in(6100,7350,8900,10400):jr+=np.sin(2*np.pi*f*t+f)*np.exp(-t*30)*.03
    if kind=='dum':a=np.sin(2*np.pi*np.cumsum(96*(1+.5*np.exp(-t*40)))/SR)*np.exp(-t*12)+.35*np.sin(2*np.pi*203*t)*np.exp(-t*22);a+=filt(nz(d),'bandpass',[300,1800])*np.exp(-t*70)*.8
    else:a=(np.sin(2*np.pi*340*t)*.5+np.sin(2*np.pi*560*t)*.35)*np.exp(-t*60)+filt(nz(d),'bandpass',[1500,6500])*np.exp(-t*95)*1.3
    return st(np.tanh(1.5*(a*(1 if kind!='ghost' else .5)+jr*1.1))*v,rng.uniform(-.25,.25))
def tombak(kind='tom',v=1.):
    d=.34 if kind=='tom' else .14;t=t_(d)
    a=np.sin(2*np.pi*np.cumsum(118*(1+.8*np.exp(-t*50)))/SR)*np.exp(-t*13)+filt(nz(d),'lowpass',900)*np.exp(-t*60)*.6 if kind=='tom' else np.sin(2*np.pi*780*t)*np.exp(-t*85)*.7+np.sin(2*np.pi*1240*t)*np.exp(-t*110)*.4+filt(nz(d),'bandpass',[2200,8000])*np.exp(-t*150)*1.1
    return st(np.tanh(1.7*a)*v,rng.uniform(.1,.45))
def clap(d=.5):
    t=t_(d);e=sum(np.exp(-np.maximum(t-o,0)*210)*(t>=o) for o in(0,.011,.021))+np.exp(-np.maximum(t-.03,0)*17)*(t>=.03)*.55;sn=np.sin(2*np.pi*185*t)*np.exp(-t*24)*.8+np.sin(2*np.pi*330*t)*np.exp(-t*30)*.35;return wide(np.tanh(1.5*(filt(nz(d),'bandpass',[900,8500])*e*.9+sn)),7)
def hat(d=.06,o=False):
    d=.22 if o else d;t=t_(d);return st(filt(nz(d),'highpass',7600)*np.exp(-t*(16 if o else 75))*.7,.2)
def cymbal(d=3.2,rev=False):
    t=t_(d);a=filt(nz(d),'highpass',2600)*.7
    for f in(2870,3410,4230,5110,6370,7710):a+=np.sin(2*np.pi*f*t+f*.1+2*np.sin(2*np.pi*f*.37*t))*.16
    e=np.exp(-t*2.0)+.5*np.exp(-t*14)
    m=a*e;m=m[::-1] if rev else m;return np.stack([m,np.roll(m,430)],-1)*.55
# ---------------- tonal
def bass(f,d,cut=700,dr=2.2):
    t=t_(d);ph=2*np.pi*f*t;s=sum(np.sin(ph*n+.2*n)/n for n in range(1,16));sq=np.sin(ph*.5);m=np.tanh(dr*(filt(s,'lowpass',cut)+.8*np.sin(ph)+.4*sq));e=np.clip(t/.004,0,1)*np.exp(-t*2.6/d)*np.clip((d-t)/.02,0,1);return st(m*e)
def stab(fs,d=.16,b=3400):   # short bowed-string style stab
    t=t_(d);o=np.zeros((len(t),2))
    for f in fs:
        for k,dt in enumerate((-7,-3,2,6)):
            p=2*np.pi*f*2**(dt/1200)*t+k;s=sum(np.sin(p*n)/n for n in range(1,int(min(26,9000/f))));o[:,k%2]+=s
    e=np.clip(t/.008,0,1)*np.exp(-t*4.4/d);o=filt(o,'lowpass',b);o+=np.stack([filt(nz(d),'bandpass',[2000,7000])]*2,-1)*np.exp(-t*60)[:,None]*.4;return np.tanh(o*.5)*e[:,None]
def braam(f=36.7,d=2.6,up=0.):
    t=t_(d);g=f*(1+up*np.clip(t/d,0,1));o=np.zeros((len(t),2));e=np.clip(t/.018,0,1)*(np.exp(-t*1.25)*.8+.35*np.exp(-t*.5))*np.clip((d-t)/.4,0,1)
    for k,(r,dt) in enumerate(((1,-9),(1,8),(2,-5),(2,6),(3,3),(4,-4),(1.5,5))):
        ph=2*np.pi*np.cumsum(g*r*2**(dt/1200))/SR+k;s=sum(np.sin(ph*n)/n**.9 for n in range(1,18));o[:,k%2]+=s*(.9 if r<3 else .4)
    lo=filt(o,'lowpass',420);hi=filt(o,'bandpass',[420,3600])*np.exp(-t*2.8)[:,None]*1.25;gr=1+.18*np.sin(2*np.pi*27*t)[:,None];return np.tanh((lo+hi)*.62*gr)*e[:,None]
def pluck(f,d=1.1,br=.55):   # plucked wire strings (tar / santur colour)
    o=np.zeros((int(d*SR),2))
    for k,dt in enumerate((-4,5)):
        n=int(SR/(f*2**(dt/1200)));b=rng.uniform(-1,1,n);b=filt(b,'lowpass',2500+6500*br);y=np.zeros(int(d*SR)+n);y[:n]=b
        # block Karplus-Strong
        prev=b
        for i in range(n,len(y),n):
            cur=.5*(prev+np.roll(prev,1))*.9965;m=min(n,len(y)-i);y[i:i+m]=cur[:m];prev=cur
        o[:,k]=y[:len(o)]
    t=t_(d);o+=np.stack([filt(nz(d),'bandpass',[2500,9000])*np.exp(-t*230)*.5]*2,-1);return o*np.clip((d-t)/.05,0,1)[:,None]*.8
def riser(d=1.,f0=110,f1=880):
    t=t_(d)/d;T=t_(d);n=nz(d);a=filt(n,'bandpass',[400,2500])*(1-t)+filt(n,'highpass',3500)*t;f=f0*(f1/f0)**(t**1.3);ph=2*np.pi*np.cumsum(f)/SR;s=sum(np.sin(ph*k*(1+.002*j))/k for k in range(1,7) for j in(0,1));tr=.65+.35*np.sin(2*np.pi*np.cumsum(8+22*t)/SR);m=(a*.55+filt(s,'highpass',200)*.22)*t**2.1*tr;return wide(m,11)
# ---------------- machines
def diesel(rpm,load,d):
    """rpm, load: arrays over d seconds (any length)"""
    n=int(d*SR);u=np.linspace(0,1,n);r=np.interp(u,np.linspace(0,1,len(rpm)),rpm);L=np.interp(u,np.linspace(0,1,len(load)),load);ph=np.cumsum(r/60*2)/SR   # 4 cyl: 2 firings / rev
    fr=ph%1;cy_=np.floor(ph).astype(int)%4;amp=np.array([1,.82,.93,.76])[cy_];pul=np.exp(-fr*9)*amp;pul=pul-filt(pul,'lowpass',18)
    body=filt(pul,'bandpass',[45,420])*2.2+filt(pul*rng.normal(size=n),'bandpass',[500,3200])*.9*(.4+.6*L);tur=np.sin(2*np.pi*np.cumsum(r*1.9+900)/SR)*.035*L;kn=filt(np.where(fr<.02,1.,0)*rng.normal(size=n),'bandpass',[1500,5500])*1.1
    return np.tanh((body+kn*.7+tur)*(.55+.9*L)*1.6)
def rolling(sp,skid,d):
    n=int(d*SR);u=np.linspace(0,1,n);s=np.interp(u,np.linspace(0,1,len(sp)),sp);k=np.interp(u,np.linspace(0,1,len(skid)),skid);imp=(rng.random(n)<(.0008+.006*s+.012*k))*rng.normal(size=n)*3
    a=filt(imp,'bandpass',[700,6500])*1.5*(s+k)+filt(nz(d)[:n],'bandpass',[180,1500])*(.35*s+1.0*k)+filt(nz(d)[:n],'bandpass',[1500,7000])*.35*k;return np.tanh(a)
def hydraulic(d=.5,f0=210,f1=330):
    t=t_(d);u=t/d;f=np.interp(u,[0,.2,.8,1],[f0*.6,f0,f1,f1*.7]);ph=2*np.pi*np.cumsum(f)/SR;a=(np.sin(ph)+.5*np.sin(ph*2.01)+.35*np.sin(ph*7)*.5)*.4+filt(nz(d),'bandpass',[1100,5200])*.18;return st(a*np.sin(np.pi*u)**.45)
def slew(d=1.,f0=60,f1=190):
    t=t_(d);u=t/d;v=np.sin(np.pi*np.clip(u*1.05,0,1))**1.2;f=f0+(f1-f0)*v;ph=2*np.pi*np.cumsum(f)/SR;a=(np.sign(np.sin(ph))*.22+np.sin(ph*2)*.3+np.sin(ph*11.02)*.10)+filt(nz(d),'bandpass',[900,4200])*.14*v;tk=filt((np.diff(np.floor(np.cumsum(f)/SR*.5),prepend=0)>0)*8.,'bandpass',[900,5000])*1.4;return st(filt(a*(.3+.7*v),'lowpass',4200)+tk*v*.6)
def clunk(f=150,d=.7,br=1.):
    t=t_(d);a=sum(np.sin(2*np.pi*f*r*t+r*3)*np.exp(-t*k)*g for r,k,g in((1,13,1.),(1.83,17,.7),(2.71,20,.5),(4.13,26,.35),(5.9,34,.25),(8.2,45,.15)));lo=np.sin(2*np.pi*np.cumsum(62*(1+1.5*np.exp(-t*40)))/SR)*np.exp(-t*11)*1.2;c=filt(nz(d),'bandpass',[900,7500])*np.exp(-t*95)*1.5*br;c2=np.roll(c,int(.038*SR))*.45;return st(np.tanh(1.5*(a*.6+lo+c+c2)))
def squeak(d=.42,f=620):         # spring and rubber creak
    t=t_(d);u=t/d;fr=f*(1+.35*np.sin(np.pi*u)+.05*np.sin(2*np.pi*31*t));a=np.sin(2*np.pi*np.cumsum(fr)/SR+1.6*np.sin(2*np.pi*np.cumsum(fr*.5)/SR));g=(np.sin(2*np.pi*np.cumsum(34+30*u)/SR)>-.2);return st(filt(a*g*np.sin(np.pi*u)**.8,'bandpass',[400,4200])*.6,-.2)
def airhiss(d=.7):t=t_(d);return st(filt(nz(d),'highpass',2300)*np.clip(t/.01,0,1)*np.exp(-t*6.5)*.8+filt(nz(d),'bandpass',[500,1500])*np.exp(-t*30)*.5,.25)
def relay(d=.09):t=t_(d);return st(filt(nz(d),'bandpass',[1900,9000])*(np.exp(-t*330)+.6*np.exp(-np.maximum(t-.021,0)*420)*(t>.021))*1.5+np.sin(2*np.pi*240*t)*np.exp(-t*70)*.4)
def launch(d=3.6,big=1.,p0=-.5,p1=.7,seed=3):
    """ignition crack, pressure thump, tearing roar that flies away, slap echoes"""
    r=np.random.default_rng(seed);t=t_(d);N=len(t);n=lambda:r.normal(size=N)
    ck=np.tanh(filt(n(),'bandpass',[200,12000])*np.exp(-t*55)*7)*1.1+np.tanh(filt(n(),'bandpass',[80,1200])*np.exp(-t*17)*6)*.9
    th=np.sin(2*np.pi*np.cumsum(34*(1+2.6*np.exp(-t*17)))/SR)*np.exp(-t*3.4)*1.5*big
    # shock crackle: skewed pressure waves
    c=np.zeros(N);dens=(r.random(N)<np.interp(t,[0,.05,.5,d],[.004,.011,.006,.001]));idx=np.where(dens)[0]
    for i in idx:
        m=int(r.integers(30,190));w=np.linspace(1,-.55,m)*r.uniform(.3,1)
        c[i:i+m]+=w[:max(0,min(m,N-i))]
    tear=filt(c,'bandpass',[110,8500])*np.interp(t,[0,.03,.35,1.2,d],[.2,1.2,1.,.38,.02])
    body=np.tanh((filt(n(),'bandpass',[45,380])*5.5+filt(n(),'bandpass',[380,2600])*1.7)*np.interp(t,[0,.02,.4,1.3,d],[0,1.2,.85,.28,.0]))
    air=filt(n(),'bandpass',[2600,11000])*np.interp(t,[0,.03,.22,.8,d],[0,.8,.45,.1,0])
    fly=np.interp(t,[0,.12,.55,1.6,d],[1,1.25,.95,.62,.45]);src=np.cumsum(fly)/fly.max()*1.;m=tear*1.15+body*.85+air*.6;m=np.interp(np.clip(src,0,N-1),np.arange(N),m)
    p=(np.clip(np.interp(t,[0,.1,.6],[p0,p0*.6,p1]),-1,1)+1)*np.pi/4;o=np.stack([m*np.cos(p),m*np.sin(p)],-1)*1.25+np.stack([ck+th,np.roll(ck,40)+th],-1)
    e=filt(o,'lowpass',2300)
    for dl,g in((.31,.24),(.52,.17),(.83,.11)):k=int(dl*SR);o[k:]+=e[:-k,::-1]*g
    return np.tanh(o*1.05)
def implode(d=.7):      # parts rushing home
    t=t_(d)/d;a=filt(nz(d),'bandpass',[250,1800])*t**2.4+filt(nz(d),'bandpass',[1800,9000])*t**5;return wide(a*1.2,13)
def boom(d=2.8):
    t=t_(d);s=np.sin(2*np.pi*np.cumsum(29*(1+3.4*np.exp(-t*15)))/SR)*np.exp(-t*1.9);n=np.tanh(filt(nz(d),'lowpass',600)*np.exp(-t*7)*4);c=filt(nz(d),'bandpass',[900,9000])*np.exp(-t*38)*1.6;return wide(np.tanh(1.7*s+n*.7+c),5)
def pebbles(d=1.6,n=90):  # thrown stones raining back
    o=np.zeros((int(d*SR),2))
    for _ in range(n):
        i=int(rng.beta(1.6,3.2)*(d-.06)*SR);m=int(rng.uniform(.008,.035)*SR);w=rng.normal(size=m)*np.exp(-np.arange(m)/m*6)*rng.uniform(.15,1.);p=rng.uniform(0,np.pi/2);o[i:i+m]+=np.stack([w*np.cos(p),w*np.sin(p)],-1)
    return filt(o,'bandpass',[600,7500])*1.3

def drive_in(d=2.):
    """نزدیک شدن خودرو با موتور دیزل، ترمز و ایست"""
    x=np.linspace(0,1,300);nr=np.interp(x,[0,.6,1],[.35,.9,1.])
    en=diesel(np.interp(x,[0,.17,.27,.62,.75,1],[2350,2900,3050,2300,1350,760]),np.interp(x,[0,.29,.7,.77,1],[1,1,.12,.5,.12]),d)
    k=lambda v:np.interp(np.linspace(0,1,int(d*SR)),x,v)
    rl=rolling(np.interp(x,[0,.3,.75,1],[1,.95,0,0]),np.interp(x,[0,.26,.31,.69,.77,1],[0,0,1,.9,0,0]),d)
    return st(en*k(nr),-.15)*.95+wide(rl*k(nr),6)*.85
SOUNDS = {
    'kick-deep': kick,
    'taiko-hit-hall': lambda: verb(taiko(56,1.6),2.4,wet=.45),
    'daf-dum': lambda: daf('dum'),
    'daf-tak': lambda: daf('tak'),
    'tombak-tom': lambda: tombak('tom'),
    'clap-wide': clap,
    'cymbal-crash': cymbal,
    'cymbal-reverse-to-cut': lambda: cymbal(1.5,True),
    'braam-low-d': lambda: braam(36.7,2.6),
    'string-stab-short': lambda: verb(stab([146.8,220.,293.7],.34,3800),1.6,wet=.35),
    'tar-pluck-d': lambda: verb(pluck(146.8,1.4),2.0,wet=.35),
    'riser-tone-1s': lambda: riser(1.,110,900),
    'truck-drive-in-brake': drive_in,
    'jack-hydraulic-down': lambda: hydraulic(.6,260,420),
    'turret-slew': lambda: slew(1.,55,190),
    'steel-clunk-heavy': lambda: clunk(110,.9),
    'spring-squeak': lambda: squeak(.45,560),
    'air-brake-hiss': airhiss,
    'relay-click': relay,
    'missile-launch-flyaway': launch,
    'missile-launch-flyaway-b': lambda: launch(3.8,1.15,-.75,.6,7),
    'parts-rush-in': implode,
    'boom-sub-crack': boom,
    'pebbles-raining': pebbles,
}

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    out = Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
    for name, make in SOUNDS.items():
        a = make(); a = a if a.ndim == 2 else np.stack([a, a], -1); n = min(len(a) // 4, int(.03 * SR))
        if 'to-cut' not in name and 'rush-in' not in name and 'riser' not in name: a[-n:] *= np.linspace(1, 0, n)[:, None]
        a = a / np.abs(a).max() * 10 ** (-(5.5 if 'launch' in name else 3.2 if name in ('boom-sub-crack', 'clap-wide', 'cymbal-crash', 'steel-clunk-heavy', 'daf-dum', 'daf-tak') else 1.8) / 20)  # MP3 اوج را کمی بالا می‌برد
        with tempfile.NamedTemporaryFile(suffix='.wav') as w:
            wavfile.write(w.name, SR, (a * 32767).astype(np.int16))
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-c:a', 'libmp3lame', '-b:a', '160k', str(out / f'{name}.mp3')], check=True)
        print(name, round(len(a) / SR, 1))
