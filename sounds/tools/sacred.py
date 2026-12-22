"""سازهای ایرانی و افکت‌های نورانی، همه با کد: زهی، کر، سنتور، نی، دف و ۱۴ افکت.
python3 sacred.py <نام>  →  <نام>.wav   (بی‌نام: همه)"""
import numpy as np,subprocess,sys,json,os
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000;DUR=98.8;N=int(DUR*SR);rng=np.random.default_rng(13)
def filt(a,k,f,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),a,axis=0)
t_=lambda d:np.arange(int(d*SR))/SR
nz=lambda d:rng.normal(size=int(d*SR))
def pan(m,p=0.):return np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1)*1.2
def put(B,a,t,g=1.):
    i=int(t*SR);j=max(0,-i);i=max(0,i);n=min(len(a)-j,len(B)-i)
    if n>0:B[i:i+n]+=a[j:j+n]*g
hz=lambda m:440*2**((m-69)/12)
def ir(d=3.2,lo=250,hi=5200):
    t=t_(d);x=np.stack([nz(d),nz(d)],-1)*np.exp(-t*2.1)[:,None]*np.clip(t/.012,0,1)[:,None];x=filt(filt(x,'lowpass',hi),'highpass',lo);return x/np.sqrt((x**2).sum(0))
IR=ir()
def rev(a,w=.3,d=1.):
    if a.ndim==1:a=pan(a)
    w_=np.stack([fftconvolve(a[:,k],IR[:,k]) for k in(0,1)],-1);o=np.zeros_like(w_);o[:len(a)]=a*d;return o+w_*w
def norm(a,pk=.89):return a/max(1e-9,np.abs(a).max())*pk
# ---- سازها
def saw(f,t,ph=0,k=18):
    s=0
    for h in range(1,k):
        if h*f.max()>9000:break
        s=s+np.sin(2*np.pi*h*np.cumsum(f)/SR+ph*h)/h
    return s
def strings(notes,d,br=1300,at=1.3,rl=1.8):
    t=t_(d+rl);o=np.zeros((len(t),2));e=np.clip(t/at,0,1)**1.5*np.clip((d+rl-t)/rl,0,1)**1.4
    for n in notes:
        for j,dt in enumerate((-.09,-.03,.04,.10)):
            f=hz(n+dt)*(1+.0022*np.sin(2*np.pi*(4.6+.3*j)*t+j*2)*np.clip(t-.6,0,1));o+=pan(saw(f,t,rng.uniform(0,6),14),(-.75,-.25,.3,.8)[j])/len(notes)
    return filt(filt(o,'lowpass',br),'highpass',90)*e[:,None]*.32
def choir(notes,d,at=1.6,rl=2.2):
    t=t_(d+rl);o=0
    for n in notes:
        for j in range(3):
            f=hz(n+(-.08,0,.07)[j])*(1+.004*np.sin(2*np.pi*(5+.4*j)*t+j));s=saw(f,t,j,22)+.04*rng.normal(size=len(t));o=o+pan(sum(filt(s,'bandpass',[a*.9,a*1.1])*g for a,g in((680,1.),(1120,.55),(2650,.22))),(-.6,.1,.6)[j])/len(notes)
    return o*(np.clip(t/at,0,1)**1.6*np.clip((d+rl-t)/rl,0,1)**1.5)[:,None]*.6
def bass(n,d,rl=1.2):
    t=t_(d+rl);f=hz(n)*np.ones_like(t);return pan(filt(saw(f,t,0,9)+.8*np.sin(2*np.pi*hz(n)*t),'lowpass',320)*np.clip(t/.35,0,1)*np.clip((d+rl-t)/rl,0,1))*.35
def santur(n,v=1.,p=0.,d=3.):
    t=t_(d);f=hz(n);o=0
    for dt in(-.035,.02,.045):
        for h in range(1,11):
            fh=f*2**(dt/12)*h*np.sqrt(1+.00035*h*h)
            if fh<11000:o=o+np.sin(2*np.pi*fh*t+rng.uniform(0,6))*np.exp(-t*(1.5+.75*h+f/700))/h**1.15
    o=o/3+filt(nz(d),'bandpass',[1800,6500])*np.exp(-t*180)*.5;return pan(o*np.clip(t/.0015,0,1)*v,p)*.3
