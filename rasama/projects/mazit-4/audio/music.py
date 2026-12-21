# Original background track (synthesised): A minor, 100 BPM, built to the video's sections.
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, fftconvolve
SR=48000; DUR=48.0; N=int(SR*DUR)
rng=np.random.default_rng(11)
BPM=100.0; BEAT=60/BPM; BAR=4*BEAT          # 2.4 s per bar -> 20 bars
t=np.arange(N)/SR
def lp(x,f,o=2): return sosfilt(butter(o,f,'low',fs=SR,output='sos'),x,axis=0)
def hp(x,f,o=2): return sosfilt(butter(o,f,'high',fs=SR,output='sos'),x,axis=0)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],'band',fs=SR,output='sos'),x,axis=0)
def hz(m): return 440*2**((m-69)/12)
L=np.zeros(N); R=np.zeros(N)
def add(sig,start,pan=0.0,g=1.0):
    s=int(start*SR); e=min(N,s+len(sig));
    if e<=s: return
    l=np.cos((pan+1)*np.pi/4)*1.414; r=np.sin((pan+1)*np.pi/4)*1.414
    L[s:e]+=sig[:e-s]*g*l; R[s:e]+=sig[:e-s]*g*r
# progression per bar: Am F C G | Am F C G | F G Am Am ... (MIDI roots)
prog=[('Am',[57,60,64]),('F',[53,57,60]),('C',[55,60,64]),('G',[55,59,62])]
def chord_at(b):
    seq=[0,1,2,3, 0,1,2,3, 0,1,2,3, 1,3,0,0, 1,2,3,0]   # 20 bars
    return prog[seq[b%20]]
# section intensity over time (follows the edit)
def inten(x):
    return np.interp(x,[0,2.4,7,16,21.4,24.8,25.8,34.8,36,41.2,42.0,45,48],[0.55,0.7,0.8,0.85,0.9,0.95,1.0,1.0,1.0,1.0,0.6,0.7,0.0])
# ---- pad: detuned saws, soft attack, lowpassed ----
def saw(f,n,ph=0):
    x=(np.arange(n)/SR*f+ph)%1.0; return 2*x-1
for b in range(20):
    st=b*BAR; n=int(BAR*SR*1.15); name,notes=chord_at(b)
    env=np.minimum(1,np.arange(n)/(0.5*SR))*np.minimum(1,(n-np.arange(n))/(0.6*SR))
    sig=np.zeros(n)
    for m in notes+[notes[0]+12]:
        for d in (-0.11,-0.04,0.04,0.11):
            sig+=saw(hz(m)*(1+d/100*3),n,rng.random())*0.07
    cutoff=900+1300*float(inten(st+1))
    sig=lp(sig*env,cutoff,2)
    add(sig,st,-0.35,0.55); add(np.roll(sig,int(0.012*SR)),st,0.35,0.55)
# ---- sub bass ----
for b in range(20):
    st=b*BAR; name,notes=chord_at(b); f=hz(notes[0]-24)
    for off,dur in ((0,1.1*BEAT),(2.5*BEAT,1.4*BEAT)):
        n=int(dur*SR); tt=np.arange(n)/SR
        env=np.minimum(1,tt/0.01)*np.exp(-tt*1.6)
        s=(np.sin(2*np.pi*f*tt)+0.25*np.sin(4*np.pi*f*tt))*env
        if st+off>2.4: add(lp(s,400),st+off,0,0.55)
# ---- pluck arpeggio (8ths) with ping-pong delay ----
arp=np.zeros((N,2))
for b in range(20):
    st=b*BAR; name,notes=chord_at(b); pat=[0,1,2,1,3,1,2,1]
    if st<7.0 or (41.6<st<44): continue
    for k in range(8):
        m=(notes+[notes[0]+12])[pat[k]]+12; f=hz(m); n=int(0.5*SR); tt=np.arange(n)/SR
        env=np.minimum(1,tt/0.003)*np.exp(-tt*9)
        s=(np.sin(2*np.pi*f*tt)+0.3*np.sin(4*np.pi*f*tt)*np.exp(-tt*20))*env*0.16
        add(s,st+k*BEAT/2,(-0.25 if k%2 else 0.25),1.0)
# ---- drums ----
def kick():
    n=int(0.45*SR); tt=np.arange(n)/SR; f=48+90*np.exp(-tt*28); ph=2*np.pi*np.cumsum(f)/SR
    return np.sin(ph)*np.exp(-tt*7)*0.9
def snap():
    n=int(0.25*SR); tt=np.arange(n)/SR; nz=rng.standard_normal(n); return bp(nz,900,5000)*np.exp(-tt*22)*0.35
def hat(open_=False):
    n=int((0.18 if open_ else 0.05)*SR); tt=np.arange(n)/SR; nz=rng.standard_normal(n); return hp(nz,7000)*np.exp(-tt*(18 if open_ else 70))*0.12
K,SN=kick(),snap()
for b in range(20):
    st=b*BAR
    if st<2.4 or st>=41.6: continue
    full = st>=7.0
    for beat in range(4):
        bt=st+beat*BEAT
        if beat in (0,2): add(K,bt,0,0.8 if full else 0.55)
        if full and beat in (1,3): add(SN,bt,0.1,0.8)
        if full:
            add(hat(),bt+BEAT/2,0.3,1.0); add(hat(),bt,0.3,0.6)
    if st>=24.0 and b%2==1: add(hat(True),st+3.5*BEAT,0.3,0.8)
# ---- transitions: reverse-swell into sections + final hit ----
def swell(d):
    n=int(d*SR); tt=np.arange(n)/SR; nz=rng.standard_normal(n); return lp(nz,3000)*(tt/d)**3*0.18
for tt0 in (7.0,16.2,24.8,35.0): add(swell(1.2),tt0-1.2,0,1.0)
# final chord (Am add9) for the logo, long tail
n=int(6*SR); tt=np.arange(n)/SR; fin=np.zeros(n)
for m in (45,57,60,64,71):
    for d in (-0.08,0.08): fin+=saw(hz(m)*(1+d/100*3),n,rng.random())*0.05
fin=lp(fin*np.minimum(1,tt/0.05)*np.exp(-tt*0.45),2200)
add(fin,42.0,0,0.9); add(K*1.1,42.0,0,1.0)
# ---- reverb (synthetic IR) + master envelope ----
irn=int(2.2*SR); ir=rng.standard_normal((irn,2))*np.exp(-np.arange(irn)/SR*2.6)[:,None]; ir=lp(ir,6000)
dry=np.stack([L,R],1)
wet=np.stack([fftconvolve(dry[:,0],ir[:,0])[:N],fftconvolve(dry[:,1],ir[:,1])[:N]],1)
mix=dry+wet*0.06
mix*=inten(t)[:,None]
fade=np.ones(N); fade[:int(0.6*SR)]=np.linspace(0,1,int(0.6*SR)); fade[-int(1.5*SR):]*=np.linspace(1,0,int(1.5*SR))**1.5
mix*=fade[:,None]
mix=mix/np.abs(mix).max()*0.8
wavfile.write('/root/audio/music.wav',SR,mix.astype(np.float32))
print('ok',mix.shape)
