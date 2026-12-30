#!/usr/bin/env python3
"""بستر «آزمایشگاه نرم» (ر ماژور / سی مینور، حدود ۹۶ ضرب، بخش روشن و بخش سایه) و ۱۲ افکت ژل، انبرک، پازل، جارو و سپر؛ همه با کد، بدون نمونهٔ آماده.

استفاده:  python3 sounds/tools/soft_lab.py <پوشهٔ خروجی>      نیاز: numpy، scipy، ffmpeg و warm_story.py کنار همین فایل
چیدمان بسترها در BEDS است: (شروع، پایان، حال، آکوردها، شدت)؛ هر بخش خودش را به میزان‌های مساوی تقسیم می‌کند تا کات و موسیقی یکی شود.
"""
import os,sys; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__))]
import numpy as np, warm_story as w
from warm_story import *
rng=np.random.default_rng(11)
def shade(t,ch,v=1.):
    """بخش سایه: بم، پاورچین"""
    r,c=CH[ch]; b=w.BEAT; put(w.S_,strings(r-12 if r>45 else r,2.6,700),t,.75*v); put(w.S_,strings(c[0],2.6,900),t,.30*v)
    for x,n in((0,r),(1.5,r),(2,r+7 if r<45 else r-5),(3,r),(3.5,r+1)): put(w.B_,bass(n,.28*b),t+x*b,.85*v)
    for x,n in((.5,c[0]),(1,c[1]),(2.5,c[2]),(3.25,c[1]-1)): put(w.M_,marimba(n),t+x*b,.75*v)
    for x in range(8): put(w.D_,shaker(x%4),t+x*b/2,.6*v)
def section(t0,t1,mood,chords,v=1.):
    n=len(chords); L=(t1-t0)/n; w.BEAT=L/4
    for i,c in enumerate(chords):
        t=t0+i*L
        if mood=='shade': shade(t,c,v)
        else: bar(t,c,{'soft':['pad','arp','shk'],'walk':['pad','arp','bass','mar','shk'],'groove':['pad','arp','bass','mar','shk','kick','clap'],'full':['pad','hi','arp','bass','mar','shk','kick','clap','daf'],'hold':['pad','lowp']}[mood],v)
    return L
TH=[(0,78,.5),(.5,81,.5),(1,86,1),(2.5,85,.5),(3,81,1)]; TH2=[(0,79,.5),(.5,83,.5),(1,86,1),(2.5,81,.5),(3,78,1)]
BEDS={'soft-lab-bed-d-major-79s':(78.76,[(0,4.70,'shade',['Bm','F#'],.9),(4.70,12.72,'walk',['D','G','A'],.9),(12.72,18.10,'shade',['Bm','Em'],1),(18.10,40.55,'groove',['G','D','A','Bm','G','D','Em','A','D'],.95),(40.55,45.66,'shade',['Em','F#'],1),(45.66,61.80,'full',['D','G','Bm','A','G','D'],.85),(61.80,66.70,'hold',['Bm','G'],.9),(66.70,72.7,'shade',['Em','F#'],.8),(72.7,74.96,'hold',['Asus'],.8)],74.96),
'soft-lab-bed-d-major-72s':(71.56,[(0,4.5,'shade',['Bm','F#'],.9),(5.56,7.86,'shade',['Bm'],.9),(7.86,12.70,'walk',['G','D'],.9),(12.70,16.80,'shade',['Em','F#'],1),(16.80,21.62,'groove',['D','A'],.95),(21.62,30.90,'shade',['Bm','Em','F#','Bm'],.95),(30.90,37.36,'soft',['G','D','A'],.95),(37.36,46.52,'shade',['Bm','Em','F#','Bm'],1),(46.52,63.06,'full',['D','A','Bm','G','Em','A','D'],.82),(63.06,67.76,'groove',['G','A'],.95)],67.76)}
def fit(secs,cut,end):
    """چیدمان را روی زمان‌های تازه می‌نشاند و تعداد میزان را طوری می‌چیند که ضرب نزدیک ۹۶ تا ۱۰۰ بماند"""
    o=[]
    for (a,b,m,c,v),(t0,t1) in zip(secs,cut): n=max(1,round((t1-t0)/2.45)); n=2 if n==1 and t1-t0>3.0 else n; o.append((t0,t1,m,[c[i%len(c)] for i in range(n)],v))
    return o
