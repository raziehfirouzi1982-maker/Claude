#!/usr/bin/env python3
"""بستر «آفتاب و سایه» (فا ماژور، حدود ۱۰۰ ضرب، روشن و مینیمال) و هفت افکت سایه، آفتاب و ساعت آفتابی؛ همه با کد، بدون نمونهٔ آماده.

استفاده:  python3 sounds/tools/sun_shadow_story.py <پوشهٔ خروجی>      نیاز: numpy، scipy، ffmpeg و warm_story.py کنار همین فایل
چیدمان بستر در SECS است: (شروع، پایان، آکوردها، لایه‌ها، شدت)؛ برای فیلم تازه همان را روی کات‌ها بگذار.
"""
import os,sys; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)),os.environ.get('TOOLS','/home/user/claude/sounds/tools')]
import numpy as np, warm_story as w
from warm_story import *
w.hz=lambda m:440*2**((m+3-69)/12)      # ساز‌ها ر ماژور نوشته شده‌اند؛ سه نیم‌پرده بالاتر = فا ماژور
rng=np.random.default_rng(40)
def pluck(n):
    """گیتار نایلونی کوتاه، صدای اصلی این بستر"""
    t=t_(1.5); f=w.hz(n); o=sum(np.sin(2*np.pi*f*k*(1+.0003*k*k)*t+k*.7)*np.exp(-t*(2.6+1.5*k))*abs(np.sin(np.pi*k*.21))/k**.75 for k in range(1,11) if f*k<12000); return pan(o*np.clip(t/.002,0,1)*.40+filt(nz(1.5),'bandpass',[900,3200])*np.exp(-t*130)*.10,.28*np.sin(n*1.7))
PC={}
def pk(n):
    if n not in PC: PC[n]=pluck(n)
    return PC[n]
PAT=[(0,0,1.),(.75,2,.7),(1.5,1,.8),(2,3,.9),(2.75,2,.6),(3.25,1,.6),(3.5,3,.55)]
def guitar(t,ch,v):
    r,c=CH[ch]; cs=[c[0],c[1],c[2],c[0]+12]; put(w.P,pk(r+12 if r<44 else r),t,.8*v)
    for x,i,g in PAT: put(w.P,pk(cs[i]+(12 if x in(.75,2.75) else 0)),t+x*w.BEAT+rng.uniform(0,.007),.85*g*v)
SECS=[(.92,7.78,['D','G','D/F#'],['gtr','shk'],.85),(7.78,14.90,['G','Em','A'],['gtr','bass','shk'],.9),(14.90,19.74,['D','G'],['gtr','bass','mar','shk','kick','clap'],.95),
      (19.74,23.44,['Bm','G'],['gtr','pad','bass'],.95),(23.44,29.98,['D','G','Asus'],['gtr','pad','bass','shk'],.9),(29.98,31.52,['A'],['pad'],.8),
      (31.52,40.70,['D','G','Bm','A'],['gtr','pad','hi','bass','mar','shk','kick','clap','daf'],1.05),(40.70,48.35,['G','D','A'],['gtr','bass','mar','shk','kick'],.92),(48.35,51.32,['Bm'],['pad','lowp'],.8)]
def bed(N=55.3,end=51.32):
    w.tracks(N); put(w.P,pk(50),0,1.); put(w.P,pk(62),.03,.9); put(w.P,pk(66),.06,.8); put(w.P,pk(69),.09,.8); put(w.D_,w.cym(.8,True),.1,.5)
    for a,b,ch,st,v in SECS:
        L=(b-a)/len(ch); w.BEAT=L/4
        for i,c in enumerate(ch):
            w.bar(a+i*L,c,[x for x in st if x!='gtr'],v)
            if 'gtr' in st: guitar(a+i*L,c,v)
        if 'kick' in st: put(w.D_,w.cym(1.,True),a-1.,.4)
    w.BEAT=2.295/4; mel(31.52+2.295,[(0,78,1),(1,81,.5),(1.5,83,1),(2.5,81,.5),(3,78,1)],'s',.55); mel(31.52+6.885,[(0,76,1),(1,78,.5),(1.5,81,2)],'s',.55)
    put(w.D_,w.riser(1.5),30.0,.8); put(w.D_,w.boom(),31.52,.7); put(w.D_,w.boom(),end,.45); w.BEAT=.6; w.bar(end,'D',['pad','hi','lowp'],1.); put(w.S_,strings(62,2.2,2400),end+1.1,.5)
    for i,n in enumerate((62,66,69,74,78,81)): put(w.P,pk(n),end+.05+.10*i,.9); put(w.P,santur(n+12 if i>2 else n),end+.05+.10*i,.45)
    return w.mixdown(.7,1.5)
