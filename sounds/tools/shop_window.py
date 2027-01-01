#!/usr/bin/env python3
"""بستر شاد «مغازهٔ روشن» (ر ماژور، ۱۱۲ ضرب) و ۸ افکت مغازه: کرکره، چراغ‌های تابلو، سبد، تابلو، بوق ون، زنگ تلفن، مهر تخفیف، روشن شدن مغازه.

استفاده:  python3 sounds/tools/shop_window.py <پوشهٔ خروجی>     نیاز: numpy، scipy، ffmpeg و warm_story.py در کنارش
میزان ۲٫۱۴۳ ثانیه؛ خط میزان‌ها از T0 حساب می‌شود، برای فیلم تازه فقط T0 و چیدمان bed() را عوض کن.
"""
import sys,os,numpy as np
for p in (os.path.dirname(os.path.abspath(__file__)),): sys.path.insert(0,p)
import warm_story as W
from warm_story import SR,t_,nz,pan,put,filt,rev,hz,piano,santur,marimba,strings,bass,daf,kick,clap,shaker,boom,riser,cym
BEAT=60/112; BAR=4*BEAT; T0=14.86
CH={'D':(38,[62,66,69]),'A':(45,[61,64,69]),'Bm':(47,[62,66,71]),'G':(43,[62,67,71]),'Em':(40,[59,64,67]),'D/F#':(42,[62,66,69])}
def pluck(n,d=.35):
    t=t_(d+.25); f=hz(n); o=sum(np.sin(2*np.pi*f*k*t+k*.7)*np.exp(-t*(7+3.2*k))/k**1.1 for k in range(1,9) if f*k<12000); return pan(o*np.clip(t/.002,0,1)*.34,.15*np.sin(n*2))
def glass(n,d=1.6):
    t=t_(d); f=hz(n); return pan((np.sin(2*np.pi*f*t)*np.exp(-t*4.2)+.35*np.sin(2*np.pi*f*2.756*t)*np.exp(-t*9)+.18*np.sin(2*np.pi*f*5.404*t)*np.exp(-t*17))*np.clip(t/.002,0,1)*.3,.3*np.sin(n*1.7))
