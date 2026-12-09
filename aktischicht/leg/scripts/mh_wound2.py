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
def frame(xc,yt,R):
    C0=Vector((xc,yt))
    cand=[v for v in bm.verts if v.normal.z<-0.3 and (v.co.xy-C0).length<0.004]
    C=min(cand,key=lambda v:v.co.z).co.copy()
    N=Vector()
    for v in bm.verts:
        if (v.co-C).length<R*1.6 and v.normal.z<-0.2: N+=v.normal
    N.normalize(); T=Vector((1,0,0)); T=(T-N*T.dot(N)).normalized(); B=N.cross(T)
    return C,N,T,B
# main ulcer under 1st metatarsal head (medial = +x), small one proximal-lateral
y1=ymin+0.265*L; a,b=row_x(y1); x1=(a+b)/2+0.20*(b-a)
R1=0.0170
C1,N1,T1,B1=frame(x1,y1,R1)
y2=y1+0.030; a2,b2=row_x(y2); x2=x1-0.024
R2=0.0105
C2,N2,T2,B2=frame(x2,y2,R2)
print("main",C1,"small",C2)
for (C,R) in ((C1,R1),(C2,R2)):
    faces=[f for f in bm.faces if (f.calc_center_median()-C).length<R*1.45 and f.normal.z<-0.2]
    edges=list({e for f in faces for e in f.edges})
    bmesh.ops.subdivide_edges(bm,edges=edges,cuts=6,use_grid_fill=True,smooth=0.0)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    bm.normal_update()
bm.verts.ensure_lookup_table()
random.seed(5)
ph=[random.uniform(0,6.28) for _ in range(10)]
def edge1(th): return 1+0.05*math.sin(2*th+ph[0])+0.04*math.sin(3*th+ph[1])+0.03*math.sin(5*th+ph[2])+0.018*math.sin(9*th+ph[3])+0.01*math.sin(17*th+ph[4])
def edge2(th): return 1+0.06*math.sin(2*th+ph[5])+0.04*math.sin(4*th+ph[6])+0.02*math.sin(7*th+ph[7])
_hc={}
def _pt(i,j,s):
    k=(i,j,s)
    if k not in _hc:
        rr=random.Random(i*73856093^j*19349663^s*83492791); _hc[k]=(i+rr.random(),j+rr.random())
    return _hc[k]
def cell(x,y,s,seed):
    u=x/s; v=y/s; i0=math.floor(u); j0=math.floor(v); d=[]
    for i in range(i0-1,i0+2):
        for j in range(j0-1,j0+2):
            px,py=_pt(i,j,seed); d.append(math.hypot(px-u,py-v))
    d.sort(); return d[0],d[1]
lay_t=bm.verts.layers.float.new("wound_t"); lay_g=bm.verts.layers.float.new("gran")
lay_r=bm.verts.layers.float.new("rim"); lay_s=bm.verts.layers.float.new("slough"); lay_d=bm.verts.layers.float.new("depth")
lx=bm.verts.layers.float.new("rest_x"); ly=bm.verts.layers.float.new("rest_y"); lz=bm.verts.layers.float.new("rest_z")
for v in bm.verts: v[lx],v[ly],v[lz]=v.co
def ulcer(p,C,N,T,B,R,kind):
    q=p-C
    if q.length>R*3.8 or abs(q.dot(N))>0.010: return None
    x=q.dot(T); y=q.dot(B)
    if kind==1:
        r=math.hypot(x,y); th=math.atan2(y,x); re=R*edge1(th)
    else:
        a=math.radians(25); xr=x*math.cos(a)+y*math.sin(a); yr=-x*math.sin(a)+y*math.cos(a)
        r=math.hypot(xr,yr*1.55); th=math.atan2(yr,xr); re=R*edge2(th)
    re*=1+0.035*noise.noise(Vector((x*700,y*700,kind*4.0)))
    t=r/re
    dep=0.0; g=0.0; sl=0.0
    if t<1.12:
        lip=0.00035*math.exp(-((t-1.04)/0.05)**2)          # slightly rolled edge
        punch=(0.0016 if kind==1 else 0.0012)*ss(1.0,0.935,t)
        band=(0.0016 if kind==1 else 0.0013)*ss(0.94,0.45,t)
        wx=x+0.0006*noise.noise(Vector((x*400,y*400,1))); wy=y+0.0006*noise.noise(Vector((x*400,y*400,5)))
        f1,f2=cell(wx,wy,0.0011,kind); gr=min(1.0,(f2-f1)/0.8)**0.6
        gr=0.6*gr+0.4*(noise.fractal(Vector((x*1500,y*1500,3.3)),0.6,2.0,3)*0.5+0.5)
        g=gr*ss(0.97,0.88,t)
        dep=punch+band-0.00035*g*ss(0.98,0.9,t)-lip
        if kind==1:
            tc=t+0.10*noise.noise(Vector((x*260,y*260,1.3)))
            crater=0.0055*ss(0.58,0.18,tc)
            ch=noise.fractal(Vector((x*300,y*300,2.2)),0.5,2.0,3)+0.25*noise.noise(Vector((x*1200,y*1200,8.0)))
            chunk=ss(0.0,0.22,ch)*ss(0.56,0.32,tc)
            sl=max(sl,chunk)
            dep+=crater-0.0030*chunk*ss(0.0,1.0,0.5+0.5*noise.noise(Vector((x*900,y*900,4.4))))
            g*=1-ss(0.5,0.3,tc)
        else:
            ch=noise.fractal(Vector((x*600,y*600,7.1)),0.55,2.0,3)
            sl=ss(0.25,0.55,ch)*ss(0.75,0.45,t)
            dep-=0.0005*sl
    hn=noise.noise(Vector((x*150,y*150,kind*9.0)))
    halo=ss((2.0 if kind==1 else 2.2)+0.35*hn,1.0,t)*(0.75+0.25*hn)
    return t,dep,g,sl,max(0.0,halo)
for v in bm.verts:
    if v.normal.z>0.2: 
        v[lay_t]=9; continue
    best=None
    for (C,N,T,B,R,k) in ((C1,N1,T1,B1,R1,1),(C2,N2,T2,B2,R2,2)):
        r=ulcer(v.co,C,N,T,B,R,k)
        if r and (best is None or r[0]<best[1][0]): best=(N,r)
    if best is None:
        v[lay_t]=9; continue
    N,(t,dep,g,sl,halo)=best
    v[lay_t]=t; v[lay_g]=g; v[lay_s]=sl; v[lay_r]=halo; v[lay_d]=dep
    wr=0.00012*halo*noise.noise(Vector((v.co.x*2500,v.co.y*2500,3.0)))   # wrinkled macerated skin
    v.co=v.co-N*(dep+wr)      # N points outward(down); +dep moves inward(up)
bm.normal_update()
for f in bm.faces: f.smooth=True
bm.to_mesh(skin.data); bm.free()
pickle.dump({"C":tuple(C1),"N":tuple(N1),"T":tuple(T1),"R":R1,"C2":tuple(C2)},open("/home/claude/work/mh_wound.pkl","wb"))
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/mh_s3.blend")
