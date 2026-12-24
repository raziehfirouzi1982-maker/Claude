#!/usr/bin/env python3
"""موسیقی ضربدار تاریک ۱۴۴ ضرب در دقیقه، سبک ادیت‌های ریلز؛ اصیل و بدون نمونه.
سل، گام حجاز: 808 اشباع‌شده، کیک، کلپ، های‌هت، زنگ FM و استاب.
استفاده: python3 sounds/tools/dark_reels_144.py <خروجی.wav> [--stems]  یا  --sounds <پوشه> برای صداهای تکی
یک ضرب = 10 فریم در 24fps؛ یک میزان = 40 فریم؛ 8 میزان و نیم.
"""
import sys,numpy as np
from scipy.io import wavfile
from scipy.signal import butter,sosfilt,sosfiltfilt
SR=48000;FR=SR//24;BEAT=10*FR;N=int(SR*(340/24));rng=np.random.default_rng(238)
def filt(a,k,f,o=2): return sosfilt(butter(o,f,k,fs=SR,output='sos'),a,axis=0)
def T(d): return np.arange(int(d*SR))/SR
def nz(d): return rng.normal(size=int(d*SR))
def st(m,p=0.): return np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1)*1.414
def wide(m,ms=9): k=int(ms*SR/1000);return np.stack([m,np.r_[np.zeros(k),m[:-k]]],-1)
def fade(a,i=.002,o=.01): n=len(a);e=np.minimum(1,np.arange(n)/(i*SR))*np.minimum(1,(n-np.arange(n))/(o*SR));return a*(e if a.ndim==1 else e[:,None])
def put(b,a,fr,g=1.): i=int(round(fr*FR));j=min(len(b),i+len(a));b[i:j]+=a[:j-i]*g if i<len(b) else 0
mt=lambda n:440*2**((n-69)/12)
# ---- voices
def kick(d=.34):
    t=T(d);f=47+150*np.exp(-t*42)+260*np.exp(-t*190);b=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*8.5);c=filt(nz(d),'bandpass',[1800,7000])*np.exp(-t*240)*.55
    return fade(np.tanh(2.6*(b+c))*.95)
def bass(n,d,slide=None,drive=3.4):
    t=T(d);f=np.full_like(t,mt(n))
    if slide is not None: k=np.clip((t-d*.55)/(d*.18),0,1);k=k*k*(3-2*k);f=mt(n)*2**((slide-n)*k/12)
    ph=2*np.pi*np.cumsum(f*(1+.5*np.exp(-t*55)))/SR;a=np.sin(ph)*np.exp(-t*1.5)
    x=np.tanh(drive*a+.18)-np.tanh(.18);hi=filt(np.tanh(9*np.sin(ph)*np.exp(-t*2.2)),'bandpass',[160,1500]);gr=filt(np.tanh(14*np.sin(ph)*np.exp(-t*1.8)+.3),'bandpass',[320,2600]);return fade(x*.60+hi*.62+gr*.30,.003,.03)
def clap(d=.30):
    t=T(d);e=sum(np.where(t>=q,np.exp(-(t-q)*g),0)*w for q,g,w in((0,190,.7),(.011,190,.7),(.022,170,.8),(.033,19,1.)));return filt(nz(d),'bandpass',[850,6800])*e*.62+filt(nz(d),'highpass',6000)*np.exp(-t*26)*.16
