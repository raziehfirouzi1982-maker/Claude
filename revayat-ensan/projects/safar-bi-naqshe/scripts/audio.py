import json,subprocess,numpy as np
from scipy.signal import butter,sosfilt
SR=48000
d=json.load(open('/root/motion/src/data.json'))
END=d['end']; N=int(END*SR)+SR
nar=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','/root/motion/public/narration.mp3','-af','pan=mono|c0=0.5*c0+0.5*c1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(np.float64)
out=np.zeros(N); sfx=np.zeros(N)
def fade(x,fi,fo):
    x=x.copy(); a=int(fi*SR); b=int(fo*SR)
    if a: x[:a]*=np.linspace(0,1,a)
    if b: x[-b:]*=np.linspace(1,0,b)
    return x
for s in d['segs']:
    x=fade(nar[int(s['a']*SR):int(s['b']*SR)],0.03,0.06); i=int(s['at']*SR); out[i:i+len(x)]+=x
rng=np.random.default_rng(3)
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],btype='band',fs=SR,output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f,btype='low',fs=SR,output='sos'),x)
def env(n,peak,att=4,dec=3):
    t=np.linspace(0,1,n); e=np.where(t<peak,(t/peak)**att*0+np.sin(np.pi/2*t/peak)**2,np.exp(-dec*(t-peak)/(1-peak))*np.cos(np.pi/2*(t-peak)/(1-peak))**0.5); return e
def swoosh(dur,peak=0.55,lo=700,hi=5000,gain=0.25):
    n=int(dur*SR); x=rng.standard_normal(n)
    # moving band: split into two bands crossfaded
    a=bp(x,lo,hi); b=bp(x,lo*2,hi*1.4); t=np.linspace(0,1,n)
    y=a*(1-t)+b*t
    return y*env(n,peak)*gain
def crackle(dur,count,gain=0.18):
    n=int(dur*SR); y=np.zeros(n)
    for _ in range(count):
        p=rng.integers(0,n-800); L=rng.integers(150,600); y[p:p+L]+=bp(rng.standard_normal(L),2000,9000)*np.exp(-np.linspace(0,6,L))*rng.uniform(0.4,1)
    return y*gain
def thump(f=80,dur=0.35,gain=0.5):
    n=int(dur*SR); t=np.arange(n)/SR
    y=np.sin(2*np.pi*f*t*(1-0.25*t/dur))*np.exp(-t*14)
    y+=lp(rng.standard_normal(n),900)*np.exp(-t*30)*0.5
    return y*gain
def add(buf,y,t,g=1.0):
    i=int(t*SR); 
    if i<0: y=y[-i:]; i=0
    m=min(len(y),len(buf)-i); buf[i:i+m]+=y[:m]*g
for tr in d['turns']:
    s,dd=tr['s'],tr['d']
    if tr['kind']=='page':
        add(sfx,crackle(0.35,7),s+0.02)
        add(sfx,swoosh(dd*0.95,0.6,600,4500,0.22),s+0.08)
        add(sfx,thump(140,0.18,0.10)+np.pad(crackle(0.12,3,0.08),(0,int(0.06*SR))) [:int(0.18*SR)],s+dd*0.97)
    elif tr['kind']=='cover':
        add(sfx,crackle(0.3,5,0.12),s)
        add(sfx,swoosh(dd,0.55,300,2500,0.28),s+0.05)
        add(sfx,thump(70,0.45,0.42),s+dd*0.98)
    else:
        add(sfx,swoosh(dd*0.9,0.6,250,2200,0.3),s+0.1)
        add(sfx,thump(62,0.6,0.7),s+dd*0.99)
        # logo chime
        cs=s+dd+0.35; n=int(3.6*SR); t=np.arange(n)/SR; y=np.zeros(n)
        for k,(f,a) in enumerate([(587.3,1),(880,0.7),(1174.7,0.5),(1760,0.25),(2349,0.15)]):
            dt=k*0.07; tt=np.clip(t-dt,0,None)
            y+=a*np.sin(2*np.pi*f*tt+0.3*np.sin(2*np.pi*5*tt))*np.exp(-tt*(1.3+k*0.4))*(t>=dt)*np.minimum(1,tt*200)
        y+=0.25*bp(rng.standard_normal(n),5000,11000)*np.exp(-t*3)*np.minimum(1,t*30)
        # simple reverb
        r=y.copy()
        for dl,g in [(0.043,0.35),(0.071,0.3),(0.113,0.25),(0.167,0.2)]:
            k=int(dl*SR); r[k:]+=y[:-k]*g
        add(sfx,r*0.09,cs)
# ambient pad
t=np.arange(N)/SR; pad=np.zeros(N)
chords=[(146.83,220.0,293.66,329.63),(130.81,196.0,261.63,329.63)]
for k,f in enumerate(chords[0]):
    for det in (-0.6,0.6):
        ph=2*np.pi*(f+det)*t
        pad+=(np.sin(ph)+0.3*np.sin(2*ph)+0.12*np.sin(3*ph))*(0.6+0.4*np.sin(2*np.pi*0.07*t+k))
pad=lp(pad,1400,2); pad/=np.abs(pad).max()
padenv=np.clip(t/3.0,0,1)*np.clip((END+0.5-t)/3.5,0,1)
pad*=padenv*10**(-31/20)
# duck pad lightly under voice
voice_env=np.sqrt(lp(out**2,4,1).clip(0)); duck=1-0.35*np.clip(voice_env/0.05,0,1)
mix=out+sfx*0.9+pad*duck
# final tail fade
mix*=np.clip((END+0.9-t)/0.9,0,1)
print('nar',20*np.log10(np.abs(out).max()),'sfx',20*np.log10(np.abs(sfx).max()),'pad',20*np.log10(np.abs(pad).max()))
pk=np.abs(mix).max(); print('peak',20*np.log10(pk))
lim=10**(-1/20)
if pk>lim: mix=np.tanh(mix/lim)*lim
import soundfile as sf
m=mix[:int(END*SR)].astype(np.float32); sf.write('/root/work/out/mix.wav',np.stack([m,m],1),SR)
print('ok',len(mix)/SR)
