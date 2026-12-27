#!/usr/bin/env python3
"""دو بستر موسیقی گرم و امیدوار (ر ماژور / سی مینور) و ۱۴ افکت کتاب، مدرسه، طناب و نخ طلایی؛ همه با کد، بدون نمونهٔ آماده.

استفاده:  python3 sounds/tools/warm_story.py <پوشهٔ خروجی>
نیاز:     numpy، scipy، ffmpeg
سازها: پیانو، سنتور، ماریمبا، زهی، بیس، نی، دف، کیک، کلپ و شیکر. ۹۶ ضرب در دقیقه، هر میزان ۲٫۵ ثانیه.
تابع bar(زمان، آکورد، [لایه‌ها]، شدت) یک میزان می‌سازد و mel(زمان، نت‌ها، ساز) ملودی؛ برای فیلم تازه فقط چیدمان را عوض کن.
ریشه: «کلاس کنکور»، ۲۷ دسامبر ۲۰۲۶.
"""
import numpy as np, sys, os, subprocess, tempfile
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR=48000; N=0; rng=np.random.default_rng(7); BEAT=.625
hz=lambda m:440*2**((m-69)/12)
t_=lambda d:np.arange(int(d*SR))/SR
def filt(x,k,f,o=2):return sosfilt(butter(o,f,k,fs=SR,output='sos'),x,axis=0)
def nz(d):return rng.normal(size=int(d*SR))
def pan(m,p=0.):return np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1)*1.3
def put(B,x,t,g=1.):
    i=int(t*SR)
    if i<0: x=x[-i:]; i=0
    n=min(len(x),len(B)-i)
    if n>0: B[i:i+n]+=x[:n]*g
def ir(d,lo=200,hi=6000):
    t=t_(d); r=np.stack([rng.normal(size=len(t)),rng.normal(size=len(t))],-1)*np.exp(-t*6.2/d)[:,None]; r=filt(filt(r,'highpass',lo),'lowpass',hi); return r/np.sqrt((r**2).sum(0))
IR=ir(2.6); IRs=ir(.7)
def rev(x,w=.3,r=None,tail=2.2):
    r=IR if r is None else r; y=np.zeros((len(x)+int(tail*SR),2)); y[:len(x)]=x; return y+fftconvolve(y,r,axes=0)[:len(y)]*w
C={}
def memo(f):
    def g(*a):
        k=(f.__name__,)+a
        if k not in C: C[k]=f(*a)
        return C[k]
    return g
# ---------- سازها
@memo
def piano(n,d):
    d=max(d,.4); t=t_(d+1.2); f=hz(n); o=0
    for k in range(1,9):
        fk=f*k*np.sqrt(1+.0004*k*k)
        if fk>11000: break
        o=o+np.sin(2*np.pi*fk*t+k)*np.exp(-t*(.9+.55*k+f/900))/k**1.55+.4*np.sin(2*np.pi*fk*1.0012*t)*np.exp(-t*(.7+.5*k))/k**1.7
    e=np.clip(t/.004,0,1)*np.where(t>d,np.exp(-(t-d)*6),1); h=filt(rng.normal(size=len(t)),'bandpass',[300,2400])*np.exp(-t*70)*.12
    return pan((o*e+h)*.32,(n-66)/40)
@memo
def santur(n):
    t=t_(2.6); f=hz(n); o=sum(np.sin(2*np.pi*f*k*(1+dt)*t+k)*np.exp(-t*(1.8+.9*k))/k**.9 for k in range(1,8) for dt in(-.0011,.0013) if f*k<13000)
    return pan(o*np.clip(t/.0015,0,1)*.13+filt(rng.normal(size=len(t)),'highpass',3000)*np.exp(-t*160)*.06,.35*np.sin(n))
@memo
def marimba(n):
    t=t_(1.1); f=hz(n); return pan((np.sin(2*np.pi*f*t)*np.exp(-t*6)+.32*np.sin(2*np.pi*f*3.93*t)*np.exp(-t*18)+.1*np.sin(2*np.pi*f*9.2*t)*np.exp(-t*40))*np.clip(t/.002,0,1)*.5,-.35)