def ney(mel,v=1.):
    """mel: [(نت، شروع، طول)] با لغزش بین نت‌ها"""
    d=mel[-1][1]+mel[-1][2]+.5;t=t_(d);m=np.full(len(t),float(mel[0][0]));e=np.zeros(len(t))
    for n,s,l in mel:
        i=int(s*SR);m[i:]=n;a=np.clip((t-s)/.11,0,1)*np.clip((s+l-t)/.16,0,1);e=np.maximum(e,a*(.75+.25*np.sin(np.pi*np.clip((t-s)/l,0,1))))
    k=int(.055*SR);m=np.convolve(np.pad(m,(k,0),'edge'),np.ones(k)/k,'same')[k:]
    vib=np.zeros(len(t))
    for n,s,l in mel:vib=np.maximum(vib,np.clip((t-s-.35)/.5,0,1)*(t<s+l+.1))
    f=hz(m+.20*vib*np.sin(2*np.pi*5.1*t));ph=2*np.pi*np.cumsum(f)/SR
    br=filt(rng.normal(size=len(t)),'bandpass',[700,5200])
    o=(np.sin(ph)+.42*np.sin(2*ph+.3)+.20*np.sin(3*ph)+.07*np.sin(4*ph))*e+br*e*(.16+.10*(1-vib))
    return pan(filt(o,'highpass',220),-.12)*v*.3
def daf(k='d',v=1.):
    if k=='d':
        t=t_(1.1);a=np.sin(2*np.pi*np.cumsum(74*(1+.5*np.exp(-t*30)))/SR)*np.exp(-t*6)+.4*np.sin(2*np.pi*131*t)*np.exp(-t*11)+filt(nz(1.1),'lowpass',900)*np.exp(-t*45)*.6
        j=filt(nz(1.1),'bandpass',[5200,11000])*np.exp(-t*13)*.10
    else:
        t=t_(.5);a=np.sin(2*np.pi*290*t)*np.exp(-t*34)*.4+filt(nz(.5),'bandpass',[900,4200])*np.exp(-t*50)*.55;j=filt(nz(.5),'bandpass',[5200,11500])*np.exp(-t*17)*.16
    return pan(a+j,.1)*v*.55
# ---- افکت‌ها
def whoosh(d=1.,pk=.5,lo=250,hi=3200,p0=-.7,p1=.7):
    t=t_(d)/d;e=np.where(t<pk,(t/pk)**2.2,((1-t)/(1-pk))**1.8);m=(filt(nz(d),'bandpass',[lo,hi])+.6*filt(nz(d),'bandpass',[lo*2.2,hi*1.8])*np.clip(t/pk,0,1))*e;p=(p0+(p1-p0)*t+1)*np.pi/4;return np.stack([m*np.cos(p),m*np.sin(p)],-1)
def star_birth():
    d=4.;t=t_(d);o=np.zeros((len(t),2))
    for i,n in enumerate((86,90,93,98,102,105)):put(o,pan(np.sin(2*np.pi*hz(n)*t)*np.exp(-t*(1.3+.25*i)),rng.uniform(-.7,.7)),.05*i,.5/(1+.3*i))
    put(o,pan(filt(nz(d),'highpass',5000)*np.exp(-t*5)*.25),0);return rev(o,.6)
def shimmer(d=2.6,up=True,n=26,lo=84,hi=108):
    o=np.zeros((int((d+1.5)*SR),2));sc=[0,2,4,7,9]
    for i in range(n):
        u=i/(n-1);m=lo+(hi-lo)*(u if up else 1-u);m=int(m)//12*12+sc[np.argmin([abs(int(m)%12-s) for s in sc])];t=t_(1.4);put(o,pan(np.sin(2*np.pi*hz(m)*t)*np.exp(-t*6)*np.clip(t/.004,0,1),rng.uniform(-.8,.8)),u**1.15*d+rng.uniform(0,.03),.35*(.5+.5*u))
    return rev(o,.5)
def light_ping(n=84):
    t=t_(2.6);o=sum(np.sin(2*np.pi*hz(n)*r*t+rng.uniform(0,6))*np.exp(-t*(1.8+k*1.1))/(1+k*.8) for k,r in enumerate((1,2.0,2.76,5.4)))
    sw=whoosh(.5,.8,900,6000,0,0);o=pan(o*np.clip(t/.01,0,1)*.4);x=np.zeros((len(o)+int(.4*SR),2));put(x,sw,0,.35);put(x,o,.4);return rev(x,.45)
def paper_sweep(d=1.2):
    t=t_(d);g=np.abs(filt(nz(d),'lowpass',38));g/=g.max();m=filt(nz(d),'bandpass',[1500,8500])*g**1.3*np.sin(np.pi*np.clip(t/d,0,1))**1.2;return pan(m,0)*1.4+whoosh(d,.45,200,1500,-.8,.8)*.55
