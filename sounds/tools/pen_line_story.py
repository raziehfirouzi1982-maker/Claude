#!/usr/bin/env python3
"""بستر «خط قلم» (رنگ اصفهان، پایهٔ ر؛ مضراب شبیه سنتور روی پد گرم) و افکت‌های کف، آسانسور، جمعیت، زیپ، در، پیام و زخم؛ همه با کد، بدون نمونهٔ آماده.

استفاده:  python3 sounds/tools/pen_line_story.py <پوشهٔ خروجی>      نیاز: numpy، scipy و ffmpeg
هر put(...) یک صدا را روی ثانیهٔ خودش می‌گذارد؛ نام فارسی آخرش آن را جدا هم ذخیره می‌کند. زمان‌ها برای «طرح کلی، قسمت ۱: لباسِ ایزوله» است؛ برای کار دیگر جابه‌جایشان کن.
"""
import numpy as np, wave, subprocess
from scipy.signal import butter, sosfilt, fftconvolve, resample_poly, lfilter
SR=48000; END=72.4; N=int(END*SR); rng=np.random.default_rng(11)
def bp(x,a,b,o=2): return sosfilt(butter(o,[a/(SR/2),min(b,23000)/(SR/2)],'band',output='sos'),x)
def lp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'low',output='sos'),x)
def hp(x,f,o=2): return sosfilt(butter(o,f/(SR/2),'high',output='sos'),x)
t_=lambda d:np.arange(int(d*SR))/SR
def env(n,a,r,c=4): t=np.arange(n)/SR; return np.minimum(1,t/max(a,1e-4))*np.exp(-c*np.maximum(0,t-a)/r)
FX=np.zeros((N,2)); MU=np.zeros((N,2)); SENDF=np.zeros((N,2)); SENDM=np.zeros((N,2)); LOG=[]; BANK={}
def put(bus,x,t,g=1,pan=0,send=0,name=None):
    i=int(t*SR); 
    if i<0: x=x[-i:]; i=0
    x=x[:max(0,N-i)]; s=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*g*1.2 if x.ndim==1 else x*g
    bus[i:i+len(s)]+=s
    if send: (SENDF if bus is FX else SENDM)[i:i+len(s)]+=s*send
    if name: LOG.append((round(t,2),name)); BANK.setdefault(name,x)
nz=lambda d:rng.normal(0,1,int(d*SR))
def whoosh(d=.6,f0=300,f1=2600,pk=.45):
    n=int(d*SR); x=nz(d); t=np.linspace(0,1,n); out=np.zeros(n); B=12
    fc=f0*(f1/f0)**np.sin(np.pi*np.clip(t/pk*.5,0,.5)+np.pi*np.clip((t-pk)/(1-pk)*.5,0,.5))
    for k in range(B): 
        c=f0*(f1/f0)**(k/(B-1)); out+=bp(x,c*.8,c*1.25,1)*np.exp(-(np.log(fc/c)/.35)**2)
    return out/np.abs(out).max()*np.sin(np.pi*np.minimum(t/pk*.5,.5+np.maximum(0,(t-pk)/(1-pk)*.5)))**1.6
