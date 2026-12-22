"""موسیقی و افکت‌های موشن عشایر، همه با numpy ساخته می‌شوند (هیچ نمونهٔ آماده‌ای نیست).
build.py <نریشن.wav> <پوشهٔ خروجی>  → sfx/*.wav ، music.wav ، mix.wav"""
import numpy as np,sys,os,json
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.io import wavfile
SR=48000; END=53.6; N0=1.4; rng=np.random.default_rng(3)
n=lambda s:int(round(s*SR)); T=lambda s:np.arange(n(s))/SR
def flt(x,k,f,o=2): f=np.array(f)/(SR/2); return sosfilt(butter(o,f if len(f)>1 else f[0],k,output='sos'),x)
def noise(s): return rng.normal(0,1,n(s))
def env(s,a,r,p=2.): t=T(s); return np.clip(t/a,0,1)**.7*np.clip((s-t)/r,0,1)**p
def norm(x,p=.9): return x/(np.abs(x).max()+1e-9)*p
def sweep(f0,f1,s,c=1.): t=T(s)/s; f=f0*(f1/f0)**(t**c); return np.sin(2*np.pi*np.cumsum(f)/SR)
def bpsweep(s,f0,f1,q=1.2,c=1.):
    """نویز با فیلتر متحرک برای ووش پشمی"""
    x=noise(s); out=np.zeros_like(x); K=14; t=T(s)/s; fc=np.geomspace(min(f0,f1),max(f0,f1),K); pos=np.log((f0*(f1/f0)**(t**c))/fc[0])/np.log(fc[-1]/fc[0])*(K-1)
    for k in range(K): out+=flt(x,'bandpass',[fc[k]/q**.5,min(fc[k]*q**.5,SR*.45)])*np.exp(-((pos-k)/1.1)**2)
    return out
def modal(fr,dec,amp,s): t=T(s); return sum(a*np.exp(-t/d)*np.sin(2*np.pi*f*t+rng.random()*6) for f,d,a in zip(fr,dec,amp))
def pluck(f,s,bright=.5,dec=.996,body=True):
    """سیم زخمه‌ای (سه‌تار/تار) با کارپلوس‌استرانگ"""
    P=SR/f; N=int(P); fr=P-N; b=flt(rng.uniform(-1,1,N+2),'lowpass',[min(.45*SR,2500+9000*bright)],1); m=n(s); y=np.zeros(m+N+2); y[:N+2]=b; a=dec
    # حلقهٔ بلوکی: هر دوره از دورهٔ قبلی با میانگین نرم
    i=N+2
    while i<m:
        L=min(N,m-i); y[i:i+L]=a*((1-fr)*.5*(y[i-N:i-N+L]+y[i-N-1:i-N-1+L])+fr*.5*(y[i-N-1:i-N-1+L]+y[i-N-2:i-N-2+L])); i+=L
    y=y[:m]; 
    if body: y=y+.5*flt(y,'bandpass',[180,420])+.35*flt(y,'bandpass',[900,1700])
    return norm(y*env(s,.001,.12,1),1)
def bell(f,s=1.2,ring=1.): return norm(modal([f,f*2.02,f*2.74,f*4.1,f*5.43],[.35*ring,.22*ring,.16*ring,.08,.05],[1,.6,.55,.3,.2],s)*env(s,.001,.2),1)
def daf(kind='dum'):
    if kind=='dum': s=.7; x=sweep(118,66,s,.35)*np.exp(-T(s)/.16)+.25*flt(noise(s),'lowpass',[900])*np.exp(-T(s)/.02)
    else: s=.35; x=.7*flt(noise(s),'bandpass',[900,3800])*np.exp(-T(s)/.028)+.35*np.sin(2*np.pi*310*T(s))*np.exp(-T(s)/.04)
    r=flt(noise(s),'bandpass',[5200,11000])*np.exp(-T(s)/.07)*.12; return norm(x+r,1)
def verb(x,s=1.6,wet=.25,lp=5200):
    ir=flt(noise(s),'lowpass',[lp])*np.exp(-T(s)/(s/4.5)); ir[:n(.012)]*=np.linspace(0,1,n(.012)); w=fftconvolve(x,ir)[:len(x)+n(s*.6)]; w=w/(np.sqrt((ir**2).sum())+1e-9); o=np.zeros(len(w)); o[:len(x)]=x; return o*(1-wet*.3)+w*wet
