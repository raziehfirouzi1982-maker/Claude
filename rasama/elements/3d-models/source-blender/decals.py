"""Printed graphics (alpha PNGs). Positions measured on rectified product photos."""
import numpy as np, os, math
from PIL import Image, ImageDraw, ImageFont, ImageFilter
HERE=os.path.dirname(os.path.abspath(__file__)); OUT=os.path.join(HERE,'tex')
SS=2
class Cv:
    """canvas in world units; origin = top-left (x right, y down). Draws an 8-bit coverage mask."""
    def __init__(s,x0,y0,w,h,ppu): s.x0,s.y0,s.w,s.h,s.k=x0,y0,w,h,ppu*SS; s.im=Image.new('L',(round(w*s.k),round(h*s.k)),0); s.d=ImageDraw.Draw(s.im)
    def p(s,x,y): return ((x-s.x0)*s.k,(y-s.y0)*s.k)
    def poly(s,pts,v=255): s.d.polygon([s.p(*q) for q in pts],fill=v)
    def line(s,pts,w,v=255,cap=True):
        q=[s.p(*a) for a in pts]; W=w*s.k
        s.d.line(q,fill=v,width=max(1,round(W)),joint='curve')
        if cap:
            for (x,y) in (q[0],q[-1]): s.d.ellipse((x-W/2,y-W/2,x+W/2,y+W/2),fill=v)
    def dot(s,x,y,r,v=255): a,b=s.p(x,y); R=r*s.k; s.d.ellipse((a-R,b-R,a+R,b+R),fill=v)
    def ring(s,x,y,r,w): s.dot(x,y,r+w/2); s.dot(x,y,r-w/2,0)
    def mask(s,m,x,y,w,h):
        """paste coverage mask m into the box"""
        a,b=s.p(x,y); W,H=max(1,round(w*s.k)),max(1,round(h*s.k)); t=Image.new('L',s.im.size,0); t.paste(m.resize((W,H),Image.LANCZOS),(round(a),round(b)))
        s.im=Image.fromarray(np.maximum(np.asarray(s.im),np.asarray(t))); s.d=ImageDraw.Draw(s.im)
    def save(s,name,rgb):
        a=s.im.resize((s.im.width//SS,s.im.height//SS),Image.LANCZOS); o=Image.new('RGBA',a.size,(*rgb,0)); o.putalpha(a); o.save(os.path.join(OUT,name+'.png'),optimize=True); print(name,o.size)
def arc(cx,cy,r,a0,a1,n=24): return [(cx+r*math.cos(math.radians(a0+(a1-a0)*i/n)),cy+r*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]
def rrect(x0,y0,x1,y1,r): return arc(x1-r,y0+r,r,-90,0)+arc(x1-r,y1-r,r,0,90)+arc(x0+r,y1-r,r,90,180)+arc(x0+r,y0+r,r,180,270)
def glyph(font,t,size=600):
    f=ImageFont.truetype(os.path.join(HERE,'fonts',font),size); b=f.getbbox(t); m=Image.new('L',(b[2]-b[0],b[3]-b[1]),0); ImageDraw.Draw(m).text((-b[0],-b[1]),t,font=f,fill=255); return m
# ---- logo: polygons for the panels, traced sun, traced wordmark ----
_l=Image.open(os.path.join(HERE,'img','logo-rahvar.jpg')).convert('RGB'); _a=np.asarray(_l.resize((_l.width*3,_l.height*3),Image.LANCZOS)).astype(float)
def _cov(col):
    """coverage of an ink colour over white, by projection"""
    c=np.array(col,float); d=255-c; t=((255-_a)@d)/(d@d); return Image.fromarray((np.clip((t-.28)/.44,0,1)*255).astype(np.uint8))
NAVY=_cov((46,45,121)); GOLD=_cov((243,166,52))
def crop(m,b): return m.crop(tuple(int(v*3) for v in b))
SUN=(652,344,1022,716); WORD=(186,808,1098,948); MARK=(42,334,1241,723)
CH=[]
for x in (42,240,437):
    CH+= [[(x+88,334),(x+(265 if x<400 else 268),334),(x+177,520),(x,520)],[(x,537),(x+177,537),(x+(265 if x<400 else 268),723),(x+88,723)]]
CH+=[[(968,334),(1153,334),(1241,520),(1060,520)],[(1060,537),(1241,537),(1153,723),(968,723)]]
def logo(c,x,y,w,word=None):
    """mark with left tip x, top y, width w; word=(x,y,w) box for the wordmark"""
    k=w/(MARK[2]-MARK[0]); T=lambda p:(x+(p[0]-MARK[0])*k,y+(p[1]-MARK[1])*k)
    for q in CH: c.poly([T(p) for p in q])
    s=T(SUN[:2]); c.mask(crop(GOLD,SUN),s[0],s[1],(SUN[2]-SUN[0])*k,(SUN[3]-SUN[1])*k)
    if word: c.mask(crop(NAVY,WORD),word[0],word[1],word[2],word[2]*(WORD[3]-WORD[1])/(WORD[2]-WORD[0])*word[3])
def zline(xl,yl,xb,yt,xr,rise,r=.055):
    """the long line: low part, slanted step, high part, rounded joints"""
    P=[(xl,yl),(xb,yl),(xb+rise,yt),(xr,yt)]; out=[P[0]]
    for i in (1,2):
        a,b,c=np.array(P[i-1]),np.array(P[i]),np.array(P[i+1]); u=(a-b)/np.linalg.norm(a-b); v=(c-b)/np.linalg.norm(c-b)
        p0,p2=b+u*r,b+v*r; out+=[tuple((1-t)**2*p0+2*t*(1-t)*b+t*t*p2) for t in np.linspace(0,1,14)]
    return out+[P[3]]
INK=(10,13,17)
if __name__=='__main__':
    # FRONT: x from left edge, y from top edge of the 3.0 x 2.48 face
    c=Cv(.12,1.90,2.78,.54,1400); q=1/320.
    for g,(x0,x1) in zip('192',((.0325+.1125,.1275+.1125),(.1475+.1125,.281+.1125),(.299+.1125,.429+.1125))): c.mask(glyph('Anton-Regular.ttf',g),x0,2.120,x1-x0,.225)
    c.mask(glyph('Anton-Regular.ttf','Wh'),.3775,1.995,.164,.0965)
    c.line(zline(190*q,740.5*q,607*q,616.5*q,916*q,75*q,.07),.0285)
    logo(c,671.5*q,647.5*q,244.5*q,(699*q,744.5*q,187*q,.92)); c.save('decal_front',INK)
    # GAUGE icons (on the acrylic): origin at slot left, y down to slot top
    c=Cv(0,0,.46,.075,2600)
    c.poly([(.062,.004),(.076,.004),(.071,.024),(.079,.026),(.056,.062),(.061,.036),(.053,.034)])
    c.poly(arc(.137,.018,.013,150,390)+[(.140,.062),(.134,.062)])
    for x,w,h0,h1 in((.215,.032,.004,.016),(.268,.036,.018,.033),(.325,.038,.034,.050),(.383,.040,.052,.070)): c.poly([(x,.066),(x,.066-h0),(x+w,.066-h1),(x+w,.066)])
    c.save('decal_gauge',INK)
    # RIGHT SIDE: x = from front edge (0..45), y from the underside of the top flange (0..2.38)
    D=lambda py:(858-py)/810*.85; Y=lambda px:px/810; w=.016
    c=Cv(0,0,.45,2.38,900)
    def box(x0,x1,yf,yr,r,g0,g1):
        a=rrect(D(yf),Y(x0),D(yr),Y(x1),r); X=D(yf)
        pts=[(X,Y(g0)),(X,Y(x0)+r)]+arc(X+r,Y(x0)+r,r,180,270)+arc(D(yr)-r,Y(x0)+r,r,-90,0)+arc(D(yr)-r,Y(x1)-r,r,0,90)+arc(X+r,Y(x1)-r,r,90,180)+[(X,Y(g1))]
        c.line(pts,w,cap=False)
    box(58,428,689,477,.05,157,317); box(950,1360,735,477,.05,1057,1254)
    def vtext(t,px,py,L,th):
        m=glyph('LiberationSans-Bold.ttf',t).rotate(90,expand=True); W,Hh=th,L; c.mask(m,D(py)-W/2,Y(px)-Hh/2,W,Hh)
    vtext('QC 3.0',153,611,.130,.045); vtext('QC 3.0',332,611,.130,.045); vtext('12VDC max4A',1147,665,.283,.041); vtext('15VDC max3A',1636,686,.287,.041)
    for px in (726,866,1641): c.ring(D(566),Y(px),.0645,.0155)
    # usb trident (axis along the box gap)
    X=D(687); c.line([(X,Y(290)),(X,Y(196))],.0085); c.poly([(X,Y(170)),(X-.0115,Y(200)),(X+.0115,Y(200))]); c.dot(X,Y(290),.0135)
    c.line([(X,Y(275)),(X+.026,Y(243)),(X+.030,Y(222))],.0075); c.poly([(X+.020,Y(222)),(X+.040,Y(222)),(X+.040,Y(206)),(X+.020,Y(206))])
    c.line([(X,Y(268)),(X-.024,Y(246)),(X-.029,Y(232))],.0075); c.dot(X-.031,Y(229),.0095)
    # siren (pointing up in the upright photo): base bar + dome + rays
    X=D(748); y=lambda px:Y(px)
    c.poly([(X-.040,y(752)),(X+.040,y(752)),(X+.040,y(764)),(X-.040,y(764))])
    c.poly([(X-.032,y(747))]+[(X-.032,y(722))]+[(X+a,y(722)-b) for a,b in arc(0,0,.032,180,360)[::1] and [(.032*math.cos(math.radians(t)),.032*math.sin(math.radians(t))) for t in range(180,-1,-12)]]+[(X+.032,y(747))])
    for a0 in (0,38,-38,82,-82):
        t=math.radians(a0-90); cx,cy=X,y(722); c.line([(cx+.043*math.cos(t),cy+.043*math.sin(t)),(cx+.059*math.cos(t),cy+.059*math.sin(t))],.0062)
    # crescent + ball
    X0,Y0=D(748),y(862); t=Cv(0,0,.45,2.38,900); t.dot(X0+.012,Y0-.022,.052); t.dot(X0+.040,Y0-.045,.052,0); t.dot(D(775),y(888),.0235,0); 
    c.im=Image.fromarray(np.maximum(np.asarray(c.im),np.asarray(t.im))); c.d=ImageDraw.Draw(c.im); c.dot(D(777),y(888),.0195)
    # bulb with rays
    X,Yc=D(748),y(1160); a=arc(X+.006,Yc,.032,-120,120); c.line([(X-.026,Yc-.014),(X-.012,Yc-.028)]+a[::1]+[(X-.012,Yc+.028),(X-.026,Yc+.014),(X-.026,Yc-.014)],.0072)
    c.line([(X-.036,Yc-.009),(X-.036,Yc+.009)],.0065)
    for s in(-1,1): c.line([(X+.004,Yc+s*.070),(X+.004,Yc+s*.099)],.0055); c.line([(X-.030,Yc+s*.040),(X-.041,Yc+s*.054)],.0055); 
    # adapter
    X,Yc=D(770),y(1645); c.poly([(X-.030,Yc-.038),(X+.022,Yc-.038),(X+.034,Yc-.024),(X+.034,Yc+.024),(X+.022,Yc+.038),(X-.030,Yc+.038)])
    for s in(-1,1): c.line([(X+.034,Yc+s*.012),(X+.056,Yc+s*.012)],.006)
    c.line([(X-.022,Yc-.036),(X-.022,Yc-.060)]+arc(X-.038,Yc-.060,.016,0,-90)+arc(X-.050,Yc-.058,.018,-90,-180)+[(X-.068,Yc+.020)],.0062)
    c.poly([(X-.079,Yc+.014),(X-.057,Yc+.014),(X-.057,Yc+.040),(X-.079,Yc+.040)]); c.line([(X-.068,Yc+.04),(X-.068,Yc+.054)],.0055)
    c.save('decal_right',INK)
    # LEFT connector plate: r = .21, light print on black
    c=Cv(0,0,.42,.42,1200)
    for i in range(3):
        for j in range(3): x,y0=.185+i*.018,.030+j*.022; c.poly([(x,y0),(x+.013,y0),(x+.013,y0+.017),(x,y0+.017)])
    for t,yy,L in(('5-24 V DC',.327,.140),('MAX 50W',.358,.135)): c.mask(glyph('LiberationSans-Regular.ttf',t),.21-L/2,yy,L,.021)
    c.save('decal_plate',(196,200,196))
    # BIG BAG FLAP: cloth coordinates (x, s) of bags.PRINT ; slogan traced from photo 02
    x0,x1,s0,s1=-1.52,1.40,.80,1.52; c=Cv(x0,s0,x1-x0,s1-s0,1100)
    c.line(zline(-1.457,1.462,.170,.868,1.335,.255,.075),.046)
    logo(c,.515,.965,.868,(.655,1.292,.665,1.0))
    sl=Image.open(os.path.join(HERE,'img','slogan.png')).convert('L'); ky=1.12; c.mask(sl,-1.195,.945-.02+80/1680*ky,2160/1680,600/1680*ky)
    c.save('decal_flap',(222,224,222))
    # screen print on twill: fine diagonal grain and tiny pores
    p=os.path.join(OUT,'decal_flap.png'); a=np.asarray(Image.open(p)).copy(); h,w=a.shape[:2]; y,x=np.mgrid[0:h,0:w]; g=np.random.default_rng(4).standard_normal((h//3+1,w//3+1)).repeat(3,0).repeat(3,1)[:h,:w]
    k=np.clip(.93+.07*np.cos(2*np.pi*(x+y)/20.6)+.045*g,.6,1.08)[...,None]; a[...,:3]=np.clip(a[...,:3]*k,0,255); Image.fromarray(a).save(p,optimize=True)
