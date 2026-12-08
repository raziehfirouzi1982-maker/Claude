import bpy,bmesh,math,numpy as np
from mathutils import Vector,noise
bpy.ops.wm.open_mainfile(filepath="/home/claude/work/mh_s2.blend")
ob=bpy.data.objects["Leg_Skin"]; me=ob.data
bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bm.normal_update()
nl=bm.verts.layers.float.get("nail")
# smooth nail mask
val=np.array([v[nl] for v in bm.verts])
for it in range(8):
    nv=val.copy()
    for v in bm.verts:
        nb=[e.other_vert(v).index for e in v.link_edges]
        nv[v.index]=0.5*val[v.index]+0.5*np.mean(val[nb])
    val=nv
def ss(a,b,x):
    t=min(1,max(0,(x-a)/(b-a))); return t*t*(3-2*t)
def seg_d(p,a,b):
    ab=b-a; t=max(0,min(1,(p-a).dot(ab)/ab.dot(ab))); return (p-(a+ab*t)).length,t
def poly_d(p,pts):
    best=(1e9,0); L=0; acc=0
    lens=[(pts[i+1]-pts[i]).length for i in range(len(pts)-1)]; tot=sum(lens)
    for i in range(len(pts)-1):
        d,t=seg_d(p,pts[i],pts[i+1])
        if d<best[0]: best=(d,(acc+t*lens[i])/tot)
        acc+=lens[i]
    return best
V2=lambda x,y:Vector((x,y))
# toes: (nail x, nail y)
toes=[(0.033,-0.127),(0.011,-0.121),(-0.006,-0.109),(-0.021,-0.096),(-0.036,-0.084)]
ank=V2(0.002,0.010)
tendons=[[V2(0.014,0.012),V2(0.022,-0.040),V2(0.031,-0.085),V2(0.033,-0.105)]]
for i,(tx,ty) in enumerate(toes[1:]):
    tendons.append([V2(0.000,0.006),V2(0.000+ (tx-0.0)*0.45,-0.035),V2(tx*0.95,ty+0.030),V2(tx,ty+0.012)])
veins=[ [V2(0.031,0.030),V2(0.028,-0.005),V2(0.018,-0.040),V2(0.002,-0.052),V2(-0.018,-0.046),V2(-0.034,-0.030),V2(-0.040,0.005)],   # dorsal arch
        [V2(0.006,-0.050),V2(0.012,-0.075)],[V2(-0.010,-0.050),V2(-0.008,-0.070)],[V2(0.020,-0.040),V2(0.028,-0.070)] ]
lt=bm.verts.layers.float.new("tendon"); lv=bm.verts.layers.float.new("vein")
for v in bm.verts:
    v[nl]=val[v.index]
    p=v.co; n=v.normal; off=0.0
    # nail plate
    w=ss(0.35,0.75,val[v.index]); fold=math.exp(-((val[v.index]-0.25)/0.12)**2)
    off+=0.00035*w-0.00012*fold*(1-w)
    if p.z<0.12 and n.z>0.15 and p.y<0.06:
        q=V2(p.x,p.y); dorsal=ss(0.15,0.55,n.z)
        tt=0.0
        for k,tp in enumerate(tendons):
            d,t=poly_d(q,tp)
            prof=math.exp(-(d/(0.0026 if k else 0.0032))**2)
            amp=(0.00035 if k else 0.0006)*ss(0.0,0.25,t)*ss(1.0,0.75,t)
            tt=max(tt,prof*amp/0.0008)
            off+=prof*amp*dorsal
        vv=0.0
        for k,vp in enumerate(veins):
            wig=0.0012*noise.noise(Vector((p.x*90,p.y*90,k*3.1)))
            d,t=poly_d(q+V2(wig,0.0),vp)
            prof=math.exp(-(d/0.0026)**2); amp=(0.00035 if k==0 else 0.00022)*ss(0,0.1,t)*ss(1,0.9,t)
            vv=max(vv,prof*amp/0.00045); off+=prof*amp*dorsal
        v[lt]=tt*dorsal; v[lv]=vv*dorsal
    # great saphenous vein up medial ankle/leg (subtle)
    if 0.04<p.z<0.30 and p.x>0.01:
        cxl=0.030-0.0 ; d=abs(p.x- (0.026+0.012*ss(0.04,0.25,p.z)) ) if False else None
    v.co=p+n*off
bm.normal_update()
bm.to_mesh(me); bm.free()
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/mh_s2d.blend")
print("ok")