def snare(d=.2,f=190): t=T(d);return np.tanh(1.8*(np.sin(2*np.pi*np.cumsum(f*(1+.7*np.exp(-t*60)))/SR)*np.exp(-t*24)*.8+filt(nz(d),'bandpass',[1500,9000])*np.exp(-t*20)*.7))*.8
def hat(d=.05,g=90): t=T(d);sq=sum(np.sign(np.sin(2*np.pi*f*t+i)) for i,f in enumerate((3170,4210,5430,6790,8110)));return filt(filt(sq*.12+nz(d)*.6,'highpass',7600),'highpass',7000)*np.exp(-t*g)
def bell(n,d=.42,cut=1.):
    # hand-made metallic voice: two detuned pulse-ish partials with an inharmonic FM ring
    t=T(d);f=mt(n);m=np.sin(2*np.pi*f*2.71*t)*np.exp(-t*16)*1.5;a=np.sin(2*np.pi*f*t+m)+.62*np.sin(2*np.pi*f*1.483*t+m*.6);a=np.tanh(2.4*a)*np.exp(-t*9.5)+.35*np.tanh(3*np.sin(2*np.pi*f*t))*np.exp(-t*4.5)
    a+=filt(nz(d),'bandpass',[2500,6000])*np.exp(-t*160)*.4;return fade(filt(a,'bandpass',[320,7200*cut]),.001,.03)*.62
def stab(ns,d=.5):
    t=T(d);a=np.zeros((len(t),2))
    for n in ns:
        for k,dt in enumerate((-.09,.05,.12,-.03)): f=mt(n+dt);w=2*((f*t+rng.random())%1)-1;a[:,k%2]+=w
    e=np.exp(-t*7);return fade(np.tanh(filt(a*.16,'lowpass',2600)*e[:,None]*2),.002,.04)
def sweep(d,lo,hi,pw=2.4,up=True):
    t=T(d);u=t/d if up else 1-t/d;o=np.zeros(len(t));x=nz(d)
    for c in np.geomspace(lo,hi,14): w=np.exp(-((np.log(c)-np.log(lo*(hi/lo)**u))/.35)**2);o+=filt(x,'bandpass',[c*.8,min(c*1.25,22000)])*w
    return wide(o*u**pw)
def tone_up(d,n0,n1,pw=2.): t=T(d);u=t/d;f=mt(n0)*2**((n1-n0)*u**1.6/12);ph=2*np.pi*np.cumsum(f)/SR;return wide(np.tanh(1.5*(np.sin(ph)+.5*np.sign(np.sin(ph*1.004))*.4))*u**pw,13)
def boom(d=1.6,f0=38,dr=1.6,dec=2.4): t=T(d);return fade(np.tanh(2.6*np.sin(2*np.pi*np.cumsum(f0*(1+dr*np.exp(-t*9)))/SR)*np.exp(-t*dec)),.001,.2)
def crash(d=2.): t=T(d);return np.stack([filt(nz(d),'highpass',3800)*np.exp(-t*2.6)*.35 for _ in(0,1)],-1)
def pad(ns,d,cut=900):
    t=T(d);a=np.zeros((len(t),2))
    for n in ns:
        for k in range(6): f=mt(n+rng.uniform(-.13,.13));a[:,k%2]+=2*((f*t+rng.random())%1)-1
    return filt(a*.05,'lowpass',cut)
def tape_stop(x,d):   # slow a block down to zero speed
    n=int(d*SR);u=np.arange(n)/n;pos=np.cumsum((1-u)**1.5);pos=np.minimum(pos,len(x)-2);i=pos.astype(int);f=(pos-i)[:,None];return x[i]*(1-f)+x[i+1]*f
def duck(tr,amt=.75,rel=.16):
    e=np.ones(N)
    for f in tr: i=int(f*FR);n=int(rel*SR);j=min(N,i+n);e[i:j]=np.minimum(e[i:j],1-amt*(1-np.linspace(0,1,n)[:j-i]**1.5))
    return e[:,None]
