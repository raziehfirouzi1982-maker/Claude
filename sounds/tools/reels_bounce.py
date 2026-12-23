#!/usr/bin/env python3
"""موسیقی ضربدار به سبک ریلز و سه افکت رابط کاربری، همه ساخته‌شده با کد (اصیل، بدون نمونه از آهنگ دیگر).

استفاده:  python3 sounds/tools/reels_bounce.py <پوشهٔ خروجی>
نیاز:     numpy، scipy، ffmpeg
۱۲۰ ضرب در دقیقه، فا مینور. چیدمان با کلیک‌های ویدیوی مقایسه جفت است: شروع 0، ضرب اصلی 3.0،
گذارها 7، 11، 20، 23، 26، 29.5، 33، اوج 36.0 و پایان 41.0 ثانیه. برای پروژهٔ تازه، زمان‌های بخش arrangement را عوض کن.
ریشه: «مقایسهٔ دو نسخهٔ ماستیک گرم» برای پیج، ۲۳ دسامبر ۲۰۲۶.
"""
import sys, subprocess, tempfile, wave
from pathlib import Path
import numpy as np, scipy.signal as ss, scipy.ndimage as nd
SR=48000; DUR=43.0; N=int(SR*DUR); B=.5; S16=B/4; rng=np.random.default_rng(11)
L=lambda d:np.arange(int(d*SR))/SR
def flt(x,k,f,o=2): return ss.sosfilt(ss.butter(o,f,k,fs=SR,output='sos'),x)
class Bus:
    def __init__(s): s.b=np.zeros((2,N+SR*4))
    def add(s,x,t,g=1.,p=0.):
        i=int(round(t*SR)); 
        if i<0: x=x[...,-i:]; i=0
        x=np.atleast_2d(x); x=np.vstack([x*np.cos((p+1)*np.pi/4),x*np.sin((p+1)*np.pi/4)])*1.414 if x.shape[0]==1 else x
        s.b[:,i:i+x.shape[1]]+=x[:,:s.b.shape[1]-i]*g
hz=lambda m:440*2**((m-69)/12)
# ---------- instruments
def kick():
    t=L(.42); f=46+150*np.exp(-t/.022)+50*np.exp(-t/.09); y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/.15); c=flt(rng.normal(size=len(t)),'highpass',2500)*np.exp(-t/.004)*.35
    return np.tanh(2.6*(y+c))*np.minimum(1,(.42-t)/.03)
def b808(m,d,glide=None,dr=3.2):
    t=L(d); f=hz(m)*np.ones(len(t)); 
    if glide is not None: f=hz(m)*(hz(glide)/hz(m))**np.clip((t-d*.55)/(d*.3),0,1)
    f=f*(1+.9*np.exp(-t/.02)); ph=2*np.pi*np.cumsum(f)/SR; y=np.tanh(dr*np.sin(ph)*(np.exp(-t/(d*1.1))))+.22*np.tanh(6*np.sin(ph*2))*np.exp(-t/.25)
    return flt(y,'lowpass',1500)*np.minimum(1,t/.004)*np.minimum(1,(d-t)/.035)
def clap():
    t=L(.34); e=sum(np.where(t>=a,np.exp(-(t-a)/.009),0) for a in(0,.011,.023))*.7+np.where(t>.03,np.exp(-(t-.03)/.075),0); n=rng.normal(size=(2,len(t)))
    return np.tanh(1.6*(flt(n,'bandpass',[950,7500])*e+.5*np.sin(2*np.pi*195*t)*np.exp(-t/.05)))
def hat(d=.05,o=False):
    d=.22 if o else d; t=L(d); m=sum(np.sign(np.sin(2*np.pi*f*t+i)) for i,f in enumerate((3170,4420,5230,6610,7890,9340)))/6
    return flt(m*.6+rng.normal(size=len(t))*.7,'highpass',7800)*np.exp(-t/(d*.33))
