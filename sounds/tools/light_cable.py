#!/usr/bin/env python3
"""بستر «سیم نور» (ر مینور به فا ماژور، ۱۱۸٫۹ ضرب) و افکت‌های برق و نور: قطع برق، دویدن نور در سیم، روز و شب، لامپ، شارژ گوشی، پنکه، جاده، شهر خاموش، باتری، بیست پاپ، بریدن خورشید، دوشاخه، شماره.

استفاده:  python3 sounds/tools/light_cable.py <پوشهٔ خروجی>     نیاز: numpy، scipy، ffmpeg و warm_story.py و shop_window.py در کنارش
میزان ۲٫۰۱۸ ثانیه؛ T0 لحظهٔ طلوع است، برای فیلم تازه T0 و چیدمان bed() را عوض کن.
"""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import warm_story as W
from warm_story import SR,t_,nz,pan,put,filt,rev,hz,piano,marimba,strings,bass,kick,clap,shaker,boom,riser,cym
from shop_window import glass,pluck
BEAT=22.2/44; BAR=4*BEAT; T0=22.80; S2=2*np.pi
CH={'Dm':(38,[62,65,69]),'Bb':(46,[62,65,70]),'F':(41,[60,65,69]),'C':(36,[60,64,67]),'Csus':(36,[60,65,67])}
def spark(n,d=.22,br=5.):
    """نت کوتاه برقی با فیلتر بسته‌شونده"""
    t=t_(d+.12); f=hz(n); o=sum(np.sin(S2*f*k*t+k)*np.exp(-t*(9+br*k))/k for k in range(1,14) if f*k<14000); return pan(o*np.clip(t/.0015,0,1)*.3,.35*np.sin(n*3.1))