# ---------- موسیقی
def bed(dur=39.2):
    N=int((dur+3)*SR); H,S,B,D=[np.zeros((N,2)) for _ in range(4)]
    b=BEAT; tb=lambda k:T0+k*BAR
    def bar(k,ch,st,v=1.):
        t=tb(k); r,c=CH[ch]; r2=r if r>=40 else r
        if 'pad' in st:
            for n in c: put(S,strings(n,BAR,1500 if 'hi' not in st else 2600),t,.5*v)
            put(S,strings(r+12 if r<44 else r,BAR,900),t,.5*v)
        if 'hi' in st: put(S,strings(c[2]+12,BAR,3600),t,.3*v)
        if 'bass' in st:
            for x,d in((0,.7),(1.5,.35),(2,.7),(3.25,.3),(3.5,.35)): put(B,bass(r2+(12 if x==3.25 else 0),d*b),t+x*b,.85*v)
        if 'bass1' in st: put(B,bass(r2,2.6*b),t,.7*v)
        if 'mar' in st:
            for i,n in enumerate([c[0]+12,c[2]+12,c[1]+12,c[2]+12,c[0]+24,c[2]+12,c[1]+12,c[2]+12]):
                if i!=1: put(H,marimba(n),t+i*b/2,(.5 if i%2 else .72)*v)
        if 'stab' in st:
            for x in(.5,1.5,2.5,3.5):
                for n in c: put(H,pluck(n+12,.2),t+x*b,.34*v)
        if 'kick' in st:
            for x in(0,1,2,3): put(D,kick(),t+x*b,(.72 if x%2==0 else .55)*v)
        if 'clap' in st:
            for x in(1,3): put(D,clap(),t+x*b,.85*v)
        if 'daf' in st:
            for x,k_,g in((0,'d',.8),(.75,'t',.4),(1,'t',.5),(1.75,'t',.35),(2,'d',.7),(2.75,'t',.4),(3,'t',.55),(3.5,'t',.45)): put(D,daf(k_),t+x*b,g*.8*v)
        if 'shk' in st:
            for i in range(16): put(D,shaker(i%4),t+i*b/4,(1. if i%4==2 else .5)*v)
    def mel(k,notes,ins,g=1.):
        for x,n,d in notes: put(H,{'s':santur,'g':glass,'p':lambda n:piano(n,d*b)}[ins](n),tb(k)+x*b,g)
    # ۰ تا ۲: چراغ؛ فقط چند زنگ
    put(S,strings(62,1.9,1100),.34,.5); put(S,strings(50,1.9,700),.34,.6); put(H,glass(86),.34,.5); mel(-6,[(0,81,.5),(.5,86,.5)],'g',.35)
    # سبد
    bar(-6,'D',['mar','shk','bass1'],.75); bar(-5,'G',['mar','shk','bass','daf'],.85); bar(-4,'A',['mar','shk','bass','daf','clap'],.9)
    mel(-5,[(0,83,1),(1,81,.5),(1.5,83,.5),(2,86,1),(3,81,1)],'s',.55); mel(-4,[(0,81,1),(1,85,1),(2,88,1.5)],'s',.5)
    # کرکره: نفس
    bar(-3,'Bm',['pad','bass1'],.8); bar(-2,'G',['pad','bass1'],.85); bar(-1,'A',['pad','hi','bass1'],.95)
    mel(-3,[(0,78,1.5),(1.5,76,.5),(2,74,2)],'g',.35); mel(-2,[(0,74,1),(1,76,1),(2,78,2)],'g',.35)
    for i in range(12): put(D,shaker(i%4),tb(-1)+i*b/4+b,.3+.07*i)
    for i,x in enumerate((2,2.5,3,3.25,3.5,3.75)): put(D,daf('t'),tb(-1)+x*b,.35+.1*i)
    put(D,riser(2.0),tb(0)-2.0,.42); put(D,cym(1.4,True),tb(0)-1.4,.45)
    # کرکره باز شد
    put(D,boom(),tb(0),.75); put(D,cym(),tb(0),.75)
    F=['mar','bass','kick','clap','shk','stab']
    for k,c in enumerate(['D','A','Bm','G']): bar(k,c,F+['daf','pad'],1.)
    mel(0,[(0,86,1),(1,81,.5),(1.5,83,.5),(2,86,1),(3,90,1)],'s',.8); mel(1,[(0,88,1),(1,85,1),(2,81,2)],'s',.7)
    mel(2,[(0,83,1),(1,86,.5),(1.5,88,.5),(2,90,1),(3,86,1)],'s',.75); mel(3,[(0,83,1),(1,86,1),(2,91,2)],'s',.7)
    put(D,cym(),tb(2),.45)
    # خیابان: باز و گرم
    put(D,cym(1.2,True),tb(4)-1.2,.35); bar(4,'D',['pad','hi','bass','mar','shk'],.95); bar(5,'Bm',['pad','hi','bass','mar','shk','daf','clap'],1.)
    mel(4,[(0,90,1.5),(1.5,88,.5),(2,86,2)],'g',.45); mel(5,[(0,86,1),(1,88,1),(2,90,1),(3,93,1)],'g',.45)
    # شماره‌ها: خلوت‌تر
    bar(6,'G',['bass','mar','kick','shk','clap'],.85); bar(7,'A',['bass','mar','kick','shk','clap'],.85)
    # پایان
    bar(8,'G',['pad','hi','bass1','mar','shk'],.9); bar(9,'A',['pad','hi','bass','mar','kick','shk','daf'],.95); put(D,cym(1.6,True),tb(10)-1.6,.4)
    mel(8,[(0,83,1),(1,86,1),(2,88,1),(3,90,1)],'s',.6); mel(9,[(0,88,1),(1,90,1),(2,93,1),(3,97,1)],'s',.55)
    t=tb(10); put(D,boom(),t,.55); put(D,cym(),t,.5); put(B,bass(38,1.9),t,.8)
    for n in(50,57,62,66,69,74): put(S,strings(n,1.5,2400),t,.5); put(H,piano(n,1.6),t,.4)
    for i,n in enumerate((74,78,81,86,90)): put(H,glass(n,2.6),t+i*b/4,.5)
    x=rev(H,.22)[:N]*1.+rev(S,.28)[:N]*.95+B*.8+rev(D,.08,W.IRs)[:N]*.85
    x=filt(x,'highpass',32); x=np.tanh(x*.95)/.95; n=int(dur*SR); x=x[:n]; e=np.ones(n); m=int(.9*SR); e[-m:]=np.cos(np.linspace(0,np.pi/2,m))**1.5; return x*e[:,None]