def bell(m,d=.34,br=1.):
    f=hz(m); t=L(d); y=ss.square(2*np.pi*f*t)*.6+ss.square(2*np.pi*f*1.504*t+.3)*.45; y=flt(y,'bandpass',[f*.9,min(9000,f*6)]); y=np.tanh(2.2*y*br)
    return y*(.35*np.exp(-t/.018)+.65*np.exp(-t/(d*.36)))*np.minimum(1,(d-t)/.02)
def chop(m,d=.2,v=0):
    t=L(d); f=hz(m)*(1+.03*np.exp(-t/.03)); s=ss.sawtooth(2*np.pi*np.cumsum(f)/SR)+.5*ss.sawtooth(2*np.pi*np.cumsum(f*1.006)/SR); F=((620,1180,2550),(420,1950,2600))[v]
    y=sum(flt(s,'bandpass',[c*.88,c*1.13])*g for c,g in zip(F,(1,.7,.35))); return y*np.minimum(1,t/.006)*np.minimum(1,(d-t)/.04)*2.2
def stab(ns,d=.3,cut=3800):
    t=L(d); o=[]
    for ch in(-1,1): o.append(sum(ss.sawtooth(2*np.pi*hz(n+ch*de)*t+n+k) for n in ns for k,de in enumerate((-.11,.0,.13)))/(3*len(ns)))
    e=np.exp(-t/(d*.45))*np.minimum(1,t/.003); return flt(np.array(o),'lowpass',cut)*e*np.minimum(1,(d-t)/.03)
def crash(d=2.2): t=L(d); return flt(rng.normal(size=(2,len(t))),'highpass',4200)*np.exp(-t/.55)*np.minimum(1,t/.002)
def riser(d):
    t=L(d); p=t/d; n=rng.normal(size=(2,len(t))); lo=flt(n,'bandpass',[500,1800]); hi=flt(n,'bandpass',[2500,11000]); y=lo*(1-p)+hi*p; tone=np.sin(2*np.pi*np.cumsum(220*2**(2.2*p**1.6))/SR)*.35; return (y+tone)*p**2.2
def rev(x,d,g):
    t=L(d); ir=rng.normal(size=(2,len(t)))*np.exp(-t/(d/5.5)); ir=flt(ir,'bandpass',[350,8000]); ir/=np.sqrt((ir**2).sum(1,keepdims=True)); return x+g*np.stack([ss.fftconvolve(x[i],ir[i])[:x.shape[1]] for i in(0,1)])
# ---------- arrangement
LOW,DRM,MEL,FX=Bus(),Bus(),Bus(),Bus(); KT=[]
def K(t,g=1.): DRM.add(kick(),t,.80*g); KT.append(t)
F0=29  # F1
ROOT=[0,0,-4,-2]; CH=[(53,56,60,63),(53,56,60,65),(49,53,56,60),(51,55,58,63)]
RA=[0,None,None,0,None,3,None,None,7,None,8,None,7,None,3,None]; RB=[0,None,None,0,None,3,None,10,None,8,None,7,None,None,5,3]
SW=(7.,11.,20.,23.,26.,29.5,33.)
def bar(t0,k,mode,hi=False,t1=1e9):
    r=ROOT[k%4]; ok=lambda x:x<t1-1e-6
    ks={'a':(0,6,10),'b':(0,3,8,11),'c':(0,3,6,8,11,14)}[mode]
    for s in ks:
        if ok(t0+s*S16): K(t0+s*S16,1. if s in(0,8) else .85)
    ds=list(ks)+[16]
    for a,b in zip(ds[:-1],ds[1:]):
        if ok(t0+a*S16): d=min((b-a)*S16*.97,.62,t1-t0-a*S16); LOW.add(b808(F0+r+(12 if (a==ds[-2] and mode!='a') else 0),d,F0+r+7 if a==ds[-2] and k%2 else None),t0+a*S16,.52)
    for s in(4,12):
        if ok(t0+s*S16): DRM.add(clap(),t0+s*S16,.40)
    for s in range(0,16,1 if mode=='c' else 2):
        if ok(t0+s*S16): DRM.add(hat(),t0+s*S16,(.20 if s%4==2 else .13)*(1 if s%2==0 else .6),.25)
    if mode!='a':
        for s in(2,10): 
            if ok(t0+s*S16): DRM.add(hat(o=True),t0+s*S16,.15,-.3)
    if k%2 and ok(t0+15*S16):
        for j in range(6): DRM.add(hat(.03),t0+(14+j/3)*S16,.08+.02*j,.5-.2*j)
    for s,n in enumerate(RB if k%2 else RA):
        if n is not None and ok(t0+s*S16): MEL.add(bell(65+n+(0 if r!=-4 else (1 if n in(7,) else 0)),br=1.),t0+s*S16,.30,.22*(-1)**s); 
        if hi and n is not None and ok(t0+s*S16): MEL.add(bell(77+n,.2),t0+s*S16,.09,-.5)
    if mode!='a':
        for s in(0,3,6,10): 
            if ok(t0+s*S16): MEL.add(stab(CH[k%4],.26),t0+s*S16,.34)
    if mode=='c':
        for s,n,v in((2,12,0),(5,15,1),(7,12,0),(13,10,1)):
            if ok(t0+s*S16): MEL.add(chop(53+n,.17,v),t0+s*S16,.26,.4*(-1)**s)