@memo
def strings(n,d,br):
    t=t_(d+1.2); f=hz(n); o=np.zeros((len(t),2))
    for v in range(4):
        vib=1+.0035*np.sin(2*np.pi*(4.6+.3*v)*t+v)*np.clip(t/1.,0,1); ph=2*np.pi*np.cumsum(f*(1+(v-1.5)*.0022)*vib)/SR
        s=sum(np.sin(k*ph+v*k)/k**1.25 for k in range(1,14) if f*k<9000); o+=pan(s,(v-1.5)*.5)
    e=np.clip(t/.55,0,1)**1.3*np.where(t>d,np.exp(-(t-d)*3.2),1); return filt(o*e[:,None],'lowpass',br)*.09
@memo
def bass(n,d):
    t=t_(d+.25); f=hz(n); return pan(np.tanh(1.3*(np.sin(2*np.pi*f*t)+.3*np.sin(4*np.pi*f*t)*np.exp(-t*3)))*np.clip(t/.01,0,1)*np.where(t>d,np.exp(-(t-d)*18),1)*np.exp(-t*.5)*.42)
@memo
def ney(n,d):
    t=t_(d+.35); f=hz(n)*(1+.006*np.sin(2*np.pi*5.1*t)*np.clip((t-.25)/.5,0,1)-.02*np.exp(-t*22)); ph=2*np.pi*np.cumsum(f)/SR; e=np.clip(t/.07,0,1)*np.where(t>d,np.exp(-(t-d)*11),1)
    br=filt(rng.normal(size=len(t)),'bandpass',[1200,5200])*.09; return pan((np.sin(ph)+.36*np.sin(2*ph)+.15*np.sin(3*ph)+br)*e*.24,-.2)
@memo
def daf(k):
    if k=='d': t=t_(1.); a=np.sin(2*np.pi*np.cumsum(76*(1+.5*np.exp(-t*30)))/SR)*np.exp(-t*6.5)+filt(nz(1.),'lowpass',900)*np.exp(-t*45)*.6; j=filt(nz(1.),'bandpass',[5200,11000])*np.exp(-t*13)*.09
    else: t=t_(.4); a=np.sin(2*np.pi*290*t)*np.exp(-t*34)*.35+filt(nz(.4),'bandpass',[900,4200])*np.exp(-t*52)*.5; j=filt(nz(.4),'bandpass',[5200,11500])*np.exp(-t*18)*.15
    return pan(a+j,.12)*.6
@memo
def kick():
    t=t_(.5); return pan(np.sin(2*np.pi*np.cumsum(48*(1+2.4*np.exp(-t*38)))/SR)*np.exp(-t*8.5)+filt(nz(.5),'bandpass',[1500,5000])*np.exp(-t*190)*.12)*.8
@memo
def clap():
    t=t_(.4); m=sum(filt(nz(.4),'bandpass',[900,5200])*np.exp(-np.clip(t-x,0,1)*(120 if x<.02 else 24))*(t>=x) for x in(0,.011,.024)); return np.stack([m,np.roll(m,90)],-1)*.2
@memo
def shaker(i):
    t=t_(.12); return pan(filt(nz(.12),'highpass',6000)*np.sin(np.pi*np.clip(t/.09,0,1))**1.5*.13,.5 if i%2 else -.4)
@memo
def boom():
    t=t_(2.4); return rev(pan(np.tanh(1.5*np.sin(2*np.pi*np.cumsum(44*(1+1.1*np.exp(-t*13)))/SR)*np.exp(-t*2.1))+filt(nz(2.4),'lowpass',600)*np.exp(-t*9)*.7)*.8,.25)
def riser(d):
    t=t_(d)/d; m=filt(nz(d),'bandpass',[500,6500])*t**3*.32; s=sum(np.sin(2*np.pi*np.cumsum(hz(n)*(1+.015*t))/SR+n) for n in(62,69,74,81))*t**2.4*.1; return pan(m+s)