# ---------- افکت‌ها
def shutter_up(d=1.15):
    """بالا رفتن کرکره: تیغه‌ها تند شروع می‌شوند و آخرش تق بالا"""
    N=int((d+.9)*SR); o=np.zeros((N,2)); x=0.; i=0
    while x<d:
        u=x/d; t=t_(.07); f=620+420*u+60*(i%3); m=(filt(nz(.07),'bandpass',[500,5200])*np.exp(-t*85)+.5*np.sin(2*np.pi*f*t)*np.exp(-t*60)+.25*np.sin(2*np.pi*f*2.63*t)*np.exp(-t*80))*(.9-.45*u); put(o,pan(m,.5*np.sin(i)),x,.55); x+=.021+.034*u**2; i+=1
    t=t_(d); r=filt(nz(d),'bandpass',[90,700])*np.clip(t/.05,0,1)*(1-t/d)**.5*.5; put(o,pan(r),0,.9)
    t=t_(.8); k=np.sin(2*np.pi*np.cumsum(92*(1+.8*np.exp(-t*40)))/SR)*np.exp(-t*10)+sum(np.sin(2*np.pi*f*t+f)*np.exp(-t*(11+f/300))*.16 for f in(311,523,817,1290,2110))+filt(nz(.8),'bandpass',[700,6000])*np.exp(-t*60)*.4; put(o,pan(k),d-.02,.75); return rev(o,.16,W.IRs,.5)