# hook: riff alone, filtered open, then silence on the click
for s in range(int(2.75/S16)):
    n=(RA+RB)[(s+10)%32]; t=s*S16
    if n is not None: x=bell(65+n); x=flt(x,'lowpass',700+2800*(t/2.75)**2); MEL.add(x,t,.50,.2*(-1)**s)
for t in(0,.5,1.,1.5,2.,2.25,2.5): K(t,.7)
for t in(.5,1.5): DRM.add(clap(),t,.30)
for j in range(8): DRM.add(clap(),2.25+j*S16/2,.05+.025*j)
LOW.add(b808(F0,1.9),0,.42); FX.add(riser(1.75),1.0,.20)
FX.add(crash(),0,.13)
# body: 2-second bars locked to 3.0; every card switch lands on a beat
bars=[(3+2*i) for i in range(16)]
for i,t0 in enumerate(bars):
    if t0==33: break
    m='a' if t0<7 else 'b' if t0<11 else 'c' if t0<19 else 'b'
    if t0>=21: m='c' if t0 in(21,25,29) else 'b'
    bar(t0,i,m,hi=11<=t0<19,t1=19.5 if t0==19 else 1e9)
for s in(0,3,8,11): 
    t=20+s*S16
    if t<21: K(t); LOW.add(b808(F0+ROOT[0],.45),t,.52)
DRM.add(clap(),20.5,.40)
# question section: half-time breath + riser into the page card
for t in(33.,34.,35.): K(t,.9); LOW.add(b808(F0-4 if t==34 else F0,.9),t,.44)
for t in(33.5,34.5): DRM.add(clap(),t,.32)
for s in range(24): DRM.add(hat(),33+s*S16,.09+.03*(s%4==2),.25)
for s,n in enumerate(RA+RB[:4]): 
    if n is not None: MEL.add(flt(bell(65+n),'lowpass',1700),33+s*S16,.26,.2*(-1)**s)
FX.add(riser(2.2),33.75,.26)
for j in range(16): DRM.add(clap(),35+j*S16/2 if j<8 else 35.5+(j-8)*S16/2,.05+.02*j)
# drop on the page card
for i,t0 in enumerate((36.,38.,40.)): bar(t0,i,'c',hi=True,t1=41.0)
for t in SW+(3.,36.): FX.add(crash(1.8),t,.12 if t not in(3.,20.,36.) else .22); 
sub=np.sin(2*np.pi*np.cumsum(38+55*np.exp(-L(1.6)/.12))/SR)*np.exp(-L(1.6)/.45)
for t in(3.,20.,36.): FX.add(sub,t,.42)
# button ending
K(41.); LOW.add(b808(F0,1.6),41.,.55); DRM.add(clap(),41.,.42); FX.add(crash(2.),41.,.2); MEL.add(stab((53,56,60,65,72),1.4,5200),41.,.6)
for i,n in enumerate((0,3,7,12)): MEL.add(bell(65+n,.7),41+i*S16,.26,.3*(-1)**i)
# pump
g=np.ones(N+SR*4); 
for t in KT:
    i=int(t*SR); r=L(.24); g[i:i+len(r)]=np.minimum(g[i:i+len(r)],.32+.68*(r/.24)**1.4)