def cym(d=2.6,rv=False):
    t=t_(d); x=np.stack([filt(nz(d),'highpass',4200),filt(nz(d),'highpass',4200)],-1)*(np.exp(-t*2.1))[:,None]*.2; return x[::-1] if rv else x
# ---------- موسیقی: ر ماژور / سی مینور، ۹۶ ضرب، هر میزان ۲٫۵ ثانیه
CH={'D':(38,[62,66,69]),'A':(45,[61,64,69]),'Bm':(47,[62,66,71]),'G':(43,[62,67,71]),'Em':(40,[59,64,67]),'F#':(42,[58,61,66]),'Asus':(45,[62,64,69]),'D/F#':(42,[62,66,69]),'Gm':(43,[58,62,67])}
def tracks(d):
    global P,S_,M_,B_,D_,NY,N
    N=int(d*SR); P,S_,M_,B_,D_,NY=[np.zeros((N+3*SR,2)) for _ in range(6)]
def bar(t,ch,st,v=1.):
    r,c=CH[ch]; b=BEAT
    if 'pad' in st:
        for n in c: put(S_,strings(n,2.5,2600 if 'hi' in st else 1500),t,.62*v)
        if 'hi' in st: put(S_,strings(c[2]+12,2.5,3800),t,.36*v)
        put(S_,strings(r+12 if r<44 else r,2.5,900),t,.6*v)
    if 'bass' in st:
        for x,d in((0,.9),(1.5,.4),(2,.9),(3.5,.4)): put(B_,bass(r if r>=40 else r,d*b),t+x*b,.9*v)
    if 'lowp' in st: put(P,piano(r+12,2.4),t,.62*v)
    if 'arp' in st:
        pt=[c[0],c[2],c[1]+12,c[2],c[0]+12,c[2],c[1]+12,c[2]]
        for i,n in enumerate(pt): put(P,piano(n,.5),t+i*b/2+rng.uniform(0,.006),(.5 if i%4 else .68)*v)
    if 'mar' in st:
        for i,n in enumerate([c[0]+12,c[1]+12,c[2]+12,c[1]+12,c[0]+24,c[2]+12,c[1]+12,c[2]+12]):
            if i in(0,2,3,5,6,7): put(M_,marimba(n),t+i*b/2,(.55 if i%2 else .75)*v)
    if 'daf' in st:
        for x,k,g in((0,'d',1),(1,'t',.6),(1.5,'t',.45),(2,'d',.8),(2.75,'t',.35),(3,'t',.7),(3.5,'t',.5)): put(D_,daf(k),t+x*b,g*v)
    if 'kick' in st:
        for x in(0,2,2.5): put(D_,kick(),t+x*b,.7*v)
    if 'clap' in st:
        for x in(1,3): put(D_,clap(),t+x*b,.9*v)
    if 'shk' in st:
        for i in range(16): put(D_,shaker(i%4),t+i*b/4,(1 if i%4==0 else .55)*v)
def mel(t,notes,ins,g=1.):
    for x,n,d in notes:
        if ins=='s': put(P,santur(n),t+x*BEAT,g*.8)
        elif ins=='n': put(NY,ney(n,d*BEAT*.95),t+x*BEAT,g)
        elif ins=='p': put(P,piano(n,d*BEAT),t+x*BEAT,g)
        else: put(S_,strings(n,d*BEAT,4600),t+x*BEAT,g)