# ---------- افکت‌ها: نام → (سیگنال، توضیح) ----------
def make():
    S={}
    def add(k,x,d,p=.9): S[k]=(norm(np.asarray(x),p),d)
    s=.5; add('lamp_on',np.r_[flt(noise(.012),'highpass',[2000]),np.zeros(n(.05)),flt(noise(.01),'highpass',[2500])*.6,np.zeros(n(.04)),(np.sin(2*np.pi*100*T(.9))+.5*np.sin(2*np.pi*200*T(.9))+.18*np.sin(2*np.pi*1600*T(.9)))*env(.9,.02,.75)*.35],'روشن شدن چراغ: دو کلیک و وزوز گرم')
    add('dive_wool',bpsweep(1.15,220,3200,1.5,1.8)*env(1.15,.75,.3,1.4)+.8*sweep(48,120,1.15)*env(1.15,.8,.3),'شیرجه در پشم گلیم')
    k=np.zeros(n(.75)); 
    for i in range(70): a=int(rng.beta(2,2)*n(.68)); q=flt(noise(.02),'bandpass',[1500+3500*rng.random(),8000])*np.exp(-T(.02)/.004); k[a:a+len(q)]+=q*rng.uniform(.3,1)
    add('knots',k,'خش‌خش گره‌خوردن نخ‌ها')
    add('ribbon',bpsweep(.42,700,4200,1.5,.6)*env(.42,.05,.32,1.6)+.25*np.r_[np.zeros(n(.05)),flt(noise(.03),'bandpass',[300,1200])*np.exp(-T(.03)/.008),np.zeros(n(.42)-n(.05)-n(.03))],'باز شدن نوار گلیم')
    add('word_soft',bpsweep(.2,1200,3800,1.6)*env(.2,.03,.16,1.6),'ورود نرم کلمه')
    add('feather',bpsweep(2.3,300,900,1.5)*env(2.3,.5,1.4)*(1+.6*np.sin(2*np.pi*.7*T(2.3))),'پایین آمدن مثل پر')
    s=1.6; add('thud',sweep(95,34,s,.25)*np.exp(-T(s)/.28)+.55*flt(noise(s),'lowpass',[420])*np.exp(-T(s)/.07)+.18*modal([512,831,1290,2110],[.10,.07,.05,.03],[1,.7,.5,.3],s),'فرود محکم دستگاه روی پشم')
    add('ripple',bpsweep(1.3,1400,300,1.5,.7)*env(1.3,.06,1.1,1.7),'موج در پرزها')
    add('hop',sweep(260,520,.16)*env(.16,.02,.1)*.6+flt(noise(.16),'bandpass',[500,2000])*env(.16,.01,.12)*.3,'پریدن گوسفندها')
    add('whoosh',bpsweep(.8,260,2600,1.6,.8)*env(.8,.32,.42,1.6),'ووش حرکت محصول')
    add('panel_open',np.r_[flt(noise(.03),'bandpass',[1800,7000])*np.exp(-T(.03)/.006),bpsweep(.55,350,1900,1.6)*env(.55,.2,.3)*.7,(modal([1450,2380,3720,5210],[.12,.09,.06,.04],[1,.8,.6,.3],.5)+flt(noise(.5),'highpass',[2500])*np.exp(-T(.5)/.01))],'باز شدن پنل و چفت لولا')
    x=np.zeros(n(2.2)); 
    for i,f in enumerate(np.geomspace(520,2090,16)): q=pluck(f,1.2,.9,.992,False)*.5; a=n(.045*i); x[a:a+len(q)]+=q
    add('sun_threads',verb(x,1.6,.5),'کشیده شدن نخ‌های نور خورشید')
    add('power_flow',(sweep(140,880,.75)+.5*sweep(280,1760,.75))*env(.75,.5,.12)*(1+.5*np.sin(2*np.pi*26*T(.75))),'دویدن برق در نخ طلایی')
    x=np.zeros(n(1.)); 
    for i in range(5): q=modal([660*1.122**i,1320*1.122**i],[.09,.05],[1,.4],.3); a=n(.1*i); x[a:a+len(q)]+=q*env(.3,.002,.1)
    add('charge',x,'پر شدن نشانگر باتری')
    add('season',bpsweep(2.6,500,2200,1.5)*env(2.6,.9,1.4,1.4)+0,'عوض شدن فصل زمین')
    add('bag_pop',sweep(150,320,.22)*env(.22,.01,.16)+.4*flt(noise(.22),'bandpass',[400,2600])*env(.22,.01,.17),'باز شدن کیف')
    add('drop_in',sweep(120,60,.5,.4)*np.exp(-T(.5)/.09)+.6*flt(noise(.5),'bandpass',[250,1900])*np.exp(-T(.5)/.06),'افتادن در کیف')
    add('buckle',np.r_[flt(noise(.02),'bandpass',[1500,6000])*np.exp(-T(.02)/.004)*.6,np.zeros(n(.05)),modal([1900,3100,4700],[.02,.015,.01],[1,.8,.6],.12)+flt(noise(.12),'highpass',[1800])*np.exp(-T(.12)/.006)],'کلیک قفل کیف')
    add('wool_wipe',bpsweep(.9,180,900,1.7)*env(.9,.4,.42,1.4),'رد شدن گوسفند از جلوی دوربین')
    add('mule_bell',verb(bell(784,.9,.9),1.0,.22),'زنگ قاطر'); add('cow_bell',verb(.8*bell(523,.5,.5)+.35*flt(noise(.5),'bandpass',[600,1800])*env(.5,.001,.05),.9,.2),'زنگ گاو'); add('sheep_bell',verb(bell(1180,.6,.5),.9,.2),'زنگولهٔ گوسفند')
    add('step',.8*flt(noise(.13),'lowpass',[700])*np.exp(-T(.13)/.028)+.25*flt(noise(.13),'bandpass',[1500,4000])*np.exp(-T(.13)/.018),'قدم روی پشم')
    s=6.; w=flt(noise(s),'bandpass',[160,700])*(1+.7*np.sin(2*np.pi*.23*T(s))+.3*np.sin(2*np.pi*.61*T(s)+1)); add('wind',w*env(s,1.2,1.4,1),'نسیم دشت')
    x=np.zeros(n(5.)); t=T(5.)
    for f,r,p in ((4300,2.9,0),(4720,3.4,.4),(3900,2.3,.9)): x+=np.sin(2*np.pi*f*t)*np.clip(np.sin(2*np.pi*r*t+p),0,1)**3*(.6+.4*np.sin(2*np.pi*28*t))
    add('crickets',x*env(5.,.8,1.,1),'جیرجیرک شب',.5)
    add('tent_light',verb(modal([523,784,1046],[.5,.4,.3],[1,.6,.4],.9)*env(.9,.01,.5),1.4,.45),'روشن شدن چادرهای دور')
    add('sunrise',verb(sum(sweep(f*.94,f,2.2,.4) for f in (130.8,196,261.6,392))*env(2.2,1.5,.5,1.2),1.8,.4),'طلوع لوگو'); 
    add('block',modal([440,900,1500],[.05,.03,.02],[1,.5,.3],.16)+flt(noise(.16),'bandpass',[700,3000])*np.exp(-T(.16)/.012)*.6,'نشستن قطعه‌های لوگو')
    x=np.zeros(n(2.6)); 
    for i,f in enumerate((293.7,440,587.3,880)): q=bell(f,2.2,2.2); a=n(.03*i); x[a:a+len(q)]+=q*(1-.15*i)
    add('final_chime',verb(x,2.2,.4),'پایان'); return S