low=LOW.b*(.5+.5*g); mel=rev(MEL.b,1.3,.22)*g; drm=rev(DRM.b,.6,.06); fx=rev(FX.b,1.8,.15)
tail=np.clip((42.7-np.arange(N+SR*4)/SR)/1.3,0,1)**1.4; low,mel,drm,fx=[x[:,:N]*tail[:N] for x in(low,mel,drm,fx)]
low=np.repeat(flt(low.mean(0),'highpass',30)[None],2,0)
mel*=2.35; drm*=.86; drm+=1.5*flt(drm,'highpass',3500); mel+=.8*flt(mel,'highpass',2200); music=low+mel+drm+fx
def click():
    t=L(.12); y=np.zeros(len(t))
    for a,f,gg in((0,2900,1.),(.052,2100,.6)): u=np.maximum(0,t-a); y+=(t>=a)*gg*(np.sin(2*np.pi*f*u)*np.exp(-u/.004)+.8*flt(rng.normal(size=len(t)),'bandpass',[1500,9000])*np.exp(-u/.0035)+.5*np.sin(2*np.pi*340*u)*np.exp(-u/.012))
    return y/np.abs(y).max()
def tick(): t=L(.07); return np.sin(2*np.pi*(1250+500*np.exp(-t/.01))*t)*np.exp(-t/.014)*np.minimum(1,t/.001)
def confetti():
    d=1.3; o=np.zeros((2,int(d*SR))); t=L(.16); p=np.tanh(3*(np.sin(2*np.pi*np.cumsum(90+420*np.exp(-t/.018))/SR)*np.exp(-t/.05)+flt(rng.normal(size=len(t)),'bandpass',[700,9000])*np.exp(-t/.022))); o[:,:len(p)]+=p*.8
    for _ in range(70):
        i=int((.05+rng.beta(1.3,3)*1.1)*SR); n=int(rng.uniform(.004,.016)*SR); q=flt(rng.normal(size=n*2),'highpass',rng.uniform(3000,7000))[:n]*np.exp(-np.arange(n)/n*4)*rng.uniform(.08,.3); a=rng.uniform(.1,.9); o[0,i:i+n]+=q*a; o[1,i:i+n]+=q*(1-a)
    return o/np.abs(o).max()
def lim(x,c=.80):
    pkv=np.abs(x).max(0); gg=np.minimum(1,c/np.maximum(pkv,1e-9)); w=int(.005*SR); gg=nd.minimum_filter1d(gg,2*w); return x*nd.uniform_filter1d(gg,w)
def save(x,p):
    w=wave.open(str(p),'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x.T,-1,1)*32767).astype('<i2').tobytes()); w.close()

def mp3(x,name,out,peak=.72):
    x=np.atleast_2d(x); x=np.repeat(x,2,0) if len(x)==1 else x; x=x*(peak/np.abs(x).max())
    with tempfile.TemporaryDirectory() as d:
        w=Path(d)/'a.wav'; save(x,w); subprocess.run(['ffmpeg','-v','error','-y','-i',str(w),'-b:a','160k',str(Path(out)/(name+'.mp3'))],check=True)
if __name__=='__main__':
    o=Path(sys.argv[1]); o.mkdir(parents=True,exist_ok=True); g=.62/np.percentile(np.abs(music),99.7)
    mp3(lim(music*g),'reels-bounce-fm-120',o)
    for n,x in(('mouse-click',click()),('ui-hover-tick',tick()),('confetti-burst',confetti())): mp3(np.pad(np.atleast_2d(x),((0,0),(0,2400))),n,o)
