#!/usr/bin/env python3
"""موسیقی ضربدار ۱۲۰ ضرب در دقیقه، ۱۷٫۵ ثانیه، رِ فریژین: دف، تنبک، تایکو، کیک، زهی ضربی، تار و برام.
موشن «سامانه مجید» نسخهٔ ۴، دسامبر ۲۰۲۶. زمان‌ها فریم ۲۴fps است؛ هر ضرب ۱۲ فریم.
استفاده:  python3 sounds/tools/daf_beat.py <خروجی.mp3>
"""
import subprocess, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import numpy as np
from scipy.io import wavfile
from drums_launch import *
FPS=24;END=420;N=int(END/FPS*SR)
BUS={k:np.zeros((N+SR*4,2)) for k in('drum','mus','sfx','big','lau')}
def put(b,a,f,g=1.):
    i=int(round(f/FPS*SR))
    if i<0:a=a[-i:];i=0
    B=BUS[b];n=min(len(a),len(B)-i);B[i:i+n]+=a[:n]*g
def endat(b,a,f,g=1.):put(b,a,f-len(a)/SR*FPS,g)
D=36.708;hz=lambda n:D*2**(n/12)     # semitones above D1
# ============ MUSIC : 120 bpm, beat = 12 frames, 16th = 3 frames, D phrygian-dominant colour
KI,CL,TK,TH,H,HO=kick(),clap(),taiko(56,1.6),taiko(82,1.0,1.2),hat(),hat(o=True)
DF={k:[daf(k) for _ in range(5)] for k in('dum','tak','ghost')};TB={k:[tombak(k) for _ in range(4)] for k in('tom','bak')};rr=np.random.default_rng(1)
pk=lambda L:L[rr.integers(len(L))]
G1='D.tkD.tkDDtkD.tk';G2='DktkDDtkD.tkDktt'
def groove(f0,f1,pat,g=1.,tomb=True):
    for i,f in enumerate(range(f0,f1,3)):
        c=pat[i%16];ac=1. if i%4==0 else .78
        if c=='D':put('drum',pk(DF['dum']),f,.55*g*ac)
        elif c in'tk':put('drum',pk(DF['tak']),f+rr.uniform(-.05,.05),(.34 if c=='t' else .24)*g)
        else:put('drum',pk(DF['ghost']),f,.18*g)
        if tomb and i%2==1:put('drum',pk(TB['bak']),f,.16*g)
        if tomb and i%8 in(3,6):put('drum',pk(TB['tom']),f,.30*g)
def beat(f0,f1,ks,cs,g=1.,hats=True):   # step patterns in 16ths per bar
    for i,f in enumerate(range(f0,f1,3)):
        s=i%16
        if s in ks:put('drum',KI,f,.80*g)
        if s in cs:put('drum',CL,f,.50*g);put('drum',TH,f,.28*g)
        if hats:put('drum',HO if s%4==2 else H,f,(.13 if s%4==2 else .10)*g)
def roll(f0,f1,g0,g1,smp,st0=3.,st1=1.):
    f=f0
    while f<f1-.2:
        u=(f-f0)/(f1-f0);put('drum',smp,f,g0+(g1-g0)*u);f+=st0+(st1-st0)*u
def ost(f0,f1,seq,g=1.,oct_=24,b=3000):
    for i,f in enumerate(range(f0,f1,3)):
        n=seq[i%len(seq)]
        if n is None:continue
        put('mus',stab([hz(n+oct_)],.15,b),f,g*(.26 if i%4==0 else .18))
def low(f0,f1,seq,g=1.,cut=600):
    for i,f in enumerate(range(f0,f1,6)):
        n=seq[i%len(seq)]
        if n is None:continue
        put('mus',bass(hz(n+12) if hz(n)<34 else hz(n),.235,cut),f,g*.46)
OA=[0,0,12,0,1,0,12,0,0,0,12,0,4,1,0,-2];OB=[0,12,0,12,1,13,1,12,0,12,4,12,5,4,1,0];LW=[0,0,0,1,0,0,-2,0]
# --- 0-48 the drive in: pulse tightens until everything lands on the stop
groove(0,33,G1,.85);low(0,33,LW,.8,420)
for f,g in((0,1.),(12,.75),(24,.85)):put('drum',TK,f,.75*g);put('drum',KI,f,.7)
ost(12,33,OA,.7,24,1800);endat('mus',riser(1.2,90,520),36,.42)
put('big',verb(TK,2.4,wet=.5),36,1.);put('mus',braam(D,1.3),36,.62);put('drum',KI,36,.9)
for f,g in((42,.5),(45,.7)):put('drum',TH,f,g*.7)
# --- 48-96 four macros, one hit per beat
groove(48,96,G2,1.);low(48,96,LW,1.);ost(48,96,OA,.9)
for k,f in enumerate((48,60,72,84)):
    put('big',verb(taiko(54+6*k,1.4,1.2),1.8,wet=.35),f,.80);put('drum',KI,f,.85);put('mus',stab([hz(n+24) for n in((0,7,12),(1,8,13),(0,7,16),(-2,5,10))[k]],.34,3800),f,.40)
