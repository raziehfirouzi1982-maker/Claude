# word-by-word Persian captions, tied to the narration's word times
import numpy as np, cv2, math, os
from PIL import Image, ImageDraw, ImageFont
from film import *
D=os.path.dirname(os.path.abspath(__file__))+'/fonts/'
WHITE=(.965,.945,.91); CG=(.36,.90,.40); CR=(1.0,.31,.25); CA=(1.0,.72,.30); GOLD=(1.0,.88,.62)
_f={}
def font(n,s):
    k=(n,s)
    if k not in _f: _f[k]=ImageFont.truetype(D+n+'.ttf',s,layout_engine=ImageFont.Layout.RAQM)
    return _f[k]
_s={}
def sprite(txt,fn,size,pad=70):
    k=(txt,fn,size)
    if k not in _s:
        f=font(fn,size); x0,y0,x1,y1=f.getbbox(txt,direction='rtl',language='fa' if fn!='AmiriQuran' else 'ar',anchor='ls'); 
        im=Image.new('L',(x1-x0+2*pad,y1-y0+2*pad),0); ImageDraw.Draw(im).text((pad-x0,pad-y0),txt,font=f,fill=255,direction='rtl',language='fa' if fn!='AmiriQuran' else 'ar',anchor='ls')
        _s[k]=(np.asarray(im,np.float32)/255,pad-x0,pad-y0,f.getlength(txt,direction='rtl'))
    return _s[k]
# line = (y baseline, font, size, colour, [word indices], style)
L,M,B,X='Vazirmatn-Light','Vazirmatn-Medium','Vazirmatn-ExtraBold','Vazirmatn-Black'
def g(a,b,*lines): return (a,b,lines)
def ln(y,f,s,c,idx,st='w',sp=.27): return dict(y=y,f=f,s=s,c=c,i=list(idx),st=st,sp=sp)
W_=WORDS
GROUPS=[
 g(0,2.02, ln(345,M,84,WHITE,range(0,3)), ln(470,B,118,WHITE,range(3,6))),
 g(2.02,3.36, ln(330,M,95,WHITE,[6]), ln(530,X,212,CR,[7],'hit')),
 g(3.45,6.50, ln(330,M,79,WHITE,range(8,12)), ln(500,X,150,WHITE,[12,13],'k'), ln(655,X,150,CG,[14,15,16],'k')) if 0 else
 g(3.45,6.50, ln(315,M,81,WHITE,range(8,13)), ln(495,X,148,WHITE,[13,14],'k'), ln(640,X,132,CG,[15,16],'k')),
 g(6.50,8.26, ln(345,M,88,WHITE,[17]), ln(490,X,140,CG,[18,19,20],'k')),
 g(8.27,10.30, ln(345,M,84,WHITE,range(21,24)), ln(505,X,150,CR,[24,25],'k')),
 g(10.31,11.95, ln(345,M,84,WHITE,range(26,30)), ln(490,X,140,WHITE,[30],'k')),
 g(12.12,14.98, ln(330,M,79,WHITE,[31]), ln(465,X,122,CA,[32,33,34],'k'), ln(590,B,92,WHITE,[35,36])),
 g(20.74,22.36, ln(345,M,95,WHITE,[43,44]), ln(520,X,176,WHITE,[45],'hit')),
 g(22.36,24.87, ln(325,B,104,CR,[46,47]), ln(450,M,84,WHITE,range(48,52)), ln(590,X,136,CA,[52],'k')),
 g(24.87,27.26, ln(335,X,128,CG,[53,54],'k'), ln(480,X,116,WHITE,[55,56,57],'k')),
 g(27.30,29.74, ln(325,M,86,WHITE,[58,59]), ln(450,B,118,WHITE,[60]), ln(575,M,90,WHITE,range(61,66))),
 g(29.75,31.28, ln(320,M,88,WHITE,[66]), ln(500,X,190,CR,[67],'hit'), ln(620,M,88,WHITE,[68])),
 g(31.32,34.06, ln(330,B,108,WHITE,[69,70,71]), ln(460,M,86,WHITE,[72,73]), ln(590,X,126,CA,[74,75],'k')),
 g(34.08,34.93, ln(500,X,220,CG,[76],'hit')),
 g(34.93,38.50, ln(320,M,84,WHITE,[77,78]), ln(450,X,118,WHITE,range(79,82),'k'), ln(575,M,86,WHITE,range(82,86)), ln(700,B,100,CA,[86,87])),
 g(38.50,39.86, ln(330,M,95,WHITE,[88]), ln(520,X,200,CR,[89],'hit')),
 g(39.88,42.13, ln(330,B,112,WHITE,[90,91],'k'), ln(505,X,176,CG,[92],'hit')),
 g(42.13,45.50, ln(320,M,84,WHITE,range(93,96)), ln(455,X,112,CA,[96,97],'k'), ln(580,B,88,WHITE,range(98,101))),
 g(45.60,47.02, ln(370,B,96,WHITE,range(101,106))),
 g(47.02,48.54, ln(330,X,118,WHITE,[106,107],'k'), ln(470,X,118,CA,[108,109],'k')),
 g(48.56,50.52, ln(320,B,92,WHITE,[110,111,112]), ln(470,X,140,CG,[113,114],'k')),
 g(50.53,53.42, ln(320,B,92,WHITE,[115,116]), ln(470,X,140,CR,[117,118],'k')),
]
VERSE=[dict(y=470,s=170,i=[37+1]),dict(y=720,s=104,i=[39,40,41,42])]
SOURCE=g(53.5,99,ln(1300,M,54,WHITE,range(119,121)),ln(1392,M,74,GOLD,range(121,125)))
def place(line):
    """RTL layout, centred; returns [(word index, x origin)]"""
    ws=[(i,sprite(W_[i][0],line['f'],line['s'])) for i in line['i']]; sp=line['s']*line['sp']; tot=sum(s[3] for _,s in ws)+sp*(len(ws)-1); x=W/2+tot/2; o=[]
    for i,s in ws: x-=s[3]; o.append((i,x)); x-=sp
    return o,tot