CHAIN=[(0,69,1),(1,74,.5),(1.5,76,.5),(2,78,1.5),(3.5,76,.5),(4,74,1),(5,81,1),(6,78,2)]  # تم «زنجیره»
SAD=[(0,71,1.5),(1.5,69,.5),(2,66,2),(4,67,1.5),(5.5,66,.5),(6,64,2)]
def bed_144():
    tracks(143.77)
    o=0.; bar(0,'D',['pad'],.7); put(P,boom(),.42,.55); mel(1.25,[(0,74,.5),(.5,81,.5),(1,78,.5),(1.5,86,.5)],'s',.8); put(D_,boom(),2.5,.7); bar(2.5,'D',['pad','lowp','hi'],1.); mel(2.5,[(0,81,1),(1,86,1),(2,85,.5),(2.5,81,1.5)],'s',.9); put(D_,cym(1.25,True),4.375,.6)
    o=5.625
    P1=['D','A','Bm','G','D','A','Bm','G','Em','A']
    for i,c in enumerate(P1): bar(o+i*2.5,c,['pad','arp','bass','shk']+(['mar','daf'] if i>=2 else [])+(['kick'] if i>=4 else [])+(['clap'] if i>=6 else []),.8 if i<2 else .9)
    mel(o,CHAIN,'s',.85); mel(o+5,CHAIN[:5],'n',.55); mel(o+10,[(0,78,1),(1,81,1),(2,83,1.5),(3.5,81,.5),(4,78,2),(6,76,2)],'s',.8); mel(o+15,CHAIN,'s',.8); mel(o+20,[(0,79,1),(1,78,1),(2,76,2),(4,76,1),(5,73,1),(6,76,2)],'n',.5)
    o=30.625  # شب و کتاب‌فروشی
    for i,(c,g) in enumerate((('Bm',.8),('G',.75),('Em',.7),('F#',.7),('Bm',.65))): bar(o+i*2.5,c,['pad','lowp'],g)
    mel(o+.625,SAD,'p',.62); mel(o+5.6,SAD,'n',.62); mel(o+10,[(0,71,2),(2,66,3)],'p',.5)
    o=43.75; bar(o,'G',['pad','lowp'],.7); put(D_,riser(2.4),o+.4,.55); g0=o+2.8; put(D_,boom(),g0,.6); put(P,santur(86),g0,.9); put(P,santur(81),g0+.08,.8)
    for i,c in enumerate(('D','A')): bar(46.55+i*2.5,c,['pad','arp','hi','bass'],.9)
    mel(46.55,CHAIN,'n',.75); put(D_,cym(1.2,True),50.7,.6)
    o=51.875
    for i,c in enumerate(('G','D')): bar(o+i*2.5,c,['pad','hi','arp','bass','daf','kick','clap','shk'],1.)
    mel(o,[(0,83,1),(1,81,1),(2,86,2),(4,85,1),(5,86,1),(6,81,2)],'v',.42)
    o=56.875; bar(o,'Bm',['pad'],.55); put(D_,boom(),o+1.6,.75); bar(o+2.5,'G',['pad','lowp','hi'],.8); mel(o+1.6,[(0,74,1),(1,76,1),(2,78,2.5)],'p',.7)
    o=61.875
    P3=['D','G','Em','A','Bm','G','D','A']
    for i,c in enumerate(P3[:7]): bar(o+i*2.5,c,['pad','arp']+(['daf'] if i>=1 else [])+(['bass'] if i>=2 else [])+(['mar','shk'] if i>=3 else [])+(['hi','kick','clap'] if i>=5 else []),.85+.03*i)
    mel(o+2.5,CHAIN,'n',.6); mel(o+7.5,CHAIN[:5],'s',.8); mel(o+13.75,[(0,78,1),(1,81,1),(2,86,2)],'v',.45)
    o=80.; P5=['D','A','Bm','G']*2+['Em','G','A']
    for i,c in enumerate(P5[:11]): bar(o+i*2.5,c,['pad','arp','mar','daf','kick','bass','shk','clap']+(['hi'] if i>=5 else []),.95)
    mel(o,CHAIN,'s',.9); mel(o+5,CHAIN[:5],'n',.6); mel(o+10,CHAIN,'s',.9); mel(o+13.125,[(0,78,1),(1,81,1),(2,86,2),(4,85,1),(5,83,1),(6,81,2)],'v',.5); mel(o+20,[(0,79,1),(1,83,1),(2,81,2),(4,81,1),(5,85,1),(6,88,2)],'v',.45)
    o=106.875+.625
    for i,c in enumerate(('D','G','D/F#','G','A')): bar(o+i*2.5,c,['pad','arp','bass','shk']+(['mar','daf'] if i>=1 else [])+(['kick','clap','hi'] if i>=2 else []),.85+.04*i)
    mel(o,CHAIN[:5],'p',.7); mel(o+5,CHAIN,'s',.85); mel(o+10,[(0,81,1),(1,83,1),(2,85,2)],'v',.45)
    o=120.625
    for i,c in enumerate(('Bm','G')): bar(o+i*2.5,c,['daf','kick','bass','lowp','shk'],1.05)
    for i in range(5): put(D_,kick(),o+i*.625*1.0,.6)
    put(D_,cym(1.,True),o+4.6,.6)
    o=126.25; bar(o,'Asus',['pad'],.65); put(D_,riser(2.3),o+1.1,.8); g1=o+3.4; put(D_,boom(),g1,1.); put(D_,cym(3),g1,.8)
    for n in(62,66,69,74,78): put(S_,strings(n,2.9,4200),g1,.5)
    for i,n in enumerate((74,78,81,86,90)): put(P,santur(n),g1+i*.06,.8)
    put(D_,boom(),126.25+5.3125,.8); put(P,santur(86),126.25+5.3125,.8); put(P,santur(90),126.25+5.375,.7)
    o=133.125
    for i,(c,g) in enumerate((('G',.85),('A',.95))): bar(o+i*2.5,c,['pad','hi','arp','bass']+(['daf','kick'] if i else []),g)
    mel(o,CHAIN,'v',.42); put(D_,riser(1.2),o+3.8,.6)
    w=o+5.0
    for i,(c,nn) in enumerate((('G',(67,71,74,79)),('A',(69,73,76,81)),('D',(62,69,74,78,81,86)))):
        q=w+i*.625; put(D_,boom(),q,.75+.12*i); put(D_,kick(),q,.8); put(B_,bass(CH[c][0],.55 if i<2 else 3.4),q,1.)
        for n in nn: put(S_,strings(n,.62 if i<2 else 3.2,4600),q,.55); put(P,piano(n,.6 if i<2 else 3.6),q,.55)
        put(P,santur(nn[-1]),q,.9)
    put(D_,cym(3.4),w+1.25,.7); mel(w+2.2,[(0,81,.5),(.5,86,.5),(1,90,1.5)],'s',.6)
