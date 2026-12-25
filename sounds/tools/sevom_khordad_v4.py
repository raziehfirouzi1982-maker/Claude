"""v4 sound: everything synthesised here (no samples). audio4.py out.wav [stems_dir]
music: 122 BPM in D minor; picture events from anim timings (24 fps)."""
import sys,numpy as np,scipy.io.wavfile as wf,numba as nb
from scipy.signal import butter,sosfilt,fftconvolve
SR=48000;FPS=24;N=354;DUR=N/FPS+1.2;L=int(SR*DUR);T=lambda f:f/FPS
IGN1,IGN2=244,284;BPM=122;BT=60/BPM
rng=np.random.default_rng(404)
def t_(d):return np.arange(int(d*SR))/SR
def nz(d):return rng.normal(size=int(d*SR))
def filt(a,k,f,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),a,axis=0)
def env(d,a=.005,r=.3,sh=1.):
    t=t_(d);return np.clip(t/max(a,1e-4),0,1)*np.exp(-np.maximum(t-a,0)/r)**sh
def pan(m,p=0.):return np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1)*1.41
def widen(m,ms=11):
    d=int(ms*SR/1000);r=np.concatenate([np.zeros(d),m[:-d]]);return np.stack([m*.8+r*.2,r*.8+m*.2],-1)
@nb.njit(cache=True)
def svf(x,fc,q):
    """time-varying state-variable lowpass/bandpass: returns (lp,bp)"""
    lp=np.zeros_like(x);bp=np.zeros_like(x);a=0.;b=0.
    for i in range(len(x)):
        f=2*np.sin(np.pi*min(fc[i],18000.)/48000.);h=x[i]-a-q*b;b+=f*h;a+=f*b;lp[i]=a;bp[i]=b
    return lp,bp
def sweep(d,f0,f1,shape=1.):
    t=np.linspace(0,1,int(d*SR));return f0*(f1/f0)**(t**shape)
BUS={k:np.zeros((L,2)) for k in('music','fx','hit','low')}
def put(b,a,t,g=1.):
    if a.ndim==1:a=pan(a)
    i=int(round(t*SR))
    if i<0:a=a[-i:];i=0
    n=min(len(a),L-i)
    if n>0:BUS[b][i:i+n]+=a[:n]*g
# ---------- sound designs ----------
def boom(f0=72,f1=28,d=2.2,grit=.6):
    t=t_(d);ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*7))/SR;s=np.sin(ph)*np.exp(-t*2.1)
    n=filt(nz(d),'lowpass',260)*np.exp(-t*5)*grit+filt(nz(d),'bandpass',[1200,7000])*np.exp(-t*38)*.5
    return np.tanh(1.8*(s+n))
def thud(f0=95,f1=48,d=.9):
    t=t_(d);ph=2*np.pi*np.cumsum(f1+(f0-f1)*np.exp(-t*22))/SR
    return np.tanh(1.4*(np.sin(ph)*np.exp(-t*5.5)+filt(nz(d),'bandpass',[300,2400])*np.exp(-t*45)*.7))
def clank(d=1.2,base=118,bright=1.):
    """heavy steel: a few inharmonic modes + short scrape"""
    t=t_(d);o=np.zeros_like(t)
    for m,a,k in((1,1,6),(2.76,.6,9),(5.40,.35,14),(8.93,.22*bright,22),(13.3,.12*bright,30)):o+=a*np.sin(2*np.pi*base*m*t+rng.uniform(0,6))*np.exp(-t*k)
    o+=filt(nz(d),'bandpass',[600,5000])*np.exp(-t*70)*.9;return np.tanh(1.3*o)
def whoosh(d=.7,f0=300,f1=3500,pk=.7,p0=-.6,p1=.6,q=.55):
    n=int(d*SR);t=np.linspace(0,1,n);fc=f0*(f1/f0)**np.clip(t/pk,0,1)*np.where(t>pk,(f1/f0)**(-(t-pk)/(1-pk)*.6),1)
    _,bp=svf(nz(d),fc,q);e=np.where(t<pk,(t/pk)**2.2,np.exp(-(t-pk)/(1-pk)*3.2));m=bp*e
    pp=p0+(p1-p0)*t;return np.stack([m*np.cos((pp+1)*np.pi/4),m*np.sin((pp+1)*np.pi/4)],-1)*1.6