class Layer:
    def __init__(s): s.a=np.zeros((H,W),np.float32); s.c=np.zeros((H,W,3),np.float32); s.glow=np.zeros((H//4,W//4,3),np.float32)
def draw(Ly,txt,fn,size,col,x,y,al,sc=1.,blur=0.,rot=0.,glow=0.,sx=1.):
    a,ox,oy,wd=sprite(txt,fn,size); cx,cy=ox+wd/2,oy-size*.33
    c,s=math.cos(rot),math.sin(rot); M=np.array([[c*sc*sx,-s*sc,0],[s*sc*sx,c*sc,0]],np.float32); M[:,2]=(x+wd/2,y-size*.33)-M[:,:2]@np.array([cx,cy])
    h,w=a.shape; q=(M[:,:2]@np.array([[0,w,0,w],[0,0,h,h]]))+M[:,2:]; b=int(blur*3+3)
    x0,y0=int(max(0,q[0].min()-b)),int(max(0,q[1].min()-b)); x1,y1=int(min(W,q[0].max()+b+1)),int(min(H,q[1].max()+b+1))
    if x1<=x0 or y1<=y0 or al<=.003: return
    M[:,2]-=(x0,y0); r=cv2.warpAffine(a,M,(x1-x0,y1-y0),flags=cv2.INTER_AREA if sc<.8 else cv2.INTER_CUBIC); 
    if blur>.3: r=cv2.GaussianBlur(r,(0,0),blur)
    r=clamp(r)*al; A=Ly.a[y0:y1,x0:x1]; C=Ly.c[y0:y1,x0:x1]; C[:]=C*(1-r[...,None])+np.array(col,np.float32)*r[...,None]; A[:]=A*(1-r)+r
    if glow>0:
        g=cv2.warpAffine(a,(M+np.array([[0,0,x0],[0,0,y0]]))/4,(W//4,H//4),flags=cv2.INTER_AREA); Ly.glow+=g[...,None]*np.array(col,np.float32)**2.2*glow*al
def captions(t,Ly):
    for a,b,lines in GROUPS+[SOURCE]:
        if t<a-.15 or t>b+.02: continue
        nl=len(lines)
        for li,line in enumerate(lines):
            pos,tot=place(line); fit=min(1.,960/tot)
            ex=lin(t,b-.19,b); ex=float(inCubic(ex)) if b<90 else 0
            for k,(i,x) in enumerate(pos):
                w,ts,te=W_[i]; ts=max(ts-.07,a if a>0 else -.2); 
                if t<ts: continue
                d=t-ts; st=line['st']; col=line['c']
                xf=W/2+(x-W/2)*fit
                if st=='hit':      # slam: big → 1 with squash, settle
                    e=float(outExpo(lin(d,0,.30))); sc=1+1.1*(1-e)-.05*math.exp(-9*d)*math.sin(26*d)*(d>.12); al=float(lin(d,0,.07)); bl=16*(1-e); dy=0; gl=.55*al*(1+1.5*math.exp(-5*d)); sxx=1+.05*math.exp(-10*d)*math.sin(30*d); ro=0
                elif st=='k':      # keyword: rises with overshoot
                    e=float(spring(d,1.7,8.5)); sc=.72+.28*e; al=float(lin(d,0,.13)); bl=12*(1-float(outExpo(lin(d,0,.28)))); dy=44*(1-e); gl=.35*al*(1+1.2*math.exp(-5*d)); sxx=1; ro=0
                else:
                    e=float(outExpo(lin(d,0,.42))); sc=.94+.06*e; al=float(outCubic(lin(d,0,.22))); bl=9*(1-e); dy=24*(1-e); gl=0; sxx=1; ro=0
                if col is WHITE: gl*=.35
                sc*=fit*(1+.018*float(smooth(lin(t,a,min(b,a+4)))))    # quiet push-in
                draw(Ly,w,line['f'],line['s'],col,xf-(sprite(w,line['f'],line['s'])[3]*(1-fit))/2,line['y']+dy-26*ex,al*(1-ex),sc*(1+.03*ex),bl+10*ex,ro,gl,sxx)
def verse(t,Ly):
    """the ayah: only soft light, no shake, nothing crosses it"""
    if t<16.6 or t>21: return
    out=1-float(smooth(lin(t,20.36,20.60)))
    for l in VERSE:
        line=dict(f='AmiriQuran',s=l['s'],i=l['i'],sp=.22); pos,tot=place(line)
        for i,x in pos:
            w,ts,te=W_[i]; d=t-ts+.05
            if d<0: continue
            e=float(outCubic(lin(d,0,.75))); draw(Ly,w,'AmiriQuran',l['s'],GOLD,x,l['y']+12*(1-e),e*out,1.,7*(1-e),0,.30*e*out)
if __name__=='__main__':
    for a,b,ls in GROUPS: 
        for l in ls: print(round(place(l)[1]),[W_[i][0] for i in l['i']])
    for l in VERSE: print(l['i'],[W_[i][0] for i in l['i']],place(dict(f='AmiriQuran',s=l['s'],i=l['i'],sp=.22))[1])
    print([W_[i][0] for i in range(119,125)])