def sub(n,d): t=t_(d); return pan(np.tanh(1.6*np.sin(S2*hz(n)*t))*np.clip(t/.01,0,1)*np.clip((d-t)/.06,0,1)*.5)
def bed(dur=46.6):
    N=int((dur+3)*SR); H,S,B,D=[np.zeros((N,2)) for _ in range(4)]; b=BEAT; tb=lambda k:T0+k*BAR; duck=np.ones(N)
    def hit(t,v): 
        put(D,kick(),t,v); i=int(t*SR); m=int(.26*SR); duck[i:i+m]=np.minimum(duck[i:i+m],.38+.62*np.linspace(0,1,m)**1.4)
    def bar(k,ch,st,v=1.,frm=0,to=4):
        t=tb(k); r,c=CH[ch]; on=lambda x:frm<=x<to
        if 'pad' in st:
            for n in c: put(S,strings(n,BAR,1400),t,.5*v)
            put(S,strings(r+12,BAR,800),t,.5*v)
        if 'hi' in st:
            for n in c[1:]: put(S,strings(n+12,BAR,3800),t,.26*v)
        if 'bass' in st:
            for x,d,o in((0,.45,0),(.75,.3,0),(1.5,.45,0),(2.25,.3,12),(2.75,.3,0),(3.5,.4,0)):
                if on(x): put(B,bass(r+o,d*b),t+x*b,.8*v)
        if 'sub' in st: put(B,sub(r if r>=36 else r+12,3.7*b),t,.5*v)
        if 'pulse' in st:
            for i in range(8):
                if on(i/2): put(B,sub(r+(0 if r>=36 else 12),.16),t+i*b/2,(.55 if i%2==0 else .36)*v)
        if 'arp' in st:
            q=[c[0],c[1],c[2],c[0]+12,c[2],c[1],c[2],c[1]+12,c[0]+12,c[2],c[1],c[2],c[0]+12,c[1]+12,c[2],c[1]]
            for i,n in enumerate(q):
                if on(i/4): put(H,spark(n+12),t+i*b/4,(.62 if i%4==0 else .4 if i%2==0 else .27)*v)
        if 'mar' in st:
            for i,n in enumerate([c[0]+12,c[2]+12,c[1]+12,c[0]+24,c[2]+12,c[1]+12,c[0]+24,c[2]+12]):
                if on(i/2): put(H,marimba(n),t+i*b/2,(.62 if i%2==0 else .42)*v)
        if 'stab' in st:
            for x in(.5,1.5,2.5,3.5):
                if on(x):
                    for n in c: put(H,pluck(n+12,.16),t+x*b,.34*v)
        if 'kick' in st:
            for x in range(4):
                if on(x): hit(t+x*b,(.8 if x%2==0 else .66)*v)
        if 'half' in st:
            for x in(0,2.5):
                if on(x): hit(t+x*b,.66*v)
        if 'clap' in st:
            for x in(1,3):
                if on(x): put(D,clap(),t+x*b,.85*v)
        if 'shk' in st:
            for i in range(16):
                if on(i/4): put(D,shaker(i%4),t+i*b/4,(1. if i%4==2 else .48)*v)
    def mel(k,notes,g=1.):
        for x,n,d in notes: put(H,glass(n),tb(k)+x*b,g)
    # خاموشی، کلید، روز و شب
    bar(-11,'Dm',['pulse','pad'],.7); mel(-11,[(0,86,1),(1.5,81,1),(3,89,1)],.5); bar(-10,'Bb',['pulse','pad','arp'],.75); mel(-10,[(0,86,1),(1.5,82,1),(3,89,.5),(3.5,91,.5)],.45); put(D,cym(1.1,True),tb(-9)-1.1,.35)
    # معرفی
    G=['bass','kick','shk','arp']; bar(-9,'F',G+['pad'],.9); bar(-8,'C',G+['pad'],.9); bar(-7,'Dm',G+['mar','clap'],.95); bar(-6,'Bb',G+['mar','clap','hi'],.95); put(D,boom(),tb(-9),.5)
    mel(-9,[(0,89,1),(1,84,1),(2,88,1),(3,84,1)],.35); mel(-7,[(0,86,1),(1.5,89,1),(3,93,1)],.35)
    bar(-5,'F',G+['mar','clap','stab'],1.); bar(-4,'C',G+['mar','clap','stab'],1.); bar(-3,'Dm',G+['mar','clap'],.95,0,2); put(D,cym(),tb(-5),.35)
    # شهر خاموش: همه‌چیز می‌ایستد
    t=tb(-3)+2*b; put(D,boom(),t,.8); bar(-3,'Dm',['pulse'],.5,2,4); bar(-2,'Bb',['pad','pulse'],.62); mel(-3,[(2.5,81,1)],.5); mel(-2,[(0,82,1),(1,86,1),(2.5,89,1)],.5)
    bar(-1,'Csus',['pad','hi','arp','sub'],.8); put(D,riser(2.0),tb(0)-2.0,.5); put(D,cym(1.5,True),tb(0)-1.5,.5)
    for i in range(8): put(D,clap(),tb(0)-(8-i)*b/4,.16+.07*i)
    # طلوع
    put(D,boom(),tb(0),.85); put(D,cym(),tb(0),.8); P=['bass','kick','clap','shk','stab','arp','mar','pad','hi']
    for k,c in enumerate(['F','C','Dm','Bb','F','C']): bar(k,c,P,1. if k<4 else .9)
    mel(0,[(0,89,1),(1,93,.5),(1.5,91,.5),(2,89,1),(3,84,1)],.55); mel(1,[(0,88,1),(1,91,1),(2,96,2)],.5); mel(2,[(0,93,1),(1,89,1),(2,86,1),(3,89,1)],.5); mel(3,[(0,86,1),(1,89,1),(2,94,2)],.5); put(D,cym(),tb(2),.4); put(D,cym(),tb(4),.4)
    # تماس: خلوت‌تر برای شماره‌ها
    bar(6,'Dm',['bass','half','shk','mar','pad'],.85); bar(7,'Bb',['bass','kick','shk','mar','clap','pad'],.9); bar(8,'F',['bass','kick','shk','mar','clap','pad'],.9)
    put(D,cym(1.2,True),tb(9)-1.2,.4); bar(9,'C',['pad','hi','bass','arp','half','shk'],.9); bar(10,'Bb',['pad','hi','sub','arp'],.9); mel(9,[(0,88,1),(1,91,1),(2,93,1),(3,96,1)],.5); mel(10,[(0,94,1),(1,93,1),(2,91,1),(3,88,1)],.45)
    t=tb(11); put(D,boom(),t,.6); put(D,cym(),t,.45); put(B,sub(41,1.5),t,.6)
    for n in(53,60,65,69,72,77): put(S,strings(n,1.5,2600),t,.5); put(H,piano(n,1.6),t,.38)
    for i,n in enumerate((77,81,84,89,93)): put(H,glass(n,2.4),t+i*b/4,.5)
    dk=duck[:,None]; x=rev(H,.24)[:N]*(.45+.55*dk)+rev(S,.28)[:N]*.95*dk+B*.85*dk+rev(D,.07,W.IRs)[:N]*.85
    x=filt(x,'highpass',30); x=np.tanh(x*.95)/.95; n=int(dur*SR); x=x[:n]; e=np.ones(n); m=int(.8*SR); e[-m:]=np.cos(np.linspace(0,np.pi/2,m))**1.5; return x*e[:,None]