# ---------- افکت‌ها
def shadow_pass(d=.75):  # سایهٔ بزرگی که از روی صحنه می‌گذرد
    t=t_(d); e=np.sin(np.pi*np.clip(t/d,0,1))**1.6; lo=filt(nz(d),'bandpass',[90,420])*e*1.3; hi=filt(nz(d),'bandpass',[900,3400])*e**2*.22; p=np.linspace(-.7,.7,len(t)); m=lo+hi; return rev(np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1),.18,IRs)
def sun_rewind(d=.9):    # برگشتن آفتاب به عقب
    t=t_(d)/d; f=880*(1-.62*t**1.6); s=sum(np.sin(2*np.pi*np.cumsum(f*k*(1+.01*np.sin(2*np.pi*11*t)))/SR)/k**1.6 for k in(1,2,3)); m=(s*.22+filt(nz(d),'bandpass',[700,5200])*.34*t)*np.sin(np.pi*t**.7)**1.2; return rev(pan(m,-.1),.3)
def leaves_brush(d=1.1): # تکان شاخه و برگ
    t=t_(d); o=np.zeros((len(t),2))
    for i in range(46): u=rng.beta(2,3)*d*.9; x=t_(.07); put(o,pan(filt(nz(.07),'bandpass',[2200+rng.uniform(0,1500),9000])*np.exp(-x*rng.uniform(55,120)),rng.uniform(-.8,.8)),u,rng.uniform(.15,.7))
    return rev(o,.12,IRs)
def shadow_rise(k=0):    # قد کشیدن یک سایه روی دیوار
    d=.55; t=t_(d); n=[62,66,69][k%3]; f=w.hz(n)*(.62+.38*np.clip(t/.20,0,1)**.5); return rev(pan((np.sin(2*np.pi*np.cumsum(f)/SR)+.3*np.sin(4*np.pi*np.cumsum(f)/SR))*np.exp(-t*6.5)*.6+filt(nz(d),'bandpass',[300,1800])*np.exp(-((t-.1)/.07)**2)*.5,-.3+.3*k),.22,IRs)
def sundial_sweep(d=2.): # سی تیک ساعت آفتابی با شتاب و ترمز
    o=np.zeros((int((d+.5)*SR),2)); u=np.linspace(0,1,4000); q=u**3*(u*(6*u-15)+10)
    for i in range(30): tt=np.interp((i+.5)/30,q,u)*d; x=t_(.12); f=w.hz(74+[0,2,4,7,9][i%5]+(12 if i>=20 else 0)); put(o,pan(np.sin(2*np.pi*f*x)*np.exp(-x*46)*.45+filt(nz(.12),'bandpass',[2500,8000])*np.exp(-x*260)*.5,-.6+1.2*i/29),tt,.55+.4*i/29)
    return rev(o,.16,IRs)
def year_arcs(d=1.9):    # پنج کمان پشت هم
    o=np.zeros((int((d+1.2)*SR),2)); u=np.linspace(0,1,4000); q=u**3*(u*(6*u-15)+10); t=t_(d); put(o,pan(filt(nz(d),'bandpass',[400,2400])*np.sin(np.pi*t/d)**2*(.6+.4*np.sin(2*np.pi*np.cumsum(5*30*np.interp(t/d,u[1:],np.diff(q)*4000)/d/30)/SR))*.5),0)
    for i,n in enumerate((62,66,69,74,78)): put(o,marimba(n+12),np.interp((i+1)/5-.02,q,u)*d,.9); put(o,santur(n+12),np.interp((i+1)/5-.02,q,u)*d,.35)
    return rev(o,.2,IRs)
def sun_fill(d=1.):      # پر شدن جای خالی با آفتاب
    t=t_(d); m=sum(np.sin(2*np.pi*w.hz(n)*t+i)*np.clip((t-.05*i)/.12,0,1)*np.exp(-np.clip(t-.05*i,0,9)*3.4) for i,n in enumerate((62,66,69,74,81)))*.2+filt(nz(d),'bandpass',[2500,9000])*np.sin(np.pi*np.clip(t/.5,0,1))**2*.12; return rev(pan(m,.05),.35)
FX={'shadow-pass-soft':shadow_pass,'sun-rewind':sun_rewind,'leaves-brush':leaves_brush,'shadow-rise-a':lambda:shadow_rise(0),'shadow-rise-b':lambda:shadow_rise(1),'shadow-rise-c':lambda:shadow_rise(2),'sundial-sweep-30':sundial_sweep,'five-arcs-sweep':year_arcs,'sun-fill-warm':sun_fill}
if __name__=='__main__':
    o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    for k,f in FX.items(): save(norm(f(),.8),f'{o}/{k}.mp3')
    save(bed(),f'{o}/sun-shadow-bed-f-major-55s.mp3')