def servo(d,f0,f1,grit=.35):
    t=t_(d);f=sweep(d,f0,f1,.8);ph=2*np.pi*np.cumsum(f)/SR
    w=np.sin(ph)+.5*np.sin(2*ph+.3)+.28*np.sin(3*ph)+.15*np.sin(5.03*ph)
    hum=np.sin(2*np.pi*np.cumsum(f*.25)/SR)*.6
    g=filt(nz(d),'bandpass',[90,700])*(1+.6*np.sin(2*np.pi*np.cumsum(f*.12)/SR))*grit
    e=np.clip(t/.18,0,1)*np.clip((d-t)/.25,0,1);return (w*.35+hum+g)*e
def roar(d=3.2,ign=0):
    """rocket motor: crackling noise + sub, with a hard attack"""
    t=t_(d);n=nz(d);cr=(rng.random(len(t))<.0035).astype(float)*rng.uniform(.4,1.4,len(t));cr=filt(cr,'highpass',800)*3
    body=filt(n,'lowpass',1400)*1.1+filt(n,'bandpass',[1500,6500])*.45+cr
    e=np.clip(t/.035,0,1)*np.exp(-t/1.3)*(1+.15*np.sin(2*np.pi*13*t))
    sub=np.sin(2*np.pi*np.cumsum(38+30*np.exp(-t*4))/SR)*np.exp(-t/1.1)
    return np.tanh(1.5*(body*e))*.8+sub*.9
def flyby(d=2.4,p0=-.2,p1=.9):
    n=int(d*SR);t=np.linspace(0,1,n);fc=4800*np.exp(-t*2.2)+500;lp,_=svf(nz(d),fc,.8)
    e=np.exp(-((t-.12)/.10)**2)*.6+np.exp(-t*1.9)*(t>.12);m=np.tanh(lp*e*1.4)
    pp=p0+(p1-p0)*t;return np.stack([m*np.cos((pp+1)*np.pi/4),m*np.sin((pp+1)*np.pi/4)],-1)*1.6
def beep(f=1650,d=.06):t=t_(d);return np.sin(2*np.pi*f*t)*np.clip(t/.003,0,1)*np.clip((d-t)/.01,0,1)
def wind(d):
    n=int(d*SR);fc=600+380*np.sin(np.linspace(0,9,n))+260*np.sin(np.linspace(0,23,n)+1);_,bp=svf(nz(d),fc,1.2)
    return widen(bp*(.7+.3*np.sin(np.linspace(0,5,n))))
def reverb(x,dec=2.4,mix=.22,pre=.02):
    t=t_(dec*1.4);ir=np.stack([rng.normal(size=len(t)),rng.normal(size=len(t))],-1)*np.exp(-t*6.9/dec)[:,None]
    ir=filt(ir,'lowpass',5200);ir[:int(pre*SR)]=0;ir/=np.sqrt((ir**2).sum(0))
    w=np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],-1);return x*(1-mix)+w*mix*2.2
# ---------- music: D minor, 122 BPM ----------
def hz(n):return 440*2**((n-69)/12)
def saw(f,d,det=0.):
    t=t_(d);o=0
    for k in(-det,0,det):ph=(np.cumsum(np.full(len(t),f*(1+k)))/SR)%1;o=o+2*ph-1
    return o/(3 if det else 1)
def pluck(n,d=.22,cut=1400):
    s=saw(hz(n),d,.004);lp,_=svf(s,cut*np.exp(-t_(d)*14)+120,.6);return lp*env(d,.002,.09)
def taiko(f0=82,d=1.0,g=1.):
    t=t_(d);ph=2*np.pi*np.cumsum(f0*.62+f0*.38*np.exp(-t*30))/SR;s=np.sin(ph)*np.exp(-t*7)+.3*np.sin(ph*1.7)*np.exp(-t*12)
    return np.tanh(1.6*g*(s+filt(nz(d),'bandpass',[180,1600])*np.exp(-t*38)*.6))
def tick(d=.05):return filt(nz(d),'highpass',6500)*np.exp(-t_(d)*90)
def pad(notes,d,cut=1100,att=.6):
    o=sum(saw(hz(n),d,.006) for n in notes)/len(notes);lp,_=svf(o,np.full(len(o),cut),.7);return lp*np.clip(t_(d)/att,0,1)*np.clip((d-t_(d))/.8,0,1)