def bed_97():
    tracks(97.)
    put(D_,boom(),1.02,.55); bar(0,'Bm',['pad','lowp'],.85); put(P,santur(74),.02,.8); put(P,santur(78),.12,.7); put(P,santur(83),.22,.7)
    mel(1.25,[(0,78,1),(1,76,.5),(1.5,74,1.5)],'p',.7); bar(2.5,'G',['pad','lowp'],.75); mel(2.9,[(0,71,1),(1,74,1)],'p',.6); put(D_,boom(),4.70,.6); put(P,piano(47,2.),4.70,.6)
    bar(5.2,'D',['pad','arp','hi'],.95); put(P,santur(81),5.25,.8); put(P,santur(86),5.4,.7); put(P,santur(90),6.05,.8)
    put(D_,boom(),6.98,.5); bar(6.7,'Em',['pad','lowp'],.55); put(D_,boom(),7.64,.8); put(P,piano(40,2.),7.64,.8)
    bar(8.4,'G',['pad','hi'],.8); mel(8.65,CHAIN[:5],'n',.8); bar(10.3,'A',['pad','arp','hi'],.8); put(D_,riser(2.),10.4,.55); put(D_,cym(1.4,True),11.0,.6)
    g=12.36; put(D_,boom(),g,.8); put(D_,cym(2.6),g,.4)
    FULL=['pad','arp','hi','bass','shk','daf','mar']; ANT=['pad','arp','hi','bass','shk','daf','kick','clap']
    for t,c,st,v in ((12.36,'D',FULL[:5],.92),(14.86,'A',FULL,.9),(17.36,'G',['pad','hi','arp','mar'],.85),(19.86,'A',['pad','hi','arp','bass','shk','kick'],.9),(21.9,'D',['pad','hi'],.8),
     (23.4,'Bm',['pad','lowp'],.62),(25.9,'G',['pad','lowp'],.68),(27.6,'A',['pad','hi'],.75),(29.72,'D',['pad','arp','bass','shk'],.8),(32.22,'Bm',['pad','arp','bass','shk'],.8),(34.72,'G',['pad','hi','arp','bass'],.85),(37.22,'A',['pad','hi','arp','shk'],.85),(39.2,'Asus',['pad','hi','arp'],.85),
     (41.15,'D',ANT,.95),(43.3,'D',['mar','shk','bass','lowp'],.85),(45.4,'A',['mar','shk','bass','pad'],.85),(47.35,'Bm',['pad','lowp'],.55),(49.32,'D',ANT,.9),(51.82,'A',['pad','arp','bass','shk','mar'],.85),(54.0,'Bm',['pad','arp','bass','shk'],.8),(55.6,'G',['pad','hi','arp'],.85),(57.9,'A',['pad','hi','arp','shk'],.85),
     (60.1,'D',ANT,1.),(62.6,'G',ANT,.92),(65.1,'A',['pad','hi','arp','bass','shk','daf'],.9),(67.08,'D',['pad','hi','arp','bass'],.85),(69.58,'Bm',['pad','arp','bass','shk'],.8),(71.45,'G',['pad','arp','mar','bass'],.85),(73.68,'A',['pad','arp','mar','hi'],.85),
     (75.75,'Em',['pad','lowp'],.62),(78.35,'D',['mar','lowp'],.6),(80.36,'A',['mar','shk'],.7),(82.6,'F#',['pad','lowp'],.62),(84.75,'G',['pad','hi','arp','bass','daf'],.92),(87.0,'A',['pad','hi','arp','bass','shk'],.92),(89.1,'Asus',['pad','hi','arp'],.85),(90.95,'D',ANT,1.),(93.45,'D',['pad','hi','lowp'],.95),(95.2,'D',['pad'],.7)): bar(t,c,st,v)
    mel(12.36,CHAIN,'s',.9); mel(17.4,[(0,71,1),(1,74,1),(2,78,2)],'p',.55); mel(21.8,[(0,81,.5),(.5,86,1.5)],'s',1.); mel(23.5,SAD[:3],'p',.6); mel(26.9,CHAIN[:5],'n',.85); mel(34.8,CHAIN,'v',.5); mel(41.15,CHAIN[:4],'s',1.); mel(49.35,CHAIN[:6],'s',.7); mel(55.8,CHAIN,'n',.6); mel(60.15,CHAIN,'s',1.); mel(60.15,CHAIN,'v',.6); mel(67.3,CHAIN,'p',.55); mel(75.9,[(0,71,1),(1,74,1),(2,76,1.5)],'p',.75); mel(84.8,CHAIN[:6],'v',.65); mel(90.95,CHAIN[:4],'s',1.)
    for t,v in((21.8,.7),(26.9,.45),(41.15,.95),(49.32,.7),(60.1,.8),(75.75,.4),(84.75,.95),(90.95,1.)): put(D_,boom(),t,v)
    for t in(21.8,41.15,49.32,60.1,84.75,90.95): put(D_,cym(2.6),t,.42)
    for t,d_ in((39.15,2.),(58.6,1.5),(88.9,2.)): put(D_,riser(d_),t,.6)
    for i,t in enumerate((91.85,92.82,93.82)):
        for n in((62,69,74),(64,69,76),(66,74,81))[i]: put(P,santur(n),t,.8); put(P,piano(n-12,2.4),t,.7)