G1=31;H=[0,1,4,5,7,8,10]            # G hijaz
# riff in 16ths (2.5 frames): (step, note)
RA=[(0,79),(3,79),(6,80),(8,79),(11,75),(14,74)];RB=[(0,79),(3,83),(6,80),(8,79),(10,80),(12,75),(14,71)]
RC=[(0,86),(2,84),(4,83),(6,80),(8,79),(11,80),(14,83)]
def compose():
    dr=np.zeros((N,2));bs=np.zeros((N,2));ml=np.zeros((N,2));fx=np.zeros((N,2));K=[]
    def kk(f,g=1.): put(dr,st(kick()),f,g*.95);K.append(f)
    S=2.5
    # bars 1-2: sparse, filtered, one sub pulse per beat
    put(fx,st(boom(1.8,36,2.2)),0,.85);put(fx,crash(1.2),0,.35)
    for f in(10,20,30): kk(f,.60);put(dr,st(clap(.2)),f,.22)
    for f in(10,20,30,40): put(bs,st(filt(bass(G1,.30,drive=2.2),'lowpass',420)),f,.62);put(dr,st(hat(.12,30),.3),f,.35)
    for b,R in((0,RA),(1,RB)):
        for s,n in R:
            f=b*40+s*S
            if f<69: put(ml,wide(bell(n-12,.34,.35 if b==0 else .6),11),f,.42+.16*b)
    put(ml,pad([43,50,55],3.0,700),0,1.0)
    for f in(40,50,60): kk(f,.85)
    for i,f in enumerate(np.r_[np.arange(50,60,5),np.arange(60,65,2.5),np.arange(65,70,1.25)]): put(dr,st(snare(.12,190+i*9),(-1)**i*.25),f,.22+.035*i)
    put(fx,sweep(70/24,300,9000),0,.34);put(fx,tone_up(30/24,55,79),40,.16)
    # 70-80 near silence: one inhale
    put(fx,sweep(9.6/24,500,12000,3.2),70.2,.75);put(fx,st(boom(.35,70,.2,9)),70,.5)
    # drops
    def drop(b,R,heavy=1.,fill=False,last=False):
        o=b*40
        for s in((0,6,10,16,22,26) if not fill else (0,6,10,16,22,24,26,28)): kk(o+s*1.25,heavy)
        for s in(10,30): put(dr,wide(clap(),6),o+s,.95);put(dr,st(snare(.16,210)),o+s,.35)
        for i in range(16):
            g=(.30,.16,.24,.16)[i%4];put(dr,st(hat(.045 if i%4!=2 else .13,95 if i%4!=2 else 28),.25*(-1)**i),o+i*S,g*1.15)
            if i in(7,15): [put(dr,st(hat(.03,140),.4),o+i*S+k*.833,.16) for k in(1,2)]
        P={0:[(0,12,G1,None),(12.5,7,G1,None),(20,10,G1+1,None),(30,9.5,G1,G1+12)],1:[(0,12,G1,None),(12.5,7,G1,None),(20,10,G1+5,G1+4),(30,9.5,G1+1,G1)]}[b%2]
        for f,l,n,sl in P: put(bs,st(bass(n,l/24,sl)),o+f,.92*heavy)
        for s,n in R: put(ml,wide(bell(n),8),o+s*S,.60)
        put(ml,stab([55,59,62,67] if b%2==0 else [56,60,63,68]),o,.38);put(ml,stab([55,59,62]),o+25,.22)
    drop(2,RA);drop(3,RB)
    # bar 5: tape stop then a floating beat
    pre=np.zeros((int(60*FR),2));
    def lay(b,f0): pass
    drop(5,RA,1.06);drop(6,RC,1.06,True)
    for s,n in RA: put(ml,wide(bell(n+12,.42),8),200+s*S,.16)
    mix_ml=ml.copy()
    # tape stop is printed from bars 3-4
    src=(dr*1.+bs*.9+ml*.8)[int(80*FR):int(120*FR)];put(fx,fade(tape_stop(src,16/24),.001,.06),160,.95)
    put(ml,pad([55,59,62,67,74],24/24,2200)*np.hanning(24*FR)[:,None],168,2.0)
    for f,n in((176,86),(181,87),(186,83)): put(ml,wide(bell(n,.9),14),f,.26)
    put(fx,sweep(20/24,250,10000,2.6),180,.70);put(fx,tone_up(20/24,43,67,2.2),180,.20)
    for i,f in enumerate((190,192.5,195,196.25,197.5,198.75)): put(dr,st(snare(.12,200+i*20),(-1)**i*.3),f,.35+.07*i)
    # hits on the big changes
    for f,g in((80,1.),(200,1.05),(280,1.15)): put(fx,st(boom(1.7 if f<280 else 1.66,34,2.0,2.2)),f,.80*g);put(fx,crash(1.6),f,.62*g)
    for f in(120,140,220,240): put(fx,crash(.8),f,.30)
    put(fx,sweep(38/24,250,11000,2.8),241,.42)
    kk(280,1.1);put(bs,st(bass(G1-0,1.60,None,3.)),280,.85);put(ml,stab([43,55,59,62,67],1.2),280,.75);put(ml,pad([43,55,59,62],1.6,1600)*np.linspace(1,0,int(1.6*SR))[:,None]**1.2,280,1.3)
    for f,n,g in((280,79,.5),(286,86,.34),(292.5,91,.24),(300,91,.12)): put(ml,wide(bell(n,1.2),16),f,g)
    put(fx,st(boom(.80,40,1.2,4.5)),320,.62);put(bs,st(filt(bass(G1,.5,drive=2.2),'lowpass',420)),320,.5);put(ml,wide(bell(67,1.0),11),320,.42);put(ml,pad([43,55,59,62],2.4,1100)*np.linspace(1,0,int(2.4*SR))[:,None]**1.3,281,.9)
    d=duck(K,.72,.15);return dr,bs*duck(K,.55,.09),ml*d,fx*duck([f for f in K if f not in(0,80,200,280)],.4,.12)