for f in(54,66,78,90):put('drum',CL,f,.38)
for f in(91.5,93,94.5):put('drum',TH,f,.42)
# --- 96-144 title: full groove and the plucked riff
beat(96,144,(0,6,8,11),(4,12),1.);groove(96,138,G1,.8);low(96,144,LW,1.1,800);ost(96,138,OB,.8)
for f,g in((96,1.),(108,.9)):put('big',verb(TK,2.4,wet=.4),f,g)
put('big',cymbal(2.6),96,.35);put('mus',braam(D,2.2),96,.50)
RF=[(0,24),(3,24),(6,28),(9,29),(12,31),(18,29),(21,28),(24,25),(27,24),(30,25),(33,28),(36,25),(39,24),(42,22),(45,24)]
for f,n in RF:put('mus',pluck(hz(n+12),.9),96+f,.36);put('mus',pluck(hz(n+24),.6,.8),96+f,.13)
roll(132,144,.25,.75,TH,2.,1.);endat('big',cymbal(1.5,True),144,.45);endat('mus',riser(1.,110,900),144,.40)
# --- 144-228 burst, half time and weightless, then the pull home
put('big',verb(taiko(44,2.2,1.3),3.2,wet=.6),144,1.15);put('mus',braam(D,3.4),144,1.0);put('big',cymbal(3.4),144,.5)
for f,g in((168,.8),(180,.35),(186,.4),(192,.85),(204,.8)):put('big',verb(TK,2.6,wet=.45),f,g*.85)
for f in(168,192):put('drum',CL,f+12,.40);put('drum',KI,f,.8)
for i,f in enumerate(range(156,212,3)):put('drum',pk(DF['ghost' if i%4 else 'tak']),f,.20)
for i,f in enumerate(range(150,214,6)):
    n=(24,31,36,29,28,36,25,31)[i%8];put('mus',verb(pluck(hz(n+24),1.2,.7),2.4,wet=.6),f,.17)
for f,n in((168,1),(192,-2)):put('mus',braam(hz(n),1.8),f,.42)
roll(204,227,.12,.80,TH,4.,1.);roll(210,227,.1,.5,pk(DF['tak']),3.,1.5);endat('mus',riser(1.0,140,1300),228,.55);endat('big',cymbal(1.1,True),228,.5)
# --- 228 the slam, 240-288 heavy groove under the slew and raise
put('big',verb(taiko(46,2.,1.4),2.8,wet=.5),228,1.2);put('mus',braam(D,1.2),228,.85);put('drum',KI,228,1.);put('drum',CL,228,.6)
for f in(234,236,238):put('drum',TH,f,.5)
beat(240,288,(0,3,6,8,10,14),(4,12),1.1);groove(240,288,G2,.95);low(240,288,[0,0,1,0,0,0,4,1],1.25,1000);ost(240,288,OB,1.)
for f,n in((240,0),(264,1)):put('mus',braam(hz(n),1.1),f,.55);put('big',verb(TK,2.,wet=.35),f,.95)
for f,n in RF[:8]:put('mus',pluck(hz(n+12),.9),264+f,.30)
# --- 288-312 tension, the bar holds its breath
for f,g in((288,1.),(300,.9)):put('big',verb(TK,2.2,wet=.4),f,g)
for i,f in enumerate(range(288,309,3)):put('mus',bass(hz(1 if f>=300 else 0),.12,380),f,.42)
roll(294,309,.10,.62,TH,3.,1.);roll(300,309,.1,.5,pk(DF['tak']),1.5,.75);endat('mus',riser(.95,160,1700),309.4,.62)
# --- 312 launch, double weight on 312 and 336
for f in(312,336):
    put('big',verb(taiko(42,2.4,1.4),3.,wet=.5),f,1.2);put('mus',braam(D if f==312 else hz(1),2.0),f,.95);put('drum',KI,f,1.);put('big',cymbal(3.),f,.45)
beat(318,360,(0,3,6,10,12),(2,6,14,10),1.);groove(315,357,G2,.95);low(315,357,[0,0,1,0,4,1,0,0],1.2,1000);ost(315,357,OB,1.)
roll(351,360,.3,.8,TH,1.5,1.);endat('big',cymbal(1.,True),360,.4)
# --- 360 last word of the drums
for f,g,n in((360,1.2,0),(366,.95,0),(372,1.1,0)):put('big',verb(taiko(46 if f!=366 else 60,2.4,1.3),3.2,wet=.55),f,g);put('drum',KI,f,.95);put('drum',CL,f,.45)
put('mus',braam(D,3.2),360,.9);put('mus',verb(sum(pluck(hz(n+24),2.4,.6)*.5 for n in(0,7,12,16)),3.,wet=.6),372,.55);put('big',cymbal(3.4),372,.45)
groove(375,396,'tkttkktt',.45,False)
for f,g in((384,.95),(396,.0)):put('big',verb(taiko(40,2.6,1.),3.4,wet=.6),f,g)

t=np.arange(N+SR*4)/SR
mix=np.tanh(BUS['drum']*1.15)*.46+filt(BUS['mus'],'highpass',30)*.55+BUS['big']*.36
mix=filt(mix[:N],'highpass',26)*np.clip((END/FPS-t[:N])/.7,0,1)[:,None]**1.3
mix=np.tanh(mix*.62/np.percentile(np.abs(mix),99.5));mix*=10**(-1.5/20)/np.abs(mix).max()
if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    with tempfile.NamedTemporaryFile(suffix='.wav') as w:
        wavfile.write(w.name, SR, (mix * 32767).astype(np.int16))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w.name, '-c:a', 'libmp3lame', '-b:a', '160k', sys.argv[1]], check=True)
