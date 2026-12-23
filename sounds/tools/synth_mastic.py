"""سازندهٔ صداهای موشن «ماستیک گرم اوژن» نسخهٔ ۳؛ فقط numpy و scipy، بدون نمونهٔ آماده.
اجرا: python3 synth_mastic.py <پوشهٔ خروجی>   →  sfx/*.wav و music/*.wav
"""
import sys
ROOT=sys.argv[1] if len(sys.argv)>1 else 'out'
import numpy as np, scipy.signal as ss, wave, math
SR=48000; DUR=77.2; N=int(SR*DUR); OFF=.4; rg=np.random.default_rng(11)
T=lambda d:np.arange(int(d*SR))/SR
def env(n,a=.005,d=None,p=1.): 
    t=np.arange(n)/SR; e=np.minimum(1,t/a); return e*(np.exp(-t/d) if d else 1)
def bp(x,lo,hi,o=2): return ss.sosfilt(ss.butter(o,[lo,min(hi,23000)],'band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return ss.sosfilt(ss.butter(o,f,'low',fs=SR,output='sos'),x)
def hp(x,f,o=2): return ss.sosfilt(ss.butter(o,f,'high',fs=SR,output='sos'),x)
noise=lambda n:rg.standard_normal(n)
class Bus:
    def __init__(s): s.b=np.zeros((2,N+SR*4))
    def add(s,x,t,g=1.,pan=0.):
        i=int(t*SR); 
        if i<0: x=x[-i:]; i=0
        x=x[:s.b.shape[1]-i]; s.b[0,i:i+len(x)]+=x*g*math.cos((pan+1)*math.pi/4)*1.414; s.b[1,i:i+len(x)]+=x*g*math.sin((pan+1)*math.pi/4)*1.414
def reverb(b,d=1.8,wet=.25,lo=250,hi=6500):
    n=int(d*2*SR); t=np.arange(n)/SR; o=b.copy()
    for c in(0,1): ir=bp(noise(n),lo,hi)*np.exp(-t/d*3.2); ir[:int(.012*SR)]=0; ir/=np.sqrt((ir**2).sum()); o[c]+=wet*ss.fftconvolve(b[c],ir)[:b.shape[1]]
    return o
def sweep(f0,f1,d,p=1.): t=T(d); f=f0*(f1/f0)**((t/d)**p); return np.sin(2*np.pi*np.cumsum(f)/SR)
# ---------------- SFX
F=Bus()
def whoosh(t,d=.6,g=.5,lo=300,hi=5000,pan=(-.6,.6),pk=.55):
    n=int(d*SR); x=np.linspace(0,1,n); e=np.where(x<pk,(x/pk)**2.2,((1-x)/(1-pk))**1.6); y=np.zeros(n); src=noise(n); B=8
    for i in range(B):
        c=lo*(hi/lo)**(i/(B-1)); w=np.exp(-((x-pk*(.35+.65*i/(B-1)))/.30)**2); y+=bp(src,c*.75,c*1.35)*w*(1-.06*i)
    y*=e/np.abs(y).max(); p=np.linspace(*pan,n); i=int((t-d*pk)*SR); 
    if i<0: y=y[-i:];p=p[-i:];i=0
    F.b[0,i:i+len(y)]+=y*g*np.cos((p+1)*np.pi/4); F.b[1,i:i+len(y)]+=y*g*np.sin((p+1)*np.pi/4)
def thud(t,g=.8,f=58,d=.45,click=.3): 
    x=sweep(f*2.6,f,d,.35)*env(int(d*SR),.002,d*.33); x+=click*lp(noise(len(x)),2400)*env(len(x),.001,.018); F.add(np.tanh(1.7*x),t,g)
def pop(t,g=.3,f=420,pan=0): d=.12; F.add(sweep(f*.55,f*1.5,d,.5)*env(int(d*SR),.003,.035),t,g,pan)
def drip(t,g=.25,f=900,pan=0): d=.22; F.add(sweep(f*.8,f*2.1,d,.55)*env(int(d*SR),.003,.05),t,g,pan)
def splash(t,g=.6,s=1.):
    n=int(1.1*s*SR); x=np.arange(n)/SR; y=bp(noise(n),700,9000)*(np.exp(-x/.07)+.35*np.exp(-x/.33))*.35; F.add(y,t,g); thud(t,g*.55,85,.25,.2)
    for i in range(int(16*s)): drip(t+.06+rg.gamma(2,.17)*s,g*rg.uniform(.10,.32),rg.uniform(600,2200),rg.uniform(-.7,.7))
def gloop(t0,t1,g=.35,rate=11,lo=70,hi=190):
    """viscous pour: low bubbles + soft hiss"""
    t=t0
    while t<t1:
        d=rg.uniform(.07,.17); f=rg.uniform(lo,hi); F.add(sweep(f,f*rg.uniform(1.5,2.4),d,1.4)*np.hanning(int(d*SR)),t,g*rg.uniform(.35,1),rg.uniform(-.3,.3)); t+=rg.exponential(1/rate)
    n=int((t1-t0)*SR); e=np.minimum(1,np.minimum(np.arange(n)/SR/.15,(n-np.arange(n))/SR/.25)); F.add(bp(noise(n),180,1300)*e*(1+.4*np.sin(np.arange(n)/SR*31)),t0,g*.16)
def metal(t,g=.3,f=1900,d=.35,pan=0): x=T(d); y=sum(a*np.sin(2*np.pi*f*r*x+i)*np.exp(-x/(d*k)) for i,(r,a,k) in enumerate(((1,1,.25),(1.48,.6,.2),(2.21,.5,.14),(3.37,.35,.1),(4.6,.2,.06)))); F.add(y+.5*hp(noise(len(x)),3000)*np.exp(-x/.006),t,g*.4,pan)
def crackle(t0,t1,g=.2,rate=40,lo=2500,hi=9000):
    t=t0
    while t<t1: d=rg.uniform(.004,.02); F.add(bp(noise(int(d*SR)+200),lo,hi)*np.exp(-np.arange(int(d*SR)+200)/SR/.004),t,g*rg.uniform(.2,1),rg.uniform(-.8,.8)); t+=rg.exponential(1/rate)
def hum(t0,t1,f,g,det=1.007,cut=900): n=int((t1-t0)*SR); x=np.arange(n)/SR; e=np.minimum(1,np.minimum(x/.5,(x[-1]-x)/.4)); y=lp(ss.sawtooth(2*np.pi*f*x)+ss.sawtooth(2*np.pi*f*det*x),cut)*e*(1+.25*np.sin(2*np.pi*5.5*x)); F.add(y,t0,g)
def stream(t0,t1,g): n=int((t1-t0)*SR); x=np.arange(n)/SR; e=np.minimum(1,np.minimum(x/.6,(x[-1]-x)/.4)); F.add(bp(noise(n),900,5200)*e*(1+.3*np.sin(x*17)*np.sin(x*5.3)),t0,g*.4)
def rain(t0,t1,g):
    n=int((t1-t0)*SR); x=np.arange(n)/SR; F.add(hp(noise(n),2600)*np.minimum(1,np.minimum(x/.8,(x[-1]-x)/.5)),t0,g*.10)
    t=t0
    while t<t1: drip(t,g*rg.uniform(.05,.2),rg.uniform(900,2600),rg.uniform(-.8,.8)); t+=rg.exponential(.11)
def riser(t0,t1,g=.25): n=int((t1-t0)*SR); x=np.linspace(0,1,n); y=np.zeros(n); s=noise(n)
def curtain(t): whoosh(t+.25,.8,.45,120,2600); gloop(t+.05,t+.95,.5,22,55,150); thud(t+.42,.55,48,.5,.1)
def creak(t0,d,f0,f1,g): 
    x=sweep(f0,f1,d); y=np.sign(np.sin(2*np.pi*np.cumsum(28+26*np.linspace(0,1,int(d*SR)))/SR))*.5+.5; F.add(lp(bp(noise(len(x)),200,1600)*y+.4*x,1500)*np.hanning(len(x)),t0,g)

import os,sys
OUT=ROOT
def exp(name,fn,wet=.16,d=1.0,peak=.8):
    global F
    F=Bus(); F.b=np.zeros((2,SR*8)); fn(); b=reverb(F.b,d,wet); a=np.abs(b).max(0); on=np.where(a>a.max()*.004)[0]; b=b[:,max(0,on[0]-200):on[-1]+2000]; n=b.shape[1]; f=int(.02*SR); b[:,-f:]*=np.linspace(1,0,f); b*=peak/np.abs(b).max()
    w=wave.open(f'{OUT}/{name}.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T*32767).astype('<i2').tobytes()); w.close(); print(name,round(n/SR,2))
def shimmer():
    for i,f in enumerate((1174.7,1480,1760,2349,2960)): F.add(np.sin(2*np.pi*f*T(2.))*np.exp(-T(2.)/.55),.1+i*.07,.045,-.6+.3*i)
def drill():
    x=T(.55); F.add(lp(ss.sawtooth(2*np.pi*np.cumsum(90+240*np.sin(np.pi*x/.55)**.7)/SR),2600)*np.hanning(len(x))**.4*(.6+.4*np.sin(2*np.pi*38*x)),.1,.2); metal(.58,.5,1100,.4); thud(.58,.6,70,.3,.6)
def slide(): n=int(1.0*SR); F.add(bp(noise(n),1800,7500)*np.hanning(n)*(1+.6*ss.square(2*np.pi*24*np.arange(n)/SR)),.1,.10); metal(1.1,.45,620,.7); thud(1.1,.6,62,.35,.5)
def roll(): F.add(bp(noise(int(1.15*SR)),150,900)*np.hanning(int(1.15*SR)),.1,.35)
def wind(): n=int(3.2*SR); F.add(bp(noise(n),350,1100)*np.hanning(n)*(1+.5*np.sin(np.arange(n)/SR*4)),.1,.16)
def curt(): whoosh(.45,.8,.45,120,2600); gloop(.25,1.15,.5,22,55,150); thud(.62,.55,48,.5,.1)
def bolts():
    for j in range(8): metal(.1+j*.05,.26,1500+120*j,.22,-.4+.1*j)
def pops():
    for i,t in enumerate((.10,.22,.34,.40,.46,.55,.9,1.0,1.15,1.35,1.6)): pop(t*.85+.1,.28,240+45*i,-.7+.14*i); thud(t*.85+.14,.25,80,.2,.3)
def fall(): F.add(sweep(1500,420,.75,1.5)*np.linspace(0,1,int(.75*SR))**2.5,.05,.1)
def crackopen(): thud(.1,.8,44,.8,.8); crackle(.05,1.35,.7,55,400,3500); thud(.6,.4,60,.3,.8); crackle(1.25,2.4,.3,18,300,2400)
def heater(): hum(.1,3.6,55,.10); hum(.4,3.4,110,.045,1.01,1600); crackle(.7,3.3,.12,22,1500,7000)
G={'sfx':{
'water-drop-fall':fall,'water-splash-crown':lambda:splash(.1,.9,1.25),'water-splash-small':lambda:splash(.1,.45,.75),'water-drip-single':lambda:drip(.1,.3,900),'water-stream':lambda:stream(.05,5,.35),'rain-light':lambda:rain(.05,6,.8),
'whoosh-soft':lambda:whoosh(.6,.8,.5),'whoosh-fast-pan':lambda:whoosh(.4,.55,.55,250,7000,(.8,-.8),.5),'whoosh-air-shimmer':lambda:whoosh(1.0,1.6,.3,2000,11000),
'impact-deep':lambda:thud(.05,.95,52,.55,.5),'impact-soft':lambda:thud(.05,.5,66,.3,.3),'pop-ui':lambda:pop(.05,.3,420),'pops-rising-sequence':pops,
'metal-hit':lambda:metal(.05,.5,1100,.4),'metal-bolts-sequence':bolts,'screw-drill-and-lock':drill,'metal-sheet-slide-lock':slide,'membrane-roll':roll,
'concrete-crack-debris':crackopen,'ice-crackle':lambda:crackle(.05,2.8,.28,45,4000,12000),'cold-wind':wind,'electric-hum-uv':lambda:hum(.05,2.4,98,.07,1.004,2600),'heater-coil-hum':heater,'logo-shimmer':shimmer,
'bitumen-pour':lambda:gloop(.05,3.1,.45,15),'bitumen-squelch':lambda:gloop(.05,.5,.6,24),'bitumen-curtain-transition':curt,'bitumen-stretch-creak':lambda:(creak(.05,.75,130,260,.55),gloop(.05,.8,.4,24,90,240),thud(.1,.45,60,.3,.3)),'bitumen-flex-creak':lambda:creak(.05,1.1,240,120,.35)}}
for g,D in G.items():
    OUT=f'{ROOT}/sfx'; os.makedirs(OUT,exist_ok=True)
    for n,f in D.items(): exp(n,f)

# ---------------- MUSIC 100bpm, D minor -> F/D major
M=Bus(); DR=Bus(); B=.6
mid=lambda m:440*2**((m-69)/12)
def pad(ns,t,d,g,cut=1400):
    n=int((d+1.2)*SR); x=np.arange(n)/SR; e=np.minimum(1,x/.6)*np.minimum(1,np.maximum(0,(d+1.2-x)/1.2)); 
    for i,m in enumerate(ns):
        for det,p in((-.08,-.6),(.07,.6),(0,0)): M.add(lp(ss.sawtooth(2*np.pi*mid(m+det)*x+i),cut)*e,t,g*.09,p)
def pluck(m,t,g,pan=0,d=.5,br=3.):
    x=T(d*2); f=mid(m); y=np.sin(2*np.pi*f*x+br*np.exp(-x/.05)*np.sin(2*np.pi*f*2*x))*np.exp(-x/(d*.45)); M.add(y*np.minimum(1,x/.003),t,g*.15,pan)
def bass(m,t,d,g): x=T(d); f=mid(m); y=np.tanh(1.8*(np.sin(2*np.pi*f*x)+.35*ss.sawtooth(2*np.pi*f*x)))*np.minimum(1,x/.008)*np.minimum(1,(d-x)/.05); M.add(lp(y,520),t,g*.22)
def kick(t,g=.6): DR.add(np.tanh(2*sweep(150,46,.30,.30)*env(int(.30*SR),.001,.11)),t,g*.42)
def hat(t,g,o=False): d=.18 if o else .05; DR.add(hp(noise(int(d*SR)),7500)*np.exp(-T(d)[:int(d*SR)]/(.05 if o else .014)),t,g*.10,.25)
def clap(t,g): x=T(.22); DR.add(bp(noise(len(x)),900,6000)*(np.exp(-x/.05)+.7*np.exp(-np.abs(x-.012)/.004)),t,g*.16,-.1)
def tom(t,m,g): d=.4; DR.add(sweep(mid(m)*1.6,mid(m),d,.4)*env(int(d*SR),.002,.13),t,g*.35)
# intro cold
pad((38,50,57),0,8.2,.9,420); pad((62,65,69),2.4,5.6,.45,900)
for i,(m,t) in enumerate(((74,.6),(81,1.8),(77,3.0),(76,4.2),(74,5.4),(69,6.6),(70,7.2))): pluck(m,t,.55,(-1)**i*.4,1.4,1.2)
for t in np.arange(.8,8,1.2): kick(t,.45); kick(t+.22,.25)
G0=8.4   # groove origin
prog=[(38,(62,65,69)),(34,(58,62,65)),(41,(57,60,65)),(36,(60,64,67))]    # Dm Bb F C, one bar each (2.4s)
bars=int((69.2-G0)/(4*B))+1
for b in range(bars):
    t0=G0+b*4*B; r,ch=prog[b%4]
    if t0>=69.0: break
    lvl=1.; sec=t0
    calm=(8.4<=sec<11.0) or (20.9<=sec<24.4) or (51.2<=sec<53.5) or (61<=sec<64); hot=36.5<=sec<51.5 or 64<=sec<69
    pad(ch,t0,4*B,.55 if not calm else .7,1500 if not calm else 800); pad((r+12,),t0,4*B,.4,500)
    pat=(0,3,6,8,11,14) if hot else (0,6,8,14)
    for k in pat:
        if not calm: bass(r if k not in(6,14) else r+12 if hot else r,t0+k*B/4,B*.62,.95)
    if calm: bass(r,t0,4*B*.95,.55)
    arp=[ch[0]+12,ch[1]+12,ch[2]+12,ch[1]+24,ch[2]+12,ch[1]+12,ch[0]+24,ch[2]+12]
    for k in range(16 if hot else 8): 
        s=B/4 if hot else B/2; pluck(arp[k%8],t0+k*s,(.42 if k%4 else .6)*(.55 if calm else 1),.45*math.sin(k*1.7),.32,2.6)
    for q in range(4):
        if not calm: kick(t0+q*B,.85 if hot or q%2==0 else .45); hat(t0+q*B+B/2,.9,q==3)
        if hot: hat(t0+q*B+B/4,.45); hat(t0+q*B+3*B/4,.5)
        if not calm and q%2: clap(t0+q*B,.8 if hot else .55)
    if b%4==3 and not calm:
        for j,m in enumerate((50,48,45,43)): tom(t0+(3+j/4)*B,m,.6)
# finale: D major lift
for t,d,ch,r in((69.6,3.0,(62,66,69,74),38),(72.6,4.6,(62,66,69,74,78),38)): pad(ch,t,d,.75,2200); bass(r,t,d,.6)
for i,m in enumerate((74,78,81,86,90,86,81,78)): pluck(m,70.6+i*.15,.6,(-1)**i*.5,.9,2)
pluck(86,74.4,.45,0,1.6,1); pluck(90,74.7,.4,.3,1.8,1); kick(69.55,1.); kick(70.6,.9); kick(72.6,1.)
mus=reverb(M.b,2.2,.30)+reverb(DR.b,.8,.10)
# risers of level + fade
t=np.arange(mus.shape[1])/SR; fade=np.minimum(1,t/.3)*np.clip((77.15-t)/1.6,0,1)**1.2; mus*=fade;

os.makedirs(f'{ROOT}/music',exist_ok=True); x=mus[:,:N]; x=x*.8/np.abs(x).max(); w=wave.open(f'{ROOT}/music/industrial-groove-dm.wav','wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((x.T*32767).astype('<i2').tobytes()); w.close()