def thud(f=70,d=.5,click=.3): t=t_(d); x=np.sin(2*np.pi*(f*t+f*1.3*(1-np.exp(-28*t))/28*1.0))*np.exp(-9*t); return x+click*lp(nz(d),1800)*np.exp(-60*t)
def pop(f=520,d=.14): t=t_(d); return np.sin(2*np.pi*(f*t+f*.9*(1-np.exp(-t*40))/40*1.4))*np.exp(-32*t)*np.minimum(1,t*900)
def metal(fs=(820,1370,2110,3050,4480),d=.7,dec=9): t=t_(d); x=sum(np.sin(2*np.pi*f*t+i)*np.exp(-dec*(1+.35*i)*t)/(1+.4*i) for i,f in enumerate(fs)); return x*.4+hp(nz(d),2500)*np.exp(-90*t)*.8+thud(140,d,.2)*.5
def ding(f=1318,d=1.6): t=t_(d); return (np.sin(2*np.pi*f*t)+.45*np.sin(2*np.pi*f*2.01*t)*np.exp(-3*t)+.2*np.sin(2*np.pi*f*3.9*t)*np.exp(-9*t))*np.exp(-3.4*t)*np.minimum(1,t*600)
def step(g=1): d=.16; t=t_(d); return (lp(nz(d),900)*np.exp(-38*t)*.8+np.sin(2*np.pi*85*t)*np.exp(-30*t)*.6+hp(nz(d),2500)*np.exp(-70*t)*.12)*g
def zipp(d=1.15): t=t_(d); r=70+230*t/d; ph=np.cumsum(r)/SR; tr=(np.mod(ph,1)<.22).astype(float); return bp(nz(d)*tr,1800,7500)*np.sin(np.pi*t/d)**.4
def shimmer(d=2.,f=880): t=t_(d); return sum(np.sin(2*np.pi*f*r*t+rng.random()*6)*np.exp(-((t-d*.4)/(d*.28))**2)*(.5+.5*np.sin(2*np.pi*(3+k)*t)) for k,r in enumerate((1,1.5,2,2.52,3,4.02)))/6
def rip(d=.42): t=t_(d); g=(rng.random(int(d*SR/160)+2)>.35).repeat(160)[:len(t)]; return bp(nz(d)*g,900,6500)*np.exp(-5*t)*np.minimum(1,t*200)
def bubbles(d,rate=26):
    x=np.zeros(int(d*SR)+SR//4)
    for _ in range(int(d*rate)): p=pop(rng.uniform(500,2300),.07)*rng.uniform(.15,1); i=int(rng.random()*d*SR); x[i:i+len(p)]+=p
    return x
def squeak(d=.28,f=1500): t=t_(d); return np.sin(2*np.pi*np.cumsum(f+500*np.sin(np.pi*t/d)+40*np.sin(2*np.pi*38*t))/SR)*np.sin(np.pi*t/d)**2
def creak(d=.7): t=t_(d); r=38+50*np.sin(np.pi*t/d); return bp(((np.mod(np.cumsum(r)/SR,1)<.08)*1.)+0*t,350,2600)*np.sin(np.pi*t/d)
# ---- effects on picture
put(FX,whoosh(.45,200,1500,.8),-.10,.35,0,.2,'سوت ورود'); put(FX,thud(92,.45,.5),.30,.85,0,.25,'فرود سطل'); put(FX,thud(120,.3,.3),.52,.25,0,.2)
put(FX,bubbles(3.4,40),2.42,.17,-.2,.2,'حباب کف'); put(FX,hp(nz(3.3),3500)*np.sin(np.pi*np.linspace(0,1,int(3.3*SR)))**.6,2.42,.022,.1,.1,'فیسِ کف')
for q in (3.55,3.95,4.35,4.8,5.2): put(FX,squeak(.24,rng.uniform(1100,1500)),q,.045,.3,.3,'جیر اسفنج')
for t0,p in((5.80,-1),(7.86,-1),(10.36,0),(16.82,0),(20.12,1),(25.76,-1),(34.42,-1),(47.42,-1),(54.46,-1),(57.60,-1),(61.92,-1)):
    w=whoosh(.62,260,2400,.38); q=np.linspace(-p,p,len(w))*.7; put(FX,np.stack([w*np.cos((q+1)*np.pi/4),w*np.sin((q+1)*np.pi/4)],1),t0-.04,.20 if t0 not in(54.46,57.6) else .09,0,.25,'عبور خط')
put(FX,pop(300,.1),7.37,.5,0,.1,'دکمه'); put(FX,ding(1318),7.42,.17,-.15,.5,'زنگ آسانسور')
for t in np.arange(10.7,16.9,.098): put(FX,step(),t+rng.normal(0,.03),rng.uniform(.05,.15),rng.uniform(-.9,.9),.25,'پای جمعیت')
for t in np.arange(10.9,16.9,.60): put(FX,step(),t,.28,0,.2)
put(FX,lp(bp(nz(6.6),180,900),700)*np.sin(np.pi*np.linspace(0,1,int(6.6*SR)))**.5,10.4,.05,0,.3,'همهمه')
put(FX,whoosh(1.7,300,3600,.75),17.75,.22,0,.3,'پیچیدن خط سبز'); put(FX,zipp(1.2),18.55,.20,-.2,.15,'زیپ لباس'); put(FX,shimmer(1.6,740),18.9,.10,0,.6)
put(FX,thud(58,.9,.6),20.84,1.0,-.3,.4,'فرود تقوا'); put(FX,whoosh(.4,200,1400,.7),20.42,.25); put(FX,pop(420,.12),21.2,.5,.4,.3); put(FX,pop(520,.12),21.27,.5,.5,.3); put(FX,whoosh(.6,400,3400,.5),22.12,.25,0,.3)
r=lp(nz(3.6),120,3); put(FX,r/np.abs(r).max()*np.sin(np.pi*np.linspace(0,1,len(r)))**.7,22.5,.42,0,.2,'غرش منطقه')
for i in range(20): put(FX,pop(rng.uniform(140,240),.2),22.6+.075*i,.12,rng.uniform(-.8,.8),.4,'ظهور ویروس')
for t in(22.74,23.42,24.19,24.87,25.63): put(FX,step(),t,.22,0,.3)
for i in range(5): put(FX,whoosh(.26,500,2600,.4),26.45+.2*i,.12,(-1)**i*.5,.2,'دور در پیچیدن')
for t,p,f in((28.44,-.1,1),(28.95,.1,1.18),(29.36,0,.88)): put(FX,metal(tuple(q*f for q in(820,1370,2110,3050,4480))),t,.42,p,.3,'قفل')
put(FX,thud(46,1.2,.8),30.13,1.0,0,.5,'شکستن'); 
for i,t in enumerate((30.62,30.70,30.83,30.95)): put(FX,metal(tuple(q*(1.1+.13*i) for q in(820,1370,2110,3050,4480)),.45,14),t,.16,(-1)**i*.5,.3)
put(FX,creak(.8),30.24,.30,-.2,.3,'لولای در'); put(FX,shimmer(2.2,587),30.3,.20,0,.8,'نور'); put(FX,shimmer(2.0,740),32.0,.14,0,.8)
for t in(31.28,31.68,32.13,32.53): put(FX,step(),t,.30*(1-(t-31)/2.4),0,.3)
for t in(32.87,33.1,33.37,33.55,33.83,34.05,34.33,34.55): put(FX,step(),t,.10+.10*(t-32.9),rng.uniform(-.3,.3),.3)
bz=np.sin(2*np.pi*172*t_(.32))*np.sign(np.sin(2*np.pi*86*t_(.32)))*.5; put(FX,lp(bz,600),34.98,.22,0,.15,'لرزش گوشی'); put(FX,lp(bz,600),35.42,.18,0,.15)
for i,t in enumerate((37.25,37.5,37.75,38.0,38.2,38.35,38.5)): put(FX,pop(380+45*i),t,.36,(-1)**i*.45,.2,'پیام')
for i,t in enumerate((39.48,40.05,40.62,41.12)): put(FX,step(),t,.30*(1-.16*i),.4+.12*i,.35,'رفتن')
put(FX,whoosh(.55,250,1500,.9),44.68,.22,-.4,.2); put(FX,thud(64,.8,.5),45.22,.95,-.4,.3,'فرود خنده')
for i in range(16): put(FX,pop(420+38*i,.12),46.34+.035*i,.22,rng.uniform(-.8,.8),.2,'سرایت')
sw=bp(nz(1.35),1500,6000)*np.sin(np.pi*np.linspace(0,1,int(1.35*SR)))**.6*(.6+.4*np.sin(2*np.pi*9*t_(1.35))); put(FX,sw,48.24,.07,.2,.3,'نوشتن خط'); put(FX,ding(988,1.8),49.55,.11,0,.7,'محکم شدن خط'); put(FX,thud(110,.3,.2),49.55,.35)
for i,t in enumerate((50.0,50.25,49.75,50.1,50.4)): put(FX,thud(150+12*i,.22,.6),t,.34,(-.6,.6,-.2,.3,-.8)[i],.2,'خوردن پیام به زره')
put(FX,whoosh(1.0,300,2400,.5),50.95,.16,0,.3); put(FX,whoosh(1.0,350,3000,.4),51.5,.24,0,.35,'پخش شدن پیام‌ها'); put(FX,shimmer(2.4,587),52.9,.14,0,.8)
put(FX,shimmer(3.,440),54.6,.06,0,.9)
for i in range(7): put(FX,pop(rng.uniform(140,230),.2),58.15+.10*i,.11,rng.uniform(-.8,.8),.4)
put(FX,whoosh(.62,220,1900,.92),59.42,.34,-.55,.25,'هجوم ویروس'); put(FX,rip(.45),60.0,.42,0,.35,'پاره شدن'); put(FX,thud(44,1.3,.5),60.02,1.0,0,.5,'ضربه‌ی زخم')
for t in(63.37,64.33,65.19,66.15,67.01,67.97,68.83): put(FX,step(),t,.10,.8-(t-63.3)*.17,.35)
put(FX,pop(480),64.8,.25,0,.3); put(FX,pop(620),65.42,.25,0,.3,'دکمه‌ی دنبال'); put(FX,hp(nz(.03),1500)*np.exp(-t_(.03)*200),66.6,.5,0,.05,'کلیک'); put(FX,ding(1175,1.4),66.64,.12,0,.6); put(FX,ding(1760,1.4),66.72,.09,0,.6)
# ---- music: santur-like plucks over a warm pad, D Esfahan colour
F=lambda m:440*2**((m-69)/12)
def pluck(m,d=2.6,b=.5):
    f=F(m); o=np.zeros(int(d*SR))
    for dt in(-.6,.5): 
        p=int(round(SR/(f*(1+dt*.0009)))); e=np.zeros(len(o)); ex=lp(rng.uniform(-1,1,p),1500+3800*b,1); e[:p]=ex-ex.mean(); a=np.zeros(p+2); a[0]=1; a[p]=-.5*.9965; a[p+1]=-.5*.9965; o+=lfilter([1],a,e)
    return o/np.abs(o).max()*np.minimum(1,np.arange(len(o))/40)
def pad(ms,d,br=900):
    t=t_(d); x=np.zeros((len(t),2))
    for m in ms:
        for k,dt in enumerate((-.11,.0,.12)):
            f=F(m+dt); s=sum(np.sin(2*np.pi*f*h*t+rng.random()*6+.6*np.sin(2*np.pi*(.11+.03*k)*t))/h**1.7 for h in range(1,7)); x[:,k%2]+=s; x[:,(k+1)%2]+=.45*s
    x=np.stack([lp(x[:,0],br),lp(x[:,1],br)],1); e=np.minimum(1,t/1.4)*np.minimum(1,(d-t)/1.6); return x/np.abs(x).max()*e[:,None]
for t0,d,ms,g,br in((0,7.2,(50,57,62,65),.10,700),(5.6,6.4,(46,53,58,62),.10,700),(10.4,7.4,(43,50,55,58),.12,600),(16.4,5.4,(45,52,57,61),.13,900),(20.2,6.8,(38,50,57,62,65),.15,900),(25.6,5.2,(46,53,58,65),.10,700),(30.0,5.6,(50,57,62,66,69),.17,1500),(34.4,7.2,(43,50,55,58),.10,480),(40.6,3.8,(38,45,50),.13,380),(43.4,4.6,(44,50,53,57),.11,520),(47.3,5.2,(45,52,57,61),.11,900),(51.6,4.2,(50,57,62,66,69),.17,1500),(54.3,4.6,(38,50,57,62,69),.16,1100),(57.6,5.0,(46,50,53,58),.11,600),(61.8,5.6,(43,50,58,62,65),.12,900),(66.2,6.2,(38,50,57,62,66),.15,1200)):
    put(MU,pad(ms,d,br),t0,g*1.9,0,.5)
M=[(.32,74,.5),(1.2,69,.35),(2.45,70,.3),(3.3,69,.3),(4.2,65,.3),(5.2,62,.3),(6.3,65,.3),(7.42,70,.3),(8.3,69,.36),(9.1,67,.36),(9.9,65,.4)]
M+=[(10.86+.305*i,(50,57,62,57,50,58,62,58)[i%8],.26) for i in range(20)]
M+=[(17.35,57,.35),(17.9,61,.35),(18.4,62,.38),(18.72,64,.4),(19.0,65,.42),(19.28,69,.44),(19.55,73,.46),(20.84,74,.62),(20.86,62,.5),(21.7,69,.35),(22.7,50,.4),(23.3,51,.35),(23.9,50,.35),(24.5,49,.35),(25.1,50,.4),(26.4,65,.3),(27.1,64,.3),(27.8,62,.3),(31.06,74,.55),(31.36,78,.45),(31.66,81,.45),(32.0,78,.35),(32.62,74,.5),(33.1,81,.4),(33.6,86,.38)]
M+=[(35.0+.62*i,(43,50,55,50)[i%4],.24) for i in range(9)]+[(41.3,69,.34),(42.1,68,.34),(42.9,65,.4),(43.85,56,.25),(44.5,57,.25),(46.4,56,.4),(48.3,57,.3),(48.75,61,.33),(49.15,64,.36),(49.55,69,.45),(52.05,74,.5),(52.4,78,.42),(52.75,81,.42),(53.6,86,.45),(54.0,81,.35),(55.0,62,.42),(56.0,69,.3),(57.0,74,.34),(58.2,65,.3),(59.0,64,.3),(60.05,50,.6),(60.07,57,.4),(61.2,56,.35),(62.45,62,.4),(63.0,65,.4),(63.9,70,.36),(64.8,69,.36),(65.5,67,.32),(66.64,74,.42),(67.5,69,.34),(68.4,66,.36),(69.6,62,.42),(70.3,69,.36),(70.75,74,.42),(70.78,50,.4)]
for t,m,g in M: put(MU,pluck(m,3.2,.35+g),t,g*.34,rng.uniform(-.35,.35),.55)
hb=lambda:np.concatenate([thud(52,.22,.05),thud(46,.4,.03)*.7])
for t in list(np.arange(11.0,16.7,1.22))+[17.35,18.0]+list(np.arange(40.8,43.6,.95)): put(MU,hb(),t,.42)
def verb(x,d=2.4,pre=.02):
    n=int(d*SR); t=np.arange(n)/SR; o=[]
    for c in(0,1): ir=rng.normal(0,1,n)*np.exp(-6.9*t/d); ir=lp(hp(ir,220,1),5200,1); ir[:int(pre*SR)]=0; ir/=np.sqrt((ir**2).sum()); o.append(fftconvolve(x[:,c],ir)[:N])
    return np.stack(o,1)
FX+=.55*verb(SENDF,1.7); MU+=.8*verb(SENDM,2.8)
# ---- export: every named effect on its own, and the music bed
import os,sys
EN={'سوت ورود': 'whoosh-arrive-short', 'فرود سطل': 'plastic-tub-land', 'حباب کف': 'foam-bubbles-bed', 'فیسِ کف': 'foam-fizz', 'جیر اسفنج': 'sponge-squeak', 'عبور خط': 'pen-line-pass', 'دکمه': 'lift-button-press', 'زنگ آسانسور': 'lift-ding', 'پای جمعیت': 'footstep-crowd-a', 'همهمه': 'crowd-murmur-low', 'پیچیدن خط سبز': 'ribbon-wrap-riser', 'زیپ لباس': 'zipper-close', 'فرود تقوا': 'title-word-land', 'غرش منطقه': 'danger-zone-rumble', 'ظهور ویروس': 'virus-pop-low', 'دور در پیچیدن': 'ribbon-spin-whip', 'قفل': 'door-bolt-lock', 'شکستن': 'chain-break-boom', 'لولای در': 'door-hinge-creak', 'نور': 'light-shimmer-d', 'لرزش گوشی': 'phone-vibrate-short', 'پیام': 'chat-message-pop', 'رفتن': 'footstep-crowd-b', 'فرود خنده': 'emoji-land-thud', 'سرایت': 'contagion-pop', 'نوشتن خط': 'pen-nib-writing', 'محکم شدن خط': 'line-settle-ding', 'خوردن پیام به زره': 'bubble-hit-shield', 'پخش شدن پیام\u200cها': 'bubbles-scatter-whoosh', 'هجوم ویروس': 'virus-rush-whoosh', 'پاره شدن': 'cloth-rip', 'ضربه\u200cی زخم': 'wound-hit-sub', 'دکمه\u200cی دنبال': 'follow-button-pop', 'کلیک': 'mouse-tap-tiny'}
def mp3(p,x): x=x if x.ndim==2 else np.stack([x,x],1); subprocess.run(['ffmpeg','-v','error','-y','-f','s16le','-ar',str(SR),'-ac','2','-i','-','-b:a','160k',p],input=(np.clip(x,-1,1)*32767).astype(np.int16).tobytes(),check=True)
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out+'/sfx',exist_ok=True); os.makedirs(out+'/music',exist_ok=True)
    for n,x in BANK.items(): mp3(f'{out}/sfx/{EN[n]}.mp3',x/np.abs(x).max()*.8)
    mp3(out+'/music/pen-line-bed-d-esfahan-72s.mp3',MU/np.abs(MU).max()*.84)