CUT90={'a':[0,5.43,15.0,21.43,47.87,53.8,72.9,78.6,84.2,86.85],'b':[0,7.4,10.57,16.77,22.0,28.87,41.27,50.13,62.2,83.33,86.95]}
BEDS['soft-lab-bed-d-major-90s-a']=(89.9,fit(BEDS['soft-lab-bed-d-major-79s'][1],list(zip(CUT90['a'],CUT90['a'][1:])),86.85),86.85)
BEDS['soft-lab-bed-d-major-90s-b']=(89.9,fit(BEDS['soft-lab-bed-d-major-72s'][1],list(zip(CUT90['b'],CUT90['b'][1:])),86.95),86.95)
def bed(k):
    N,secs,end=BEDS[k]; w.tracks(N); 
    for a,b,m,c,v in secs:
        L=section(a,b,m,c,v)
        if m in('walk','groove','full'): 
            for i in range(0,len(c),2): mel(a+i*L,TH if i%4==0 else TH2,'s' if i%4 else 'p',.62)
            put(w.D_,cym(1.0,True),a-1.0,.45)
    w.BEAT=.6; put(w.D_,boom(),end,.55); bar(end,'D',['pad','hi','lowp'],1.); put(w.S_,strings(62,2.2,2400),end+1.2,.5)
    for i,n in enumerate((74,78,81,86)): put(w.P,santur(n),end+.42+.11*i,.8); put(w.P,piano(n-12,2.),end+.42+.11*i,.55)
    return w.mixdown(.8,1.3)
# ---------- افکت‌ها
def gel_wobble(d=.7): # لرزش ژل
    t=t_(d); f=150*(1+.5*np.sin(2*np.pi*9*t)*np.exp(-t*5)); return rev(pan(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*7)*.8+filt(nz(d),'bandpass',[300,1400])*np.exp(-t*12)*(1+np.sin(2*np.pi*18*t))*.35),.16,IRs)
def gel_flop(): # نشستن ژل خیس
    t=t_(.6); return rev(pan(filt(nz(.6),'bandpass',[180,1100])*np.exp(-t*20)*1.4+np.sin(2*np.pi*np.cumsum(120*(1+1.4*np.exp(-t*30)))/SR)*np.exp(-t*15)+filt(nz(.6),'bandpass',[1800,6000])*np.exp(-((t-.03)/.03)**2)*.4),.18,IRs)
def tweezer(): # تیک انبرک
    t=t_(.5); o=np.zeros((int(.75*SR),2)); x=sum(np.sin(2*np.pi*f*t)*np.exp(-t*g) for f,g in((3150,26),(4720,34),(6890,48),(1890,40)))*.22+filt(nz(.5),'highpass',4000)*np.exp(-t*190)*.6; put(o,pan(x,.3),0); put(o,pan(x,.35),.055,.55); return rev(o,.2,IRs)
def tissue_stretch(d=2.4): # کش آمدن نرم
    t=t_(d); r=9+34*(t/d)**2; p=(np.cumsum(r)/SR)%1; x=filt(np.exp(-p*7)*rng.normal(1,.4,len(t)),'bandpass',[240,1700])*np.clip(t/.3,0,1)*np.clip((d-t)/.12,0,1); return rev(pan(x*.8+filt(nz(d),'bandpass',[500,2500])*(t/d)**2*.07),.16,IRs)
def puzzle_click():
    t=t_(.22); return rev(pan(filt(nz(.22),'bandpass',[900,5200])*np.exp(-t*120)+np.sin(2*np.pi*640*t)*np.exp(-t*60)*.6+np.sin(2*np.pi*1480*t)*np.exp(-t*85)*.35),.12,IRs)
def blade_light():
    t=t_(.8); s=np.exp(-((t-.13)/.08)**2); return rev(pan(filt(nz(.8),'bandpass',[3500,11000])*s*.6+sum(np.sin(2*np.pi*f*t)*np.exp(-np.clip(t-.13,0,9)*9)*(t>.1) for f in(2637,3951,5274))*.12,0),.3)