# ---------- افکت‌ها
def zap(d,lo,hi,seed=1):
    r=np.random.default_rng(seed); n=int(d*SR); g=np.repeat(r.random(n//220+1)>.55,220)[:n]; return filt(r.normal(size=n)*g,'bandpass',[lo,hi])
def power_cut():
    """قطع برق: دو چشمک، تق کلید و افتادن صدای برق"""
    o=np.zeros((int(1.5*SR),2)); t=t_(.3); hum=np.tanh(3*np.sin(S2*100*t))*.4; gate=((t<.04)|((t>.075)&(t<.12))).astype(float); put(o,pan(hum*gate+zap(.3,1500,9000)*gate*.8),0,.6)
    t=t_(1.1); put(o,pan(np.sin(S2*np.cumsum(38+150*np.exp(-t*5))/SR)*np.exp(-t*3.4)),.13,.9); t=t_(.06); put(o,pan(filt(nz(.06),'bandpass',[900,7000])*np.exp(-t*110)),.12,.8); return rev(o,.2,W.IRs,.4)
def cable_run(d=.55,up=7,sd=3):
    """نور در سیم می‌دود: هوای بالارونده، خرده‌جرقه، زنگ رسیدن"""
    o=np.zeros((int((d+1.1)*SR),2)); t=t_(d); u=t/d; f=300*(2**(u*2.1)); ph=S2*np.cumsum(f)/SR; x=(np.sin(ph)+.5*np.sin(2.01*ph)+.3*np.sin(3.98*ph))*.26*np.sin(np.pi*u**.7)**.8; w=filt(nz(d),'bandpass',[1200,7500])*u**1.5*np.clip((1-u)/.08,0,1)*.4; p=-.7+1.4*u; m=x+w+zap(d,2500,11000,sd)*.16*u; put(o,np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1),0,.9)
    for i,n in enumerate((84,84+up)): put(o,glass(n,1.),d-.03+i*.05,.4)
    return rev(o,.25)
def day_night(d=1.7):
    """خورشید و ماه از روی قاب رد می‌شوند"""
    o=np.zeros((int((d+.8)*SR),2)); t=t_(d); u=t/d
    for c,w in((.24,.17),(.76,.17)): e=np.exp(-((u-c)/w)**2); p=np.clip((u-c)/w*.7,-1,1); m=filt(nz(d),'bandpass',[250,3800])*e*.55; put(o,np.stack([m*np.cos((p+1)*np.pi/4),m*np.sin((p+1)*np.pi/4)],-1),0,1)
    for x,n in((.3,89),(.42,93),(1.15,81),(1.3,77)): put(o,glass(n,1.2),x,.28)
    return rev(o,.3)
def lamp_warm():
    """لامپ: تق، دو چشمک و باز شدن گرم"""
    o=np.zeros((int(1.9*SR),2)); 
    for x,g in((0,.8),(.085,.5)): t=t_(.05); put(o,pan(filt(nz(.05),'bandpass',[1400,8000])*np.exp(-t*130)),x,g); t=t_(.05); put(o,pan(np.tanh(3*np.sin(S2*100*t))*.4),x+.005,.4)
    for i,n in enumerate((60,65,69,77)): t=t_(1.5); put(o,pan((np.sin(S2*hz(n)*t)+.3*np.sin(S2*2*hz(n)*t))*np.clip(t/.07,0,1)*np.exp(-t*2.8)*.24,.3*np.sin(i*2)),.15+.012*i,.8)
    return rev(o,.25)
def charge_chime():
    """گوشی به برق وصل شد"""
    o=np.zeros((int(1.1*SR),2)); t=t_(.025); put(o,pan(filt(nz(.025),'bandpass',[2000,9000])*np.exp(-t*240)),0,.5)
    for x,n in((.05,84),(.15,91)): put(o,marimba(n),x,.6); put(o,glass(n+12,.8),x,.3)
    return rev(o,.2)
def fan_spin(d=2.4):
    """پنکه راه می‌افتد: موتور و پره‌ها"""
    t=t_(d); sp=1-np.exp(-t/.5); ph=np.cumsum(3+13*sp)/SR; b=.55+.45*np.sin(S2*ph*1.); m=filt(nz(d),'bandpass',[180,2400])*b*sp*.5+np.sin(S2*np.cumsum(50+70*sp)/SR)*.10*sp; k=np.clip((d-t)/.5,0,1)*np.clip(t/.03,0,1); o=np.zeros((int((d+.3)*SR),2)); put(o,pan(m*k,.25),0,1); t=t_(.04); put(o,pan(filt(nz(.04),'bandpass',[1200,6000])*np.exp(-t*150)),0,.45); return rev(o,.08,W.IRs,.3)
def road_cabin(d=1.6):
    """داخل ماشین در جاده: غرش نرم و رد شدن تیرها"""
    t=t_(d); m=filt(nz(d),'lowpass',420)*1.3+filt(nz(d),'bandpass',[700,2200])*.12; o=np.zeros((int((d+.3)*SR),2)); put(o,pan(m*np.sin(np.pi*t/d)**.6),0,.8)
    for i in range(5):
        x=.15+i*.27; q=t_(.2); p=np.linspace(-.1,.95,len(q)); w=filt(nz(.2),'bandpass',[500,3000])*np.sin(np.pi*q/.2)**2*.4; put(o,np.stack([w*np.cos((p+1)*np.pi/4),w*np.sin((p+1)*np.pi/4)],-1),x,.8)
    return o
def dark_city(d=3.6):
    """شهر خاموش: باد، غرش دور و یک زنگ تنها"""
    t=t_(d); o=np.zeros((int((d+1.5)*SR),2)); g=filt(nz(d),'bandpass',[120,700])*(.6+.4*np.sin(S2*.4*t))*.35+np.sin(S2*41*t)*.16; put(o,pan(g*np.sin(np.pi*t/d)**.5),0,.9)
    for x,v in((.25,.8),(.75,.5),(1.35,.65)): q=t_(1.3); put(o,pan(filt(nz(1.3),'lowpass',150)*np.exp(-q*3.2)*np.clip(q/.03,0,1)*2.4,-.4+.5*x),x,v)
    put(o,glass(81,2.),.1,.3); return rev(o,.4)
def cells_in():
    """باتری می‌رسد: چهار سلول و وزوز پرانرژی"""
    o=np.zeros((int(1.5*SR),2)); t=t_(.3); put(o,pan(filt(nz(.3),'bandpass',[400,6000])*(t/.3)**2*.6),0,.8); t=t_(.5); put(o,pan(np.sin(S2*np.cumsum(70*(1+1.2*np.exp(-t*30)))/SR)*np.exp(-t*8)),.28,.9)
    for i,n in enumerate((65,69,72,77)): put(o,spark(n,.3),.3+i*.07,.8); t=t_(.08); put(o,pan(filt(nz(.08),'bandpass',[500,3500])*np.exp(-t*70),-.3+.2*i),.3+i*.07,.5)
    t=t_(.8); put(o,pan((np.tanh(2*np.sin(S2*120*t))*.15+zap(.8,2000,9000,5)*.12)*np.exp(-t*3)),.3,.7); return rev(o,.2)
def pops_twenty():
    """بیست پاپ بالارونده که تندتر می‌شوند و کوبهٔ آخر"""
    o=np.zeros((int(2.5*SR),2)); sc=[65,67,69,72,74]; T=1.18
    for i in range(20):
        x=T*(1-(1-(i+.5)/20)**1.35); n=sc[i%5]+12*(i//5)*.5//1; n=sc[i%5]+(0,0,12,12)[i//5]+(0,5,0,5)[i//5]; t=t_(.14); f=hz(n); put(o,pan(np.sin(S2*np.cumsum(f*(1+.8*np.exp(-t*90)))/SR)*np.exp(-t*30)*.6,(-.6,-.2,.2,.6)[i%4]),x,.7); put(o,marimba(n+12),x,.28)
    t=t_(.9); put(o,pan(np.sin(S2*np.cumsum(62*(1+1.3*np.exp(-t*34)))/SR)*np.exp(-t*6)+filt(nz(.9),'bandpass',[700,5200])*np.exp(-t*50)*.4),T+.03,.9)
    for n in(77,81,84): put(o,glass(n,1.1),T+.05,.35)
    return rev(o,.16)
def sun_slice():
    """تیغه یک تکه از خورشید را می‌برد و بیرون می‌پرد"""
    o=np.zeros((int(1.5*SR),2)); t=t_(.22); put(o,pan(filt(nz(.22),'bandpass',[2500,12000])*(t/.22)**2.4),0,.6); t=t_(.7); put(o,pan(sum(np.sin(S2*f*t)*np.exp(-t*(9+f/900))*a for f,a in((1870,.3),(2930,.24),(4410,.16),(6120,.1)))),.2,.7)
    t=t_(.4); put(o,pan(np.sin(S2*np.cumsum(180+420*(1-np.exp(-t*26)))/SR)*np.exp(-t*13)),.24,.7); 
    for i,n in enumerate((84,89,93)): put(o,glass(n,1.),.27+i*.04,.35)
    return rev(o,.2)
def plug_in():
    """دوشاخه در پریز: تق دوتایی، جرقه و آکورد"""
    o=np.zeros((int(1.9*SR),2))
    for x,f,g in((0,340,.6),(.045,190,1.)): t=t_(.25); put(o,pan((np.sin(S2*f*t)+.4*np.sin(S2*f*2.7*t))*np.exp(-t*36)+filt(nz(.25),'bandpass',[700,6000])*np.exp(-t*80)*.9),x,g*.7)
    t=t_(.5); put(o,pan(zap(.5,2500,12000,8)*np.exp(-t*8)*.9),.06,.5); t=t_(.8); put(o,pan(np.sin(S2*np.cumsum(58*(1+1.*np.exp(-t*30)))/SR)*np.exp(-t*6)),.045,.8)
    for i,n in enumerate((65,72,77,81,84)): put(o,glass(n,1.4),.08+i*.025,.32)
    return rev(o,.25)
def digits_type(n=10):
    """نشستن رقم‌های شماره"""
    o=np.zeros((int(1.1*SR),2)); sc=[77,79,81,84,86]
    for i in range(n): x=i*.045; t=t_(.03); put(o,pan(filt(nz(.03),'bandpass',[1500,7000])*np.exp(-t*200),-.4+.08*i),x,.45); put(o,marimba(sc[i%5]),x,.3)
    put(o,glass(89,.8),n*.045,.35); return rev(o,.15,W.IRs,.4)
NEW={'power-cut-flicker':power_cut,'cable-light-run':cable_run,'cable-light-run-long':lambda:cable_run(1.35,5,9),'day-night-arc':day_night,'lamp-on-warm':lamp_warm,'phone-charge-chime':charge_chime,'fan-spin-up':fan_spin,'road-cabin-poles':road_cabin,'dark-city-distant':dark_city,'battery-cells-in':cells_in,'pops-twenty-accel':pops_twenty,'sun-slice-cut':sun_slice,'plug-connect-spark':plug_in,'digits-land':digits_type}
if __name__=='__main__':
    import subprocess,tempfile; from scipy.io import wavfile
    out=sys.argv[1]; os.makedirs(out+'/sfx',exist_ok=True); os.makedirs(out+'/music',exist_ok=True)
    for k,f in list(NEW.items())+[('light-cable-bed-dm-f-119-47s',bed)]:
        x=f(); x=x/np.abs(x).max()*.78; a=np.abs(x).max(1); e=len(x) if f is bed else np.where(a>.0015)[0][-1]+1; x=x[:e]; w=tempfile.mktemp('.wav'); wavfile.write(w,SR,(x*32767).astype(np.int16)); subprocess.run(['ffmpeg','-v','error','-y','-i',w,'-b:a','160k','-ar','48000',f"{out}/{'music' if f is bed else 'sfx'}/{k}.mp3"],check=True); os.remove(w); print(k,round(len(x)/SR,2),flush=True)
