# «سنگر» replaces «هیئت»: frames J0..J1-1 only. usage: python3 sangar.py outdir t1 t2 …   (PLATES_G = plate folder)
import os,sys; os.environ.setdefault('PLATES','../pl_final')
import comp, typo, sceneG_def as SG
from comp import *
J0,J1=936,1202; PG=os.environ.get('PLATES_G','../pl_g')
D_=31.33          # take 1 → film time
NEW=[('یه',.144,.2),('سنگر',.24,.72),('خالی',.76,1.04),('بود',1.08,1.2),('و',1.24,1.28),('تو',1.36,1.44),('پُرش',1.48,1.84),('کردی؟',1.92,2.42),('ایول!',2.76,3.40),
 ('ولی',3.68,3.88),('اگه',3.92,4.16),('همه',4.24,4.48),('تو',4.56,4.64),('یه',4.72,4.84),('سنگرین',4.88,5.36),('و',5.44,5.52),('خط',5.64,5.76),('از',5.84,5.92),('بغل',5.96,6.24),('خالیه؟',6.28,6.95),('بازم',7.2,7.52),('خُسران.',7.6,8.10)]
n0=len(typo.W_); typo.W_+= [(w.rstrip('.') ,a+D_,b+D_) for w,a,b in NEW]; I=lambda a,b:range(n0+a,n0+b)
ln,g,L,M,B,X=typo.ln,typo.g,typo.L,typo.M,typo.B,typo.X; WH=typo.WHITE
typo.GROUPS=[q for q in typo.GROUPS if not (31.3<q[0]<39.8)]+[
 g(31.40,34.00, ln(335,B,112,WH,I(0,4)), ln(455,M,86,WH,I(4,6)), ln(618,X,140,typo.CA,I(6,8),'k')),
 g(34.02,34.95, ln(500,X,220,typo.CG,I(8,9),'hit')),
 g(34.96,38.48, ln(315,M,84,WH,I(9,11)), ln(440,X,116,WH,I(11,15),'k'), ln(562,M,86,WH,I(15,19)), ln(690,X,128,typo.CR,I(19,20),'k')),
 g(38.49,39.86, ln(330,M,95,WH,I(20,21)), ln(520,X,200,typo.CR,I(21,22),'hit')),
]
P3=np.array(SG.P3)
def plateG(t,fz,fs):
    pl=comp.PL; comp.PL=PG
    try: return comp.plate('G',t,None,FOG,fz,fs)
    finally: comp.PL=pl
def scene_G(t):
    img,Z=plateG(t,14.5+9*float(smooth(lin(t,34.9,36.6))),9); cam=SG.camera; yy=np.linspace(0,1,H,dtype=np.float32)[:,None,None]
    img=img*(.17+.83*smooth(clamp((yy-.30)/.16))); _m=1-smooth(clamp((yy-.33)/.08)); img=img/(1+7*_m*img.max(2,keepdims=True))
    if t<31.8:       # the last smoke of the shield, exactly as in scene_C
        n=30000; P=once('c2',lambda:in_poly(SC.SHIELD,n,61)*.8); TL=once('c2t',lambda:28.55+1.75*rs(62).random(n)); Q=np.c_[P+np.array(SC.P2),np.full(n,.42)]
        img=pour(t,Q,TL,cam,None,img,h=5.2,fall=.74,size=.015,top=(8.5,1.0),seed=61,gain=.34,bounce=0.); img=slide(img,t,cam,Z,Q,TL,SC.P2,63)
    if 32.0<t<34.6:  # life runs along the empty trench and fills it
        n=36000; P=once('g3',lambda:in_poly(SG.PITS,n,71)); a=P@SG.U; TL=once('g3t',lambda:32.78+1.12*clamp((2.3-a)/4.6)+.07*rs(72).normal(size=n)); img=pour(t,np.c_[P+P3,np.full(n,-.34)],TL,cam,None,img,h=5.2,fall=.74,size=.015,top=(8.5,1.0),seed=71,gain=.60)
    if 34.0<t<36.6:
        k=float(smooth(lin(t,34.05,34.35))*(1-smooth(lin(t,35.6,36.5)))); p=P3; img=motes(img,t,cam,None,(p[0]-2.2,p[0]+2.2,p[1]-1.2,p[1]+1.3,0,2.6),450,GR*k,76,.9,.011,1.6); d=t-34.06
        if 0<d<.9: img=ring3(img,cam,(p[0],p[1],.05),1.0+7.5*float(outCubic(lin(d,0,.9))),GR*.9*(1-d/.9)**3,.08)
    if 36.9<t:       # what the crowd leaves open: something low and red walks through the empty flank
        n=46000; r=once('fk',lambda:rs(300).random((n,4))); gs=once('fkg',lambda:rs(301).normal(size=(n,3))); te=once('fkt',lambda:36.75+3.1*rs(302).random(n)); ag=t-te; L_=2.4; s=(ag>0)&(ag<L_)
        if s.any():
            ct=once('fkc',lambda:np.where(r[:,0]<.55,-1.0,-2.05)*SG.STEP); src=once('fks',lambda:np.c_[P3+(ct+gs[:,0]*.75)[:,None]*SG.U+(3.4+gs[:,1]*.55)[:,None]*SG.V,.30+.25*r[:,2]])
            q=smoke(src[s],ag[s],te[s],.10,.85,1.0,2.5,None); tr=(3.1+1.2*r[s,3])*ag[s]*(1-.10*ag[s]); q[:,:2]-=tr[:,None]*SG.V; low=np.abs((q[:,:2]-P3)@SG.V)<.7; q[:,2]=np.maximum(q[:,2]-.25*low,.05)
            x,y,z=project(q,cam(t)); f=(H/2)/math.tan(SG.FOV/2); u=ag[s]/L_; al=1.15*smooth(clamp(u/.22))*(1-smooth(clamp((u-.55)/.45))); rad=(.16+.20*u)*f/z
            img=smoke_layer(img,x,y,rad,al*(1.15*f/z)**2/n*2.2,RD*.55,z,None,.62,.9)
    if 36.3<t<40.6:  # one more pour into the trench that has no room
        n=30000; P=once('g4',lambda:in_poly(SG.PITS,n,81)*.92); TL=once('g4t',lambda:37.0+2.0*rs(82).random(n)); Q=np.c_[P+P3,np.full(n,.30)]; img=pour(t,Q,TL,cam,None,img,h=9,fall=.9,size=.018,top=(10,1.),seed=81,gain=.30,bounce=0.); img=slide(img,t,cam,None,Q,TL,P3,83,1.2,.022,40.6)
    k=float(inCubic(lin(t,39.45,40.05)))
    if k>0: img=veil(img,t,k)
    return img.astype(np.float32)
_sc=comp.scene_C
comp.scene_C=lambda t: scene_G(t) if J0<=round(t*FPS)<J1 else _sc(t)
if __name__=='__main__':
    from PIL import Image; o=sys.argv[1]; os.makedirs(o,exist_ok=True)
    for a in sys.argv[2:]:
        i=round(float(a)*FPS); Image.fromarray(comp.frame(i/FPS)).save(f'{o}/f_{i:05d}.png',compress_level=1)