def spring_pop(): # بیرون پریدن
    t=t_(.75); f=210+520*np.clip(t/.10,0,1)**.6+70*np.sin(2*np.pi*13*t)*np.exp(-t*5); return rev(pan(np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*6.5)*.8+filt(nz(.75),'bandpass',[600,3000])*np.exp(-t*60)*.6),.2,IRs)
def slide_down():
    t=t_(.8); f=620*np.exp(-t*1.9)+30*np.sin(2*np.pi*7*t); return rev(pan((np.sin(2*np.pi*np.cumsum(f)/SR)+.3*np.sin(4*np.pi*np.cumsum(f)/SR))*np.clip(t/.03,0,1)*np.clip((.8-t)/.3,0,1)*.5),.25)
def broom(d=.5):
    t=t_(d); g=.55+.45*np.sin(2*np.pi*41*t+3*np.sin(9*t)); return rev(pan(filt(nz(d),'bandpass',[1700,7800])*np.sin(np.pi*t/d)**1.4*g*.7,0),.1,IRs)
def shield_break():
    o=np.zeros((int(2.2*SR),2)); t=t_(.5); put(o,pan(filt(nz(.5),'bandpass',[500,6000])*np.exp(-t*42)*1.2+np.sin(2*np.pi*190*t)*np.exp(-t*24)),0); 
    for i in range(9): x=t_(.2); put(o,pan(filt(nz(.2),'bandpass',[1200,7000])*np.exp(-x*85),rng.uniform(-.6,.6)),.05+.05*i+rng.uniform(0,.03),.6*np.exp(-i*.25))
    return rev(o,.28)
def heavy_fall():
    o=np.zeros((int(1.8*SR),2)); t=t_(1.3); put(o,pan(np.sin(2*np.pi*np.cumsum(58*(1+1.3*np.exp(-t*26)))/SR)*np.exp(-t*5)+filt(nz(1.3),'lowpass',900)*np.exp(-t*16)*1.1,-.2),0); put(o,pan(np.sin(2*np.pi*np.cumsum(70*(1+1.2*np.exp(-t*28)))/SR)*np.exp(-t*7)+filt(nz(1.3),'lowpass',1200)*np.exp(-t*20),.25),.14,.7); return rev(o,.22)
def capsules():
    o=np.zeros((int(1.2*SR),2)); u=0
    for i in range(11): x=t_(.07); f=1500+rng.uniform(-300,500); put(o,pan(np.sin(2*np.pi*f*x)*np.exp(-x*110)*.6+filt(nz(.07),'bandpass',[1500,6500])*np.exp(-x*150),rng.uniform(-.2,.6)),u,.95*np.exp(-i*.13)); u+=.05+.012*i
    return rev(o,.14,IRs)
def foil_set():
    o=np.zeros((int(.9*SR),2)); t=t_(.4); put(o,pan(np.sin(2*np.pi*np.cumsum(92*(1+1.1*np.exp(-t*40)))/SR)*np.exp(-t*17)+filt(nz(.4),'bandpass',[400,3200])*np.exp(-t*50)*.8),0)
    for i in range(16): x=t_(.03); put(o,pan(filt(nz(.03),'bandpass',[3500,11000])*np.exp(-x*160),rng.uniform(-.4,.4)),rng.uniform(0,.22),.4*rng.random())
    return rev(o,.16,IRs)
NEWFX={'gel-wobble':gel_wobble,'gel-flop-wet':gel_flop,'tweezer-tick':tweezer,'tissue-stretch-soft':tissue_stretch,'puzzle-piece-click':puzzle_click,'light-blade-cut':blade_light,'spring-pop-up':spring_pop,'slide-down-disappoint':slide_down,'broom-sweep-stroke':broom,'shield-crack':shield_break,'heavy-halves-fall':heavy_fall,'capsules-rattle':capsules,'foil-pack-set-down':foil_set}
if __name__=='__main__':
    out=sys.argv[1]; os.makedirs(out,exist_ok=True)
    only=sys.argv[2:]
    for k,f in (() if only else NEWFX.items()): save(norm(f(),.82),f'{out}/{k}.mp3')
    for k in only or BEDS: save(bed(k),f'{out}/{k}.mp3')