# ---------- موسیقی: دشتی روی ر، ۶/۸ آرام ----------
def music():
    M=np.zeros((n(END+3),2)); BPM=66.; q=60/BPM/3*1.0   # یک ضرب دولاچنگ
    D=146.83; c=lambda ce:D*2**(ce/1200)
    # شور ر: ر، می‌کرن، فا، سل، لا، سی‌بمل، دو
    SC=[0,140,300,500,700,800,1000]; deg=lambda k:c(SC[k%7]+1200*(k//7))
    def put(x,t,g,pan=0.):
        a=n(max(0,t)); x=x[:max(0,len(M)-a)]; M[a:a+len(x),0]+=x*g*np.sqrt(.5*(1-pan)); M[a:a+len(x),1]+=x*g*np.sqrt(.5*(1+pan))
    from functools import lru_cache
    vp=lru_cache(None)(lambda k,ni:verb(pluck(deg(k),1.5,.3 if ni else .55),1.3,.22)); vd=lru_cache(None)(lambda kd,v:verb(daf(kd),.9,.15))
    lvl=lambda t:np.interp(t,[0,2,3,10.5,14.2,16.5,24.5,27,31.5,36,37.5,39.4,41.6,42.3,43.7,49.9,51.5,54],[.0,.15,.55,.7,.35,.8,1,.9,.95,.6,.25,.5,.75,.5,1,1,.9,.0])
    ph=[[7,9,8,7,4,5],[4,7,6,5,4,3],[3,4,5,7,5,4],[4,2,3,1,0,0],[7,8,9,11,9,8],[9,8,7,5,4,7],[5,4,3,4,2,3],[2,1,3,1,0,0]]
    bar=q*6; nb=int(END/bar)+1
    for b in range(nb):
        t0=2.6+b*bar
        if t0>50.4: break
        p=ph[b%8]; night=36.8<t0<41.8; intro=t0<10.6
        for i,k in enumerate(p):
            t=t0+i*q+rng.normal(0,.006); g=lvl(t)
            if (intro and i%2) or (night and i%3): continue
            put(vp(k,night),t,.20*g*(1.15 if i in(0,3) else .85),-.22+.1*rng.random())
            if i==3 and not night and not intro:   # ریز
                for r in range(3): put(pluck(deg(k),.5,.5),t+q*(.33*r),.07*g,-.1)
        for i,k in ((0,-7),(3,-3)): put(pluck(deg(k+0),2.2,.25,.997),t0+i*q,.22*lvl(t0),.15)
        if not intro and not night and not 13.0<t0<14.3:
            for i,kd in ((0,'dum'),(2,'tak'),(3,'dum'),(4,'tak'),(5,'tak')): put(vd(kd,b%3),t0+i*q,(.30 if kd=='dum' else .11)*lvl(t0)*(1 if i==0 else .75),.05 if kd=='dum' else .25)
    # پد نی‌مانند
    t=np.arange(len(M))/SR; 
    for a,b,ks,g in ((2.2,12.8,(0,4,7),.05),(16.4,27,(0,4,9),.05),(26.8,36.5,(3,7,10),.045),(36,42.6,(0,4,7),.06),(42.2,54,(0,4,7,9),.06)):
        s=b-a; x=sum(np.sin(2*np.pi*np.cumsum(deg(k)*(1+.0025*np.sin(2*np.pi*4.8*T(s)+k)))/SR)+.3*np.sin(2*np.pi*2*deg(k)*T(s)) for k in ks); x=x*env(s,1.4,1.6,1.3)+.25*flt(noise(s),'bandpass',[900,2200])*env(s,1.4,1.6,1.3); put(x,a,g,0)
    # نی: ملودی بلند در کوچ و شب
    for a,L in ((4.0,[(9,1.5),(8,.7),(7,1.6)]),(37.9,[(7,1.2),(8,.6),(7,1.4)]),(43.8,[(9,1.0),(11,1.6),(9,1.4)])):
        for k,s in L:
            f=deg(k); v=1+.006*np.sin(2*np.pi*5.2*T(s))*np.clip(T(s)/.4,0,1); x=np.sin(2*np.pi*np.cumsum(f*v)/SR)+.35*np.sin(4*np.pi*np.cumsum(f*v)/SR)+.12*np.sin(6*np.pi*np.cumsum(f*v)/SR)+.22*flt(noise(s),'bandpass',[f*1.5,f*4]); put(verb(x*env(s,.12,.3,1.2),1.8,.45),a,.055,.1); a+=s*.92
    f=np.clip((END-t)/1.6,0,1)[:,None]**1.3; M=M*f; return M[:n(END)]
# ---------- چیدن افکت‌ها روی زمان ویدیو ----------
def cues():
    C=[('lamp_on',.10,.5),('dive_wool',1.70,.55),('knots',2.12,.45),('wind',2.4,.22),('wind',7.0,.18),('ribbon',3.70,.28),('ribbon',7.05,.28),
     ('feather',11.4,.30),('word_soft',13.2,.4),('whoosh',13.62,.32),('thud',14.23,.95),('ripple',14.28,.45),('whoosh',14.95,.35),('whoosh',16.75,.35),('ribbon',18.0,.28),('whoosh',19.4,.2),('ribbon',21.8,.32),('charge',22.2,.22),
     ('whoosh',22.75,.3),('panel_open',23.85,.55),('ribbon',24.5,.3),('sun_threads',24.42,.42),('power_flow',25.0,.30),('charge',25.55,.34),('lamp_on',25.52,.25),('season',26.9,.35),('whoosh',27.0,.28),('whoosh',27.72,.28),
     ('bag_pop',28.45,.5),('bag_pop',28.75,.45),('ribbon',29.15,.28),('drop_in',29.86,.65),('drop_in',30.04,.6),('buckle',30.42,.5),('buckle',30.62,.45),('wool_wipe',31.1,.55),('ribbon',32.4,.3),('wind',33,.2),('ribbon',36.9,.3),
     ('crickets',37.2,.10),('ribbon',39.2,.3),('lamp_on',39.28,.7),('sunrise',42.2,.36),('ribbon',45.35,.3),('charge',45.4,.18),('ribbon',50.8,.32),('final_chime',50.95,.42)]
    C+=[('hop',14.32+.05*i,.14) for i in range(4)]+[('tent_light',40.0+.10*i,.13) for i in range(14)]+[('block',43.42+.075*i,.24) for i in range(8)]
    C+=[('mule_bell',3.0+.90*i,.10) for i in range(10)]+[('cow_bell',3.5+1.35*i,.10) for i in range(6)]+[('sheep_bell',5.6+.37*i+.1*(i%3),.10) for i in range(16)]+[('mule_bell',31.8+.89*i,.16) for i in range(7)]+[('cow_bell',32.6+1.7*i,.09) for i in range(3)]+[('step',31.9+.223*i,.13) for i in range(25)]
    return C
if __name__=='__main__':
    import librosa
    nar,out=sys.argv[1],sys.argv[2]; os.makedirs(out+'/sfx',exist_ok=True); S=make(); w16=lambda f,x:wavfile.write(f,SR,(np.clip(x,-1,1)*32767).astype(np.int16))
    for k,(x,d) in S.items(): w16(f'{out}/sfx/{k}.wav',x)
    json.dump({k:[d,round(len(x)/SR,2)] for k,(x,d) in S.items()},open(out+'/sfx.json','w'),ensure_ascii=False,indent=1)
    fx=np.zeros((n(END),2))
    for i,(k,t,g) in enumerate(cues()):
        x=S[k][0]; a=n(t); x=x[:max(0,len(fx)-a)]; p={'mule_bell':-.3+.2*(i%4),'cow_bell':.4-.25*(i%4),'sheep_bell':-.5+.25*(i%5),'tent_light':-.6+.1*(i%13),'block':(-.4 if i%2 else .3)}.get(k,0); fx[a:a+len(x),0]+=x*g*np.sqrt(.5*(1-p)); fx[a:a+len(x),1]+=x*g*np.sqrt(.5*(1+p))
    mu=music(); w16(out+'/music.wav',mu/np.abs(mu).max()*.8)
    v,_=librosa.load(nar,sr=SR); v=flt(v,'highpass',[75]); vo=np.zeros(n(END)); a=n(N0); vo[a:a+len(v)]=v[:n(END)-a]
    rms=np.sqrt(np.mean(v[np.abs(v)>.01]**2)); vo*=.15/rms   # بلندی گفتار
    e=np.sqrt(np.maximum(0,fftconvolve(vo**2,np.ones(n(.12))/n(.12),'same'))); duck=1-.62*np.clip(e/.05,0,1); duck=fftconvolve(duck,np.hanning(n(.35))/np.hanning(n(.35)).sum(),'same')[:,None]
    mu=mu/np.sqrt(np.mean(mu**2))*.075; mix=np.stack([vo,vo],1)*1.0+mu*duck*1.25+fx*.42*(.55+.45*duck)
    pk=np.abs(mix).max(); mix=np.tanh(mix*1.05)/np.tanh(1.05) if pk>.95 else mix; mix*=.93/np.abs(mix).max(); w16(out+'/mix.wav',mix); print('peak',pk,'voice/music dB',20*np.log10(.15/np.sqrt(np.mean((mu*duck*1.25)**2))))
