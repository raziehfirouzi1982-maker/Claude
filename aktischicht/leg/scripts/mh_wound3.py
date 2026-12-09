import bpy,bmesh,math,random,pickle
from mathutils import Vector,Matrix,noise
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/mh_s2d.blend")
skin=bpy.data.objects["Leg_Skin"]
vs=[v.co for v in skin.data.vertices if v.co.z<0.03]
ymin=min(v.y for v in vs); ymax=max(v.y for v in vs); L=ymax-ymin
bm=bmesh.new(); bm.from_mesh(skin.data); bm.verts.ensure_lookup_table(); bm.normal_update()
def ss(a,b,x):
    t=max(0.0,min(1.0,(x-a)/(b-a))); return t*t*(3-2*t)
def row_x(yt):
    row=[v.co.x for v in bm.verts if abs(v.co.y-yt)<0.003 and v.co.z<0.02 and v.normal.z<-0.5]
    return min(row),max(row)
y1=ymin+0.265*L; a,b=row_x(y1); x1=(a+b)/2+0.17*(b-a)
R=0.0185
C0=Vector((x1,y1))
cand=[v for v in bm.verts if v.normal.z<-0.3 and (v.co.xy-C0).length<0.004]
C=min(cand,key=lambda v:v.co.z).co.copy()
N=Vector()
for v in bm.verts:
    if (v.co-C).length<R*1.6 and v.normal.z<-0.2: N+=v.normal
N.normalize(); T=Vector((1,0,0)); T=(T-N*T.dot(N)).normalized(); B=N.cross(T)
print("center",C,"N",N)
faces=[f for f in bm.faces if (f.calc_center_median()-C).length<R*1.3 and f.normal.z<-0.2]
edges=list({e for f in faces for e in f.edges})
bmesh.ops.subdivide_edges(bm,edges=edges,cuts=8,use_grid_fill=True,smooth=0.0)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bm.normal_update(); bm.verts.ensure_lookup_table()
random.seed(21)
ph=[random.uniform(0,6.28) for _ in range(10)]
def edgef(th):
    return (1+0.07*math.sin(2*th+ph[0])+0.05*math.sin(3*th+ph[1])+0.035*math.sin(5*th+ph[2])
            +0.02*math.sin(8*th+ph[3])+0.012*math.sin(13*th+ph[4]))*(1+0.10*math.cos(th-ph[5]))
_hc={}
def blobs(x,y,s,seed,rmin=0.35,rmax=0.8):
    u=x/s; v=y/s; i0=math.floor(u); j0=math.floor(v); best=0.0
    for i in range(i0-1,i0+2):
        for j in range(j0-1,j0+2):
            k=(i,j,seed)
            if k not in _hc:
                rr=random.Random(i*73856093^j*19349663^seed*83492791)
                _hc[k]=(i+rr.random(),j+rr.random(),rr.uniform(rmin,rmax),rr.uniform(0.55,1.0))
            px,py,rad,h=_hc[k]
            d=math.hypot(px-u,py-v)/rad
            if d<1: best=max(best,h*math.sqrt(1-d*d))
    return best
lay={n:bm.verts.layers.float.new(n) for n in ("wound_t","gran","rim","slough","depth","flap","blood")}
lx=bm.verts.layers.float.new("rest_x"); ly=bm.verts.layers.float.new("rest_y"); lz=bm.verts.layers.float.new("rest_z")
for v in bm.verts: v[lx],v[ly],v[lz]=v.co
for v in bm.verts:
    q=v.co-C
    if v.normal.z>0.2 or q.length>R*3.0 or abs(q.dot(N))>0.010:
        v[lay["wound_t"]]=9; continue
    x=q.dot(T); y=q.dot(B); r=math.hypot(x,y); th=math.atan2(y,x)
    re=R*edgef(th)*(1+0.03*noise.noise(Vector((x*600,y*600,1.0)))+0.012*noise.noise(Vector((x*2200,y*2200,2.0))))
    t=r/re
    dep=0.0; g=0.0; sl=0.0; flap=0.0; blood=0.0
    if t<1.10:
        # punched edge with slight undermining dip just inside
        punch=0.0017*ss(1.0,0.93,t)
        under=0.0006*math.exp(-((t-0.91)/0.035)**2)
        # granulation bed sloping into crater
        slope=0.0012*ss(0.92,0.50,t)
        tc=t+0.12*noise.noise(Vector((x*220,y*220,1.3)))+0.05*noise.noise(Vector((x*900,y*900,4.1)))
        crater=0.0050*ss(0.56,0.16,tc)
        wx=x+0.0005*noise.noise(Vector((x*350,y*350,1))); wy=y+0.0005*noise.noise(Vector((x*350,y*350,5)))
        b1=blobs(wx,wy,0.0016,1,0.45,0.85); b2=blobs(wx,wy,0.0008,2,0.4,0.8); b3=blobs(wx,wy,0.0028,3,0.5,0.9)
        gr=max(b1*0.8,b2*0.55,b3*0.9)
        gmask=ss(0.985,0.90,t)*(1-0.6*ss(0.52,0.30,tc))
        g=gr*gmask
        # thick raised red rim band near edge (beefy), lower towards centre
        rimband=0.0005*math.exp(-((t-0.78)/0.12)**2)
        dep=punch+under+slope+crater-0.0008*g-rimband
        # slough: chunky, stringy fibrin mostly in crater, some islands on bed
        ch=noise.fractal(Vector((x*320,y*320,2.2)),0.5,2.0,3)+0.3*noise.noise(Vector((x*1300,y*1300,8.0)))
        st=noise.noise(Vector((x*90+y*500,y*90-x*500,3.0)))   # stringy
        sl=ss(0.02,0.22,ch)*ss(0.60,0.34,tc)
        sl=max(sl,ss(0.72,0.88,ch+0.25*st)*ss(0.72,0.55,t)*0.9)
        dep-=0.0028*sl*(0.5+0.5*ss(-0.2,0.6,noise.noise(Vector((x*800,y*800,4.4)))))
        blood=ss(0.62,0.8,noise.noise(Vector((x*700,y*700,6.6)))*0.5+0.5)*gmask
        # ragged macerated epidermis flaps overhanging the edge
        fn=noise.noise(Vector((th*6.0,0,9.1)))*0.5+0.5+0.25*noise.noise(Vector((x*1500,y*1500,3)))
        flap=ss(0.55,0.75,fn)*math.exp(-((t-1.0)/0.035)**2)
        dep-=0.0004*flap
    hn=noise.noise(Vector((x*120,y*120,9.0)))
    halo=ss(1.75+0.4*hn+0.2*math.cos(th-ph[6]),1.0,t)*(0.75+0.25*hn)
    v[lay["wound_t"]]=t; v[lay["gran"]]=g; v[lay["slough"]]=sl; v[lay["rim"]]=max(0,halo)
    v[lay["depth"]]=dep; v[lay["flap"]]=flap; v[lay["blood"]]=blood
    wr=0.00012*max(0,halo)*noise.noise(Vector((v.co.x*2500,v.co.y*2500,3.0)))
    v.co=v.co-N*(dep+wr)
bm.normal_update()
for f in bm.faces: f.smooth=True
bm.to_mesh(skin.data); bm.free()
pickle.dump({"C":tuple(C),"N":tuple(N),"T":tuple(T),"R":R},open("/home/claude/work/mh_wound.pkl","wb"))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/mh_s3.blend")