# ---- picture-locked effects (light tubes, gates, whip, neon)
def whoosh(d,pk,lo,hi,p0,p1):
    t=T(d)/d;e=np.where(t<pk,(t/pk)**2.4,((1-t)/(1-pk))**1.7);a=filt(nz(d),'bandpass',[lo,hi])*e;p=(p0+(p1-p0)*t+1)*np.pi/4;return np.stack([a*np.cos(p),a*np.sin(p)],-1)
def tube(d=.5): t=T(d);a=(np.sign(np.sin(2*np.pi*100*t))*.3+np.sin(2*np.pi*200*t+.4)*.4+filt(nz(d),'bandpass',[3000,9000])*.25)*np.exp(-t*9);c=filt(nz(d),'bandpass',[2500,8000])*np.exp(-t*300)*1.4;return filt(a+c,'bandpass',[180,9000])
def iris(d):  # tiny servo + metal leaves: the lens opening
    t=T(d);w=np.sin(2*np.pi*np.cumsum(620+1500*(t/d)**.7)/SR)*.25*np.sin(np.pi*np.minimum(1,t/d*1.15))**.6;c=sum(filt(nz(d),'bandpass',[3200+300*i,9500])*np.exp(-np.abs(t-.03-.028*i)*420)*.6 for i in range(6));return w+c
def jet(d): t=T(d);a=filt(nz(d),'lowpass',900)*.6+filt(nz(d),'bandpass',[900,3800])*.35;w=.12*np.sin(2*np.pi*np.cumsum(1450+260*np.sin(2*np.pi*.7*t))/SR);return wide(a+w,12)
def sfx():
    b=np.zeros((N,2))
    for i,f in enumerate((0,10,20,30,40,50,60)): put(b,st(tube(.45),(0,-.7,.7,0,-.4,.4,0)[i]),f,.32)
    put(b,sweep(.6,200,2600,1.6)*1.,55,.22);put(b,st(iris(.26)),.4,.55)
    j=jet(80/24);e=np.minimum(1,np.arange(len(j))/(.03*SR))*np.linspace(1,.8,len(j));put(b,j*e[:,None],80,.12);put(b,jet(80/24)*np.linspace(1,.5,80*FR)[:,None],200,.13)
    for f in GATE_HITS: put(b,whoosh(.17,.5,500,5200,-.8 if int(f)%2 else .8,.8 if int(f)%2 else -.8),f-2,.40)
    put(b,whoosh(1.0,.45,160,2600,-1,1),168,.75);put(b,whoosh(.9,.5,200,3600,1,-1),203,.55);put(b,whoosh(1.5,.8,150,2400,-.3,.3),244,.4)
    for f in(280,283,286): put(b,st(tube(.7),(f-283)*.12),f,.42)
    put(b,whoosh(.8,.5,1500,9000,-.8,.8),296,.16)
    return b
