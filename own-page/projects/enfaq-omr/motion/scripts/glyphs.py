import uharfbuzz as hb, os
from fontTools.ttLib import TTFont
from fontTools.pens.basePen import BasePen
from shapely.geometry import Polygon, MultiPolygon
from shapely.ops import unary_union
from shapely import affinity
D=os.path.dirname(os.path.abspath(__file__))+'/fonts/'
class Flat(BasePen):
    def __init__(s,gs,n=8): super().__init__(gs); s.c=[]; s.n=n
    def _moveTo(s,p): s.c.append([p])
    def _lineTo(s,p): s.c[-1].append(p)
    def _curveToOne(s,a,b,c):
        p=s.c[-1][-1]
        for i in range(1,s.n+1):
            t=i/s.n;u=1-t; s.c[-1].append(tuple(u**3*p[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t**3*c[k] for k in(0,1)))
    def _qCurveToOne(s,a,c):
        p=s.c[-1][-1]
        for i in range(1,s.n+1):
            t=i/s.n;u=1-t; s.c[-1].append(tuple(u*u*p[k]+2*u*t*a[k]+t*t*c[k] for k in(0,1)))
    def _closePath(s): pass
def text_poly(text,font='Vazirmatn-Black.ttf',width=None,height=None):
    """shaped text as one shapely MultiPolygon, centred on 0,0"""
    f=TTFont(D+font); gs=f.getGlyphSet(); order=f.getGlyphOrder()
    face=hb.Face(hb.Blob.from_file_path(D+font)); fo=hb.Font(face); b=hb.Buffer(); b.add_str(text); b.guess_segment_properties(); hb.shape(fo,b)
    x=0; polys=[]
    for i,p in zip(b.glyph_infos,b.glyph_positions):
        pen=Flat(gs); gs[order[i.codepoint]].draw(pen)
        g=None
        cs=[Polygon(c).buffer(0) for c in pen.c if len(c)>3]
        cs.sort(key=lambda q:-q.area)
        for c in cs:      # nested contour = hole, else union
            if g is None: g=c
            elif g.contains(c.representative_point()): g=g.difference(c)
            else: g=g.union(c)
        if g is not None: polys.append(affinity.translate(g,x+p.x_offset,p.y_offset))
        x+=p.x_advance
    u=unary_union(polys).buffer(1).buffer(-1)
    a,b_,c,d=u.bounds; u=affinity.translate(u,-(a+c)/2,-(b_+d)/2)
    s=width/(c-a) if width else height/(d-b_)
    u=affinity.scale(u,s,s,origin=(0,0)).simplify(0.002)
    return u if isinstance(u,MultiPolygon) else MultiPolygon([u])