def mixdown(presence,fade):
    cut=lambda x:x[:N]
    m=rev(cut(P),.32)[:N]+rev(cut(S_),.35)[:N]*.9+rev(cut(M_),.2)[:N]*.42+cut(B_)*.62+rev(cut(D_),.14,IRs)[:N]*.62+rev(cut(NY),.5)[:N]*.75
    m=filt(m,'highpass',32); m=m-.28*filt(m,'bandpass',[260,720],1)+presence*filt(m,'highpass',2200,1)+.25*filt(m,'highpass',6000,1)
    m=m/np.sqrt((m**2).mean())*.14; n=int(fade*SR); m[-n:]*=(np.cos(np.linspace(0,np.pi/2,n))**1.2)[:,None]
    from scipy.ndimage import maximum_filter1d,uniform_filter1d
    g=np.minimum(1,.8/np.maximum(maximum_filter1d(np.abs(m).max(1),481),1e-9)); return m*uniform_filter1d(g,481)[:,None]
# ---------- افکت‌های تازه (کدی)
def grains(d,n,lo,hi,dec=60,shape=lambda u:1):
    o=np.zeros((int((d+.2)*SR),2))
    for _ in range(n):
        u=rng.uniform(); l=rng.uniform(.008,.03); x=t_(l+.05); put(o,pan(filt(rng.normal(size=len(x)),'bandpass',[lo,hi])*np.exp(-x*dec),rng.uniform(-.5,.5)),u*d,rng.uniform(.3,1)*shape(u))
    return o