def marquee_on(d=1.2,n=22):
    """چراغ‌های دور تابلو یکی‌یکی روشن می‌شوند"""
    o=np.zeros((int((d+1.2)*SR),2)); sc=[74,76,78,81,83,86,88,90,93]
    for i in range(n):
        x=d*(i/(n-1))**.8; t=t_(.03); put(o,pan(filt(nz(.03),'highpass',3000)*np.exp(-t*220),-.8+1.6*i/n),x,.16); put(o,glass(sc[min(8,i*9//n)]+(12 if i%4==3 else 0),.7),x,.28+.012*i)
    t=t_(d+.3); hum=(np.sin(2*np.pi*100*t)*.4+np.sin(2*np.pi*200*t)*.3+filt(nz(d+.3),'bandpass',[1800,4200])*.05)*np.clip(t/d,0,1)*np.clip((d+.3-t)/.3,0,1); put(o,pan(hum),0,.12); return rev(o,.25)
def basket_land(v=0):
    """افتادن جنس در سبد پلاستیکی"""
    t=t_(.6); f=118-9*v; m=np.sin(2*np.pi*np.cumsum(f*(1+.9*np.exp(-t*45)))/SR)*np.exp(-t*15)+filt(nz(.6),'bandpass',[300,2600])*np.exp(-t*42)*.7+sum(np.sin(2*np.pi*q*t+q)*np.exp(-t*(26+q/120))*.2 for q in(410+20*v,690,1120,1710)); o=np.zeros((int(.9*SR),2)); put(o,pan(m),0,.75)
    for x,g in((.11,.3),(.19,.2),(.25,.12)): t=t_(.08); put(o,pan((filt(nz(.08),'bandpass',[900,4200])+np.sin(2*np.pi*760*t))*np.exp(-t*70),.3),x,g)
    return rev(o,.1,W.IRs,.4)
def sign_flip(d=.5):
    """برگشتن تابلو: هوا و دو تق"""
    o=np.zeros((int((d+.5)*SR),2)); t=t_(d); put(o,pan(filt(nz(d),'bandpass',[400,3200])*np.sin(np.pi*t/d)**2*(.6+.4*np.sin(2*np.pi*17*t))),0,.5)
    for x,g,f in((.24,.45,420),(d-.02,.85,250)): t=t_(.3); put(o,pan(np.sin(2*np.pi*f*t)*np.exp(-t*34)+filt(nz(.3),'bandpass',[900,5200])*np.exp(-t*90)*.8+np.sin(2*np.pi*f*4.1*t)*np.exp(-t*50)*.3),x,g)
    return rev(o,.12,W.IRs,.4)
def van_horn():
    """دو بوق کوتاه و دوستانهٔ ون"""
    o=np.zeros((int(.9*SR),2))
    for x,d in((0,.11),(.19,.2)): t=t_(d+.05); s=sum(np.tanh(2.2*np.sin(2*np.pi*f*t+.5*np.sin(2*np.pi*f*t)))*a for f,a in((415,.5),(523,.45))); put(o,pan(filt(s*np.clip(t/.008,0,1)*np.clip((d+.05-t)/.05,0,1),'bandpass',[300,3600])),x,.5)
    return rev(o,.12,W.IRs,.4)
def phone_ring():
    """زنگ نرم تلفن با ماریمبا و زنگوله"""
    o=np.zeros((int(1.5*SR),2))
    for r in(0,.42):
        for i in range(5): put(o,marimba(86 if i%2 else 90),r+i*.055,.55); put(o,glass(98 if i%2 else 102,.35),r+i*.055,.16)
    return rev(o,.16,W.IRs,.5)
def badge_stamp():
    """چرخیدن و کوبیده شدن مهر تخفیف"""
    d=.34; o=np.zeros((int(1.8*SR),2)); t=t_(d); w=filt(nz(d),'bandpass',[500,6000])*(t/d)**1.6*(.55+.45*np.sin(2*np.pi*np.cumsum(38-60*t/d*.5)/SR)); put(o,pan(w),0,.6)
    t=t_(.9); k=np.sin(2*np.pi*np.cumsum(66*(1+1.6*np.exp(-t*34)))/SR)*np.exp(-t*7)+filt(nz(.9),'bandpass',[700,5200])*np.exp(-t*48)*.55; put(o,pan(k),d,.9)
    for i,n in enumerate((81,86,90)): put(o,glass(n,1.1),d+.03+i*.03,.35)
    return rev(o,.2,W.IRs,.5)
def shop_light_on(n=78):
    """روشن شدن یک مغازهٔ دور: تق کلید و آکورد گرم"""
    o=np.zeros((int(1.8*SR),2)); t=t_(.04); put(o,pan(filt(nz(.04),'bandpass',[1500,8000])*np.exp(-t*180)),0,.3)
    for i,q in enumerate((n-12,n-5,n)): put(o,glass(q,1.5),.02+i*.02,.42)
    return rev(o,.3)
NEW={'shop-shutter-open':shutter_up,'marquee-bulbs-on':marquee_on,'basket-item-land':basket_land,'sign-board-flip':sign_flip,'van-horn-double':van_horn,'phone-ring-marimba':phone_ring,'discount-badge-stamp':badge_stamp,'shop-light-on':shop_light_on}
if __name__=='__main__':
    import subprocess,tempfile; from scipy.io import wavfile
    out=sys.argv[1]; os.makedirs(out+'/sfx',exist_ok=True); os.makedirs(out+'/music',exist_ok=True)
    for k,f in list(NEW.items())+[('bright-shop-bed-d-112-39s',bed)]:
        x=f(); x=x/np.abs(x).max()*.78; a=np.abs(x).max(1); e=len(x) if f is bed else np.where(a>.0015)[0][-1]+1; x=x[:e]; w=tempfile.mktemp('.wav'); wavfile.write(w,SR,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-b:a','160k','-ar','48000',f"{out}/{'music' if f is bed else 'sfx'}/{k}.mp3"],check=True); os.remove(w); print(k,round(len(x)/SR,2))
