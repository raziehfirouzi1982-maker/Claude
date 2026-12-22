"""Tileable PBR maps + print decals for the Rahvar Samaneh Arman kit. Run: python3 textures.py  -> tex/*.png
1 world unit = 87 mm. Tile sizes (units) are in TILE and are what lib.py uses for UVs."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter as gf, zoom as nz
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'tex'); os.makedirs(OUT,exist_ok=True)
rng=np.random.default_rng(7)
def save(n,a,q=None):
    a=np.clip(a,0,1); im=Image.fromarray((a*255+.5).astype(np.uint8))
    im.save(os.path.join(OUT,n+('.jpg' if q else '.png')),**({'quality':q,'subsampling':0} if q else {'optimize':True}))
def normal(h,px,strength=1.0):
    """height in world units, px = world units per pixel (tileable)"""
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*px)*strength; dy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*px)*strength
    n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); return n*.5+.5
def noise(S,sig,sy=None):
    n=gf(rng.standard_normal((S,S)),(sy or sig,sig),mode='wrap'); return n/n.std()
def orm(rough,metal=0.):
    r=np.broadcast_to(rough,rough.shape); return np.dstack([np.ones_like(r),r,np.broadcast_to(metal,r.shape)])
S=1024
# ---- powder coat: orange peel (~1.2 mm) ----
h=noise(S,5)-noise(S,11)*.6; h=h/h.std(); px=.9/S
save('powder_n',normal(h*.00030,px),92)
save('powder_orm',orm(np.clip(.40+.03*noise(S,3),.2,.7)),90)
# ---- PVC coated mesh (staggered oval holes, 32 x 44 per tile of .9 x .9) ----
nx,ny=32,44; yy,xx=np.mgrid[0:S,0:S]/S
def mesh():
    r=yy*ny; row=np.floor(r); fy=r-row-.5; off=(row%2)*.5
    c=xx*nx+off; fx=c-np.floor(c)-.5
    def hole(dx,dy): return np.exp(-((dx/.27)**2+(dy/.30)**2)**1.6)
    hl=hole(fx,fy)
    # horizontal yarn: bright lozenge between holes, vertical yarn dips
    yarn=.5+.5*np.cos(2*np.pi*(fx+.5)); weft=np.cos(np.pi*fy)**2
    return hl,yarn,weft
hl,yarn,weft=mesh(); var=noise(S,14)*.5+noise(S,60)*.5
H=(1-hl)*(.62+.38*yarn*weft)
px=.9/S; save('mesh_n',normal(gf(H,1.6,mode='wrap')*.0052,px),92)
alb=.016+.027*(1-hl)*(.55+.45*yarn*weft)+.0025*var; alb=np.where(hl>.5,alb*.35,alb); alb=gf(alb,.8,mode='wrap')
lin2s=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,0,1)**(1/2.4)-.055)
save('mesh_c',lin2s(np.dstack([alb*1.05,alb,alb*.98])),92)
save('mesh_orm',orm(np.clip(.31+.55*hl+.04*var,.2,.95)),90)
# ---- plain black lining / gusset fabric (fine plain weave) ----
k=96; w=np.sin(np.pi*xx*k)**2*((np.floor(xx*k)+np.floor(yy*k))%2)+np.sin(np.pi*yy*k)**2*((np.floor(xx*k)+np.floor(yy*k)+1)%2)
save('plain_n',normal(gf(w,1.2,mode='wrap')*.0022,.9/S),92)
a=.012+.009*w+.001*var; save('plain_c',lin2s(np.dstack([a*1.04,a,a*.98])),90)
# ---- blue satin nylon twill (diagonal wale ~1 mm) ----
n=48; ph=(xx*n-yy*n); tw=.5+.5*np.cos(2*np.pi*ph); fine=.5+.5*np.cos(2*np.pi*(yy*160-xx*80))
hh=tw*.85+fine*.15; slub=noise(S,2,1)*.12+noise(S,1.2,7)*.12
mot=noise(S,1.6)*.7+noise(S,5)*.25; cr=noise(S,20)*.3+noise(S,34)*1.1; save('blue_n',normal(gf(hh+slub,.8,mode='wrap')*.0016*1.5+cr*.0004,.9/S),92)
brk=noise(S,1.8); m=np.clip(.80+.62*(tw-.5)*np.clip(1+.55*brk,0,2)+.10*slub+.10*mot,.22,1.9)
base=np.array([.0085,.080,.46]); save('blue_c',lin2s(np.dstack([m*base[0],m*base[1],m*base[2]])),93)
b2=np.array([.0065,.030,.31]); save('blue_lid_c',lin2s(np.dstack([m*b2[0],m*b2[1],m*b2[2]])),93)   # the device-bag lid is a darker navy cloth
save('blue_orm',orm(np.clip(.42-.10*(tw-.5)+.05*slub-.05*mot,.2,.8)),90)
# ---- webbing / binding: ribs across the tape. u = across (0..1), v tile = .24 unit = 16 ribs ----
Sx,Sy=256,512; y,x=np.mgrid[0:Sy,0:Sx]; u=x/Sx; v=y/Sy
rib=np.abs(np.sin(np.pi*v*16+.10*np.sin(2*np.pi*u*9)))**.8; edge=np.exp(-((u-.045)/.018)**2)+np.exp(-((u-.955)/.018)**2)
yar=.5+.5*np.cos(2*np.pi*u*34)
hw=rib*(.8+.2*yar)
def normal2(h,pxu,pxv):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))/(2*pxu); dy=(np.roll(h,-1,0)-np.roll(h,1,0))/(2*pxv)
    n=np.dstack([-dx,dy,np.ones_like(h)]); n/=np.linalg.norm(n,axis=2,keepdims=True); return n*.5+.5
save('web_n',normal2(gf(hw,(1.2,1),mode='wrap')*.0036,.33/Sx,.24/Sy),92)
a=(.005+.027*rib*(.75+.25*yar))*(1-.35*edge); save('web_c',lin2s(np.dstack([a*1.05,a,a*.98])),92)
# ---- textured grey powder on the panel frame ----
g=noise(S,1.6); g2=noise(S,5); px=.9/S
save('frame_n',normal((g*.6+g2*.6)*.00055,px),92)
m=.33+.024*g+.012*g2; sp=(noise(S,1.0)>2.6)*.16; m=np.clip(m+sp,0,1); save('frame_c',lin2s(np.dstack([m*1.03,m*.985,m*.93])),92)
save('frame_orm',orm(np.clip(.52+.05*g-.5*sp,.15,.8),.35),90)
# ---- moulded plastic grain ----
g=noise(S,1.3); save('grain_n',normal(g*.00030,.9/S),90)
# ---- zipper coil: v along, 16 teeth per .24 ----
z=np.abs(np.sin(np.pi*v*16)); mid=np.exp(-((u-.5)/.17)**4); hz=z*mid
save('zip_n',normal2(gf(hz,(1,2),mode='wrap')*.010,.14/Sx,.24/Sy),92)
a=.012+.03*z*mid; save('zip_c',lin2s(np.dstack([a,a,a])),90)

# ================= SOLAR HALF (glass area incl. white margin) =================
# measured on photo 11, rectified: units of the 5.0 x 3.82 half, frame face .105
def solar(PX=820):
    W,Hh=5.0-.21,3.82-.21; w,h=int(W*PX),int(Hh*PX); im=Image.new('RGB',(w,h),(236,234,235)); d=ImageDraw.Draw(im)
    met=Image.new('L',(w,h),0); dm=ImageDraw.Draw(met); rg=Image.new('L',(w,h),70); dr=ImageDraw.Draw(rg)
    r=np.random.default_rng(3); P=lambda v:int(round(v*PX))
    x0=.310-.105; y0=.339-.105; pw,ph=1.4615,1.609; cw,ch=1.449,1.578; cf=.166; ng=6; gp=.0205
    sw=(cw-gp*(ng-1))/ng
    for q in range(3):
        for s in range(2):
            X,Y=x0+q*pw,y0+s*ph
            for i in range(ng):
                a=X+i*(sw+gp); b=a+sw; t=int(17+r.integers(-3,4)); col=(t,t+1,t+6)
                # chamfer polygon clipped to strip
                def top(x): 
                    dl=x-X; dr_=X+cw-x; m=min(dl,dr_); return max(0,cf-m)
                xs=[a]+[x for x in (X+cf,X+cw-cf) if a<x<b]+[b]
                poly=[(P(x),P(Y+top(x))) for x in xs]+[(P(x),P(Y+ch-top(x))) for x in reversed(xs)]
                d.polygon(poly,fill=col); dr.polygon(poly,fill=46)
                # vertical fingers
                n=13
                for k in range(1,n):
                    x=a+sw*k/n; d.line([(P(x),P(Y+top(x))+3),(P(x),P(Y+ch-top(x))-3)],fill=(40,42,48),width=2)
                # thin light border of the cut cell
                d.line(poly+[poly[0]],fill=(58,60,64),width=2)
            for bb in (.262,.790,1.318):
                for i in range(ng):   # ribbons: one short wavy piece per strip
                    a=X+i*(sw+gp)-.02; b=a+sw+gp+.03; yb=Y+bb+r.normal(0,.0045); y2=yb+r.normal(0,.004); th=.0195
                    pts=[(P(a),P(yb-th/2)),(P(b),P(y2-th/2)),(P(b),P(y2+th/2)),(P(a),P(yb+th/2))]
                    g=int(205+r.integers(-18,20)); d.polygon(pts,fill=(g,g,g-2)); dm.polygon(pts,fill=215); dr.polygon(pts,fill=72)
                    d.line([pts[3],pts[2]],fill=(120,120,120),width=2)
    im=im.filter(ImageFilter.GaussianBlur(.7)); im.save(os.path.join(OUT,'solar_c.jpg'),quality=90,subsampling=0)
    m=np.asarray(met)/255.; rr=np.asarray(rg)/255.; o=np.dstack([np.ones_like(m),rr*1.0,m]); 
    Image.fromarray((o*255).astype(np.uint8)).resize((w//2,h//2),Image.LANCZOS).save(os.path.join(OUT,'solar_orm.jpg'),quality=88)
solar()
print('ok')