def book_drop():
    t=t_(.8); return rev(pan(np.sin(2*np.pi*np.cumsum(82*(1+1.2*np.exp(-t*45)))/SR)*np.exp(-t*13)+filt(nz(.8),'bandpass',[250,2600])*np.exp(-t*42)*.9+filt(nz(.8),'highpass',3000)*np.exp(-t*24)*.13),.22,IRs)
def book_open():
    d=.75; t=t_(d); o=pan(filt(nz(d),'bandpass',[900,7500])*np.sin(np.pi*np.clip(t/d,0,1))**1.6*(.55+.45*np.sin(2*np.pi*17*t*(1+t))**2)*.5); put(o,book_drop()[:int(.3*SR)],.45,.35); return rev(o,.18,IRs)
def chalk(d=.8):
    t=t_(d); g=np.abs(filt(nz(d),'lowpass',14)); g/=g.max(); x=filt(nz(d),'bandpass',[2200,7000])*(.25+g)*np.clip(t/.03,0,1)*np.clip((d-t)/.05,0,1)*.45; o=pan(x,.2)
    for i in range(3): put(o,pan(filt(nz(.05),'bandpass',[700,3200])*np.exp(-t_(.05)*120)),rng.uniform(0,d-.1),.8)
    return rev(o,.12,IRs)
def pencil(d=1.6):
    t=t_(d); return pan(filt(nz(d),'bandpass',[2600,8000])*np.clip(np.sin(2*np.pi*4.1*t+np.sin(t*7)),0,1)**.7*.2,-.1)
def shutter(d=1.1):
    o=np.zeros((int((d+.9)*SR),2)); u=0
    while u<d:
        x=t_(.09); put(o,pan(sum(np.sin(2*np.pi*f*x+f)*np.exp(-x*70) for f in(410,870,1490))*.3+filt(nz(.09),'bandpass',[1200,6000])*np.exp(-x*85)*.7,-.35+rng.uniform(-.1,.1)),u,.5+.5*u/d); u+=.052*(1.25-.6*u/d)
    t=t_(.8); put(o,pan(np.sin(2*np.pi*np.cumsum(62*(1+.8*np.exp(-t*30)))/SR)*np.exp(-t*9)*1.3+sum(np.sin(2*np.pi*f*t)*np.exp(-t*11) for f in(233,391,677))*.25+filt(nz(.8),'bandpass',[300,4000])*np.exp(-t*30),-.35),d); return rev(o,.25)
def rope_creak(d=1.6):
    t=t_(d); r=22+38*(t/d)**1.5+5*np.sin(t*9); p=(np.cumsum(r)/SR)%1; pulse=np.exp(-p*9); x=filt(pulse*rng.normal(1,.35,len(t)),'bandpass',[280,2400])*np.sin(np.pi*np.clip(t/d,0,1))**.6; return rev(pan(x*.8),.2,IRs)
def rope_twang():
    t=t_(1.8); f=98*(1+.12*np.exp(-t*7)+.012*np.sin(2*np.pi*6*t)*np.exp(-t*2)); ph=2*np.pi*np.cumsum(f)/SR; x=sum(np.sin(k*ph+k)*np.exp(-t*(2.2+.7*k))/k**.8 for k in range(1,12)); return rev(pan(x*.32+filt(nz(1.8),'bandpass',[900,6000])*np.exp(-t*60)*.6),.35)