GATE_HITS=[80+2.5*k for k in range(1,16,2)]+[122.5,127.5,132.5,137.5,142.5,147.5,152.5,157.5]+[205,210,215,220,225,230,235]
def master(x,drive=.95):
    lo=filt(x,'lowpass',110).mean(1,keepdims=True);x=x-filt(x,'lowpass',110)+lo;x=filt(x,'highpass',26);x=np.tanh(x*drive*.95)*.93
    k=int(.002*SR);g=np.minimum(1,.84/np.maximum(np.abs(x).max(1),1e-6));g=np.minimum.reduce([np.roll(g,i) for i in range(-k,k+1,6)]);g=np.convolve(g,np.hanning(97)/np.hanning(97).sum(),'same');return np.clip(x*g[:,None],-.89,.89)
def singles(d):
    import os,subprocess
    os.makedirs(d,exist_ok=True);dr,bs,ml,fx=compose();src=(dr+bs*.9+ml*.8)[int(80*FR):int(120*FR)];j=jet(4.);j*=np.minimum(1,np.arange(len(j))/(.25*SR))[:,None]*np.minimum(1,(len(j)-np.arange(len(j)))/(.6*SR))[:,None]
    S={'neon-tube-strike':st(tube(.7)),'lens-iris-open':st(iris(.30)),'light-gate-pass':whoosh(.30,.5,500,5200,-.8,.8),'camera-whip-long':whoosh(1.,.45,160,2600,-1,1),'small-jet-engine-bed':j,'beat-tape-stop':fade(tape_stop(src,16/24),.001,.06),'metal-bell-hijaz-hit':wide(bell(79,1.2),9),'distorted-808-slide-g':st(bass(G1,.9,G1+12))}
    for n,a in S.items():
        a=a/np.abs(a).max()*.88;wavfile.write('/tmp/_s.wav',SR,(a*32767).astype('i2'));subprocess.run(['ffmpeg','-y','-loglevel','error','-i','/tmp/_s.wav','-b:a','160k',f'{d}/{n}.mp3'],check=True)
if __name__=='__main__':
    if sys.argv[1]=='--sounds': singles(sys.argv[2]);sys.exit()
    dr,bs,ml,fx=compose();s=sfx();music=filt(dr,'lowpass',120)*.50+filt(dr,'highpass',120)*.98+bs*.46+ml*1.02+fx*.60
    # the opening stays about 5 dB under the drop, and the bar before each drop leans back
    e=np.interp(np.arange(N)/FR,[0,3,39,40,69,70,79.9,80,160,162,199.9,200,340],[.86,.55,.55,.62,.72,.60,.60,1,1,.92,.80,1.04,1.04])[:,None];music=music*e;s=s*np.sqrt(e)
    dip=np.ones(N)
    for c,ms in((80,60),(200,45),(280,70)): i=int(c*FR);n=int(ms*SR/1000);dip[i-n:i]*=np.linspace(1,.12,n)**.6
    music=music*dip[:,None];s=s*dip[:,None]
    tail=np.minimum(1,(N-np.arange(N))/(.22*SR))[:,None]
    keep=music.copy();mus=master(music*tail);mix=master((music+s*.60)*tail);o=sys.argv[1]
    wavfile.write(o,SR,(mix*32767).astype('i2'));wavfile.write(o.replace('.wav','_music.wav'),SR,(mus*32767).astype('i2'))
    if '--stems' in sys.argv:
        for n,q in(('dr',dr),('bs',bs),('ml',ml),('fx',fx),('sfx',s)): wavfile.write(o.replace('.wav',f'_{n}.wav'),SR,np.clip(q*20000,-32767,32767).astype('i2'))