def stone_crack(d=1.5):
    o=np.zeros((int(d*SR),2));t=t_(d);put(o,pan(filt(np.cumsum(nz(d))*.02,'bandpass',[38,190])*np.clip(t/.25,0,1)*np.exp(-t*.9)),0,2.2)
    for k in range(70):
        s=rng.power(1.5)*(d-.15);l=rng.uniform(.01,.07);x=t_(l);put(o,pan(filt(rng.normal(size=len(x)),'bandpass',[rng.uniform(300,1200),rng.uniform(2500,7500)])*np.exp(-x/l*5),rng.uniform(-.7,.7)),s,rng.uniform(.15,.9))
    return rev(o,.18)
def sacred_open(d=5.5):
    t=t_(d);b=np.tanh(1.6*np.sin(2*np.pi*np.cumsum(46*(1+.9*np.exp(-t*12)))/SR)*np.exp(-t*1.5));o=pan(b*.9);put(o,pan(filt(nz(d),'lowpass',700)*np.exp(-t*7)),0,.9)
    x=t_(d);
    for n in(62,69,74,78,81,86):put(o,choir([n],d-2.6,.05,2.4),0,.32)
    put(o,shimmer(1.6),.05,.7);return rev(o,.45)
def block_set(k=0):
    t=t_(.6);f=92+k*9;return rev(pan(np.sin(2*np.pi*np.cumsum(f*(1+.8*np.exp(-t*55)))/SR)*np.exp(-t*13)+filt(nz(.6),'bandpass',[350,2600])*np.exp(-t*55)*.8,(-1)**k*.2),.25)
def riser(d=4.):
    t=t_(d)/d;m=filt(nz(d),'bandpass',[400,5200])*t**3*.5;s=sum(np.sin(2*np.pi*np.cumsum(hz(n)*(1+.02*t**2))/SR+n) for n in(62,69,74))*t**2.2*.16;return pan(m+s)
def wings(d=2.2):
    t=t_(d);o=np.zeros((len(t),2))
    for i,s in enumerate((0,.33,.68,1.05)):put(o,whoosh(.62,.35,160,1700,(-1)**i*.7,(-1)**i*-.2),s,1-.16*i)
    fe=filt(nz(d),'bandpass',[2500,8000])*np.abs(filt(nz(d),'lowpass',24))*np.exp(-t*1.1);put(o,pan(fe/np.abs(fe).max()*.35),0);return rev(o,.25)
def compass(d=4.6):
    o=np.zeros((int((d+2)*SR),2));u=0
    while u<d:
        x=t_(.09);put(o,pan(np.sin(2*np.pi*2350*x)*np.exp(-x*85)+.5*np.sin(2*np.pi*3710*x)*np.exp(-x*110),rng.uniform(-.3,.3)),u,.55*np.exp(-u*.45)+.08);u+=.085*(1+u*.75)
    return rev(o,.22)
def lock_chime():
    t=t_(3.4);o=np.zeros((len(t),2))
    for i,n in enumerate((74,81,86,90)):put(o,pan(sum(np.sin(2*np.pi*hz(n)*r*t)*np.exp(-t*(1.4+j))/(1+j) for j,r in enumerate((1,2.01,3.02))),(-.5,.5,-.2,.3)[i]),i*.07,.4)
    return rev(o,.5)
def light_wave(d=3.2):
    t=t_(d)/d;return rev(whoosh(d,.3,120,1100,-.2,.2)*.9+pan(sum(np.sin(2*np.pi*hz(n)*t*d+n) for n in(50,57,62,66))*np.sin(np.pi*np.clip(t,0,1))**2*.12),.3)
def reverse_bloom(d=1.6):return rev(pan(sum(np.sin(2*np.pi*hz(n)*t_(d))*np.exp(-t_(d)*2.4) for n in(74,78,81,86))*.3),.8)[:int(d*2*SR)][::-1]
SFX=dict(**{'star-birth':star_birth,'shimmer-rise':shimmer,'light-ping':light_ping,'paper-sweep':paper_sweep,'stone-crack':stone_crack,'sacred-open':sacred_open,'stone-block-set':block_set,'soft-riser':riser,'wings-embrace':wings,'compass-spin':compass,'lock-chime':lock_chime,'light-wave':light_wave,'reverse-bloom':reverse_bloom,'arch-whoosh':lambda:rev(whoosh(1.5,.55,180,2400,-.3,.3),.25)})
if __name__=='__main__':
    for k in sys.argv[1:] or SFX:wavfile.write(k+'.wav',SR,(norm(SFX[k]())*32767).astype(np.int16));print(k)