def tag_flip():
    t=t_(.5); return rev(pan(filt(nz(.5),'bandpass',[600,4500])*np.sin(np.pi*np.clip(t/.3,0,1))**2*.45)+0,.15,IRs)
def shelf_knock(k):
    t=t_(.3); f=[196,220,247,262,294,330][k%6]; return rev(pan(np.sin(2*np.pi*f*t)*np.exp(-t*38)*.7+np.sin(2*np.pi*f*2.7*t)*np.exp(-t*70)*.3+filt(nz(.3),'bandpass',[500,3500])*np.exp(-t*75)*.7,rng.uniform(-.5,.5)),.12,IRs)
def room_snap(k):
    t=t_(.7); f=[110,123,139,147,165][k%5]; return rev(pan(np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*50)))/SR)*np.exp(-t*11)+np.sin(2*np.pi*f*4*t)*np.exp(-t*20)*.25+filt(nz(.7),'bandpass',[700,4200])*np.exp(-t*60)*.7,[-.4,.4,0,-.4,.4][k%5]),.22,IRs)
def step(): t=t_(.16); return pan(filt(nz(.16),'lowpass',900)*np.exp(-t*42)*.8+filt(nz(.16),'bandpass',[1500,5000])*np.exp(-t*65)*.16,rng.uniform(-.2,.4))
def thread_run(d=2.):
    t=t_(d); u=t/d; e=np.sin(np.pi*np.clip(u,0,1))**1.2; o=pan(filt(nz(d),'bandpass',[3200,9500])*e*.05,0)
    for i in range(int(d*9)):
        n=[74,76,78,81,83,86,88,90,93][min(8,int(i/(d*9)*9))]; x=t_(.9); put(o,pan(np.sin(2*np.pi*hz(n)*x)*np.exp(-x*7)*np.clip(x/.003,0,1),.8-1.6*i/(d*9)),i/9,.12)
    return rev(o,.5)
def heart_pop(k): t=t_(.5); n=[81,83,86,88][k%4]; return rev(pan(np.sin(2*np.pi*np.cumsum(hz(n)*(1-.25*np.exp(-t*50)))/SR)*np.exp(-t*12)*np.clip(t/.003,0,1)*.5,.3),.3)
def bell():
    t=t_(1.5); am=.5+.5*np.sign(np.sin(2*np.pi*21*t)); return rev(pan(sum(np.sin(2*np.pi*f*t)*g for f,g in((1180,.5),(2390,.4),(3560,.25),(5210,.12)))*am*np.clip((1.05-t)/.25,0,1)*.25,.4),.25)
NEW=dict([('book-drop-thud',book_drop),('book-open-pages',book_open),('chalk-writing',chalk),('pencil-writing',pencil),('shop-shutter-close',shutter),('rope-creak-tension',rope_creak),('rope-pull-taut-twang',rope_twang),('tag-flip-air',tag_flip),('shelf-book-knock',lambda:shelf_knock(2)),('room-block-snap',lambda:room_snap(1)),('footstep-soft',step),('golden-thread-run',thread_run),('heart-pop-soft',lambda:heart_pop(1)),('school-bell-short',bell)])
def norm(x,pk=.8):return x/max(1e-9,np.abs(x).max())*pk
def save(x,p):
    with tempfile.TemporaryDirectory() as d:
        wavfile.write(d+'/a.wav',SR,(np.clip(x,-1,1)*32767).astype(np.int16))
        subprocess.run(['ffmpeg','-y','-v','error','-i',d+'/a.wav','-b:a','160k',p],check=True)
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    bed_97(); save(mixdown(.7,1.4),out+'/hopeful-story-bed-d-major-96-97s.mp3')
    bed_144(); save(mixdown(.75,1.1),out+'/hopeful-story-bed-d-major-96-144s.mp3')
    for k,f in NEW.items(): save(norm(f(),.82),f'{out}/{k}.mp3')