def choir(notes,d,att=.9):
    """vowel 'aa' over detuned saws"""
    o=sum(saw(hz(n),d,.009) for n in notes)/len(notes);v=0
    for fc,bw,a in((730,90,1),(1090,110,.5),(2440,160,.25)):v+=filt(o,'bandpass',[fc-bw,fc+bw])*a
    return v*np.clip(t_(d)/att,0,1)*np.clip((d-t_(d))/1.2,0,1)*3
BASS=[38,38,41,38,43,38,41,40]   # D D F D G D F E (8ths)
def music():
    m=BUS['music'];beat0=T(38)
    # 0-1.58 s: no grid, a held low cluster + metallic air
    put('music',widen(pad([26,38,45],2.2,420,.05)),0,.55)
    # bass ostinato from the first cut
    k=0;t=beat0
    while t<T(IGN2)-.02:
        if not(T(214)-.05<t<T(IGN1)): # silence over the nozzle close-up
            g=.46+.22*min(1,(t-beat0)/7.5);put('music',widen(pluck(BASS[k%8]+(0 if t<T(152) else 2*(k//16%2==1)),.24,900+900*min(1,(t-beat0)/8))),t,g)
        k+=1;t+=BT/2
    # ticks and taikos build
    t=beat0;i=0
    while t<T(214):
        if t>T(86):put('music',pan(tick(),.5 if i%2 else -.5),t,.10+.08*min(1,(t-T(86))/4))
        if t>T(152) and i%4==0:put('music',taiko(78,.9),t,.42)
        if t>T(152) and i%8==6:put('music',taiko(110,.6),t,.28)
        i+=1;t+=BT/2
    put('music',widen(pad([50,53,57],T(214)-T(86),900,1.6)),T(86),.42)          # Dm
    put('music',widen(pad([46,50,53,58],T(214)-T(152),1300,1.0)),T(152),.36)   # Bb over the rise
    put('music',widen(choir([62,65,69],T(214)-T(166)+.4,1.4)),T(166),.30)
    # riser into the silence, then the drop at ignition
    d=T(214)-T(176);put('music',widen(filt(nz(d),'bandpass',[400,4000])*np.linspace(0,1,int(d*SR))**3),T(176),.10)
    put('music',widen(choir([50,57,62,65,69],5.0,.05)),T(IGN1),.42)
    put('music',widen(pad([38,45,50,53],4.6,700,.05)),T(IGN1),.50)
    t=T(IGN1);i=0
    while t<T(IGN2)-.05:put('music',taiko(70 if i%2==0 else 96,.8),t,.55 if i%2==0 else .32);i+=1;t+=BT
    # second launch: full chord, then resolve under the name
    for n,g in(([38,50,57,62,65],.55),):put('music',widen(choir(n,N/FPS-T(IGN2)+1.0,.04)),T(IGN2),g)
    put('music',widen(pad([26,38,45,50,57],N/FPS-T(IGN2)+1.0,600,.03)),T(IGN2),.55)
    put('music',taiko(64,1.6,1.3),T(IGN2),.75);put('music',taiko(64,1.6,1.1),T(334),.62)
music()
# ---------- picture sync ----------
put('fx',wind(DUR),0,.07)
put('hit',boom(64,26,2.4,.5),0,.85);put('low',thud(70,34,1.6),0,.6)              # first frame: hit
put('fx',whoosh(1.55,180,2600,.92,-.9,.9,.5),.02,.42)                             # spinning plunge
put('fx',whoosh(.5,500,5200,.8,.7,-.8,.4),T(38)-.38,.48);put('hit',thud(110,52,.7),T(38),.55)   # cut on motion
put('fx',filt(nz(1.9),'lowpass',380)*env(1.9,.05,.9),T(38),.42)                   # tyre/gravel rumble of the dolly
put('fx',whoosh(.42,600,4400,.75,-.4,.6,.5),T(86)-.3,.36);put('hit',thud(84,44,.8),T(86),.48)
put('fx',servo(1.55,140,95),T(94),.46);put('fx',servo(.25,110,150,.6),T(88),.22)          # turret slew
put('hit',clank(1.4,96),T(130),.55);put('low',thud(60,32,1.0),T(130),.45)
put('fx',whoosh(.4,300,3800,.7,.6,-.5,.5),T(152)-.3,.30);put('hit',thud(90,46,.6),T(152),.35)
put('fx',servo(1.85,85,210,.5),T(164),.50);put('fx',widen(filt(nz(1.8),'bandpass',[2500,7000])*np.sin(np.pi*np.linspace(0,1,int(1.8*SR)))**2),T(166),.05)   # hydraulics
put('hit',clank(1.6,74,.8),T(205),.66);put('low',thud(58,30,1.2),T(205),.55)
put('fx',whoosh(.3,800,6000,.8,0,0,.6),T(214)-.25,.22)
f=216;g=6.
while f<IGN1-1:put('fx',beep(1650 if f<236 else 1980,.05),T(f),.10);f+=g;g=max(1.6,g*.84)   # lock-on in the quiet
for f in(218,231):put('low',thud(52,30,.5),T(f),.40)                              # heartbeat
put('fx',beep(2200,.32),T(IGN1)-.36,.09)
for ig,g in((IGN1,1.),(IGN2,1.15)):
    put('hit',boom(84,24,2.8,.9),T(ig),.95*g);put('fx',widen(roar(3.4)),T(ig),.62*g);put('low',thud(64,28,2.),T(ig),.7*g)
    put('fx',flyby(2.6,-.1,.8),T(ig+5),.42*g)
put('fx',whoosh(.35,700,5000,.8,.3,-.3,.5),T(250)-.25,.30)
put('fx',whoosh(.5,300,3000,.7,-.6,.5,.5),T(306)-.4,.30);put('hit',thud(70,36,1.),T(306),.42)
for i,f in enumerate((314,318,322)):put('hit',thud(120+16*i,60,.45),T(f),.30)          # the three words
put('hit',clank(2.4,62,1.2),T(334),.62);put('hit',boom(56,26,2.6,.3),T(334),.55);put('low',thud(54,28,1.8),T(334),.55)   # the name stamps
# ---------- mix ----------
m=BUS['music'];x=BUS['fx'];h=BUS['hit'];lo=filt(BUS['low'],'lowpass',140)
# duck the music under the two launches and the opening hit
dk=np.ones(L)
for t0,dd in((0,.5),(T(IGN1),1.1),(T(IGN2),1.1)):
    i=int(t0*SR);n=int(2.2*SR);dk[i:i+n]=np.minimum(dk[i:i+n],1-dd*.45*np.exp(-np.arange(n)/SR/.8))
mix=reverb(m,2.8,.28)*dk[:,None]*.9+reverb(x,1.6,.16)+reverb(h,2.2,.20)+lo
mix=filt(mix,'highpass',24)
mix=mix[:int((N/FPS)*SR)];fo=int(.55*SR);mix[-fo:]*=np.linspace(1,0,fo)[:,None]**1.6
# loudness: crude K-weight (shelf+HP) gated RMS to -14, then soft limit to -1.2 dBFS
kw=filt(filt(mix,'highpass',60),'highpass',1500)*0.6+filt(mix,'highpass',60)
blk=int(.4*SR);r=np.array([np.mean(kw[i:i+blk]**2) for i in range(0,len(kw)-blk,blk//4)]);r=r[r>np.mean(r)*10**(-1)]
lufs=-0.691+10*np.log10(np.mean(r)*2+1e-12);mix*=10**((-14-lufs)/20)
lim=10**(-1.2/20);mix=np.tanh(mix/lim)*lim
wf.write(sys.argv[1],SR,(mix*32767).astype(np.int16))
if len(sys.argv)>2:
    import os;os.makedirs(sys.argv[2],exist_ok=True)
    for k,v in(('music',reverb(m,2.8,.28)[:len(mix)]),('fx',reverb(x,1.6,.16)[:len(mix)]),('hits',reverb(h,2.2,.20)[:len(mix)]),('low',lo[:len(mix)])):
        wf.write(f'{sys.argv[2]}/{k}.wav',SR,(np.tanh(v/np.abs(v).max()*.89)*32767).astype(np.int16))
print('lufs_pre',round(lufs,1),'peak',round(float(np.abs(mix).max()),3),'dur',len(mix)/SR)
