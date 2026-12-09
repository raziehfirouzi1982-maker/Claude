# Build rigged human hand(s) + forearm from MakeHuman/MPFB2 base mesh (CC0)
import bpy,bmesh,gzip,json,numpy as np,math,sys
from mathutils import Matrix,Vector
D="/home/claude/mpfb2/src/mpfb/data/"
V=[];F=[];FT=[];VT=[];grp=None;groups={}
for line in open(D+"3dobjs/base.obj"):
    if line.startswith('v '): V.append([float(x) for x in line.split()[1:4]])
    elif line.startswith('vt '): VT.append([float(x) for x in line.split()[1:3]])
    elif line.startswith('g '): grp=line.split()[1]
    elif line.startswith('f '):
        p=[w.split('/') for w in line.split()[1:]]
        if grp=='body': F.append([int(a[0])-1 for a in p]); FT.append([int(a[1])-1 for a in p])
        elif grp.startswith('joint-'): groups.setdefault(grp,set()).update(int(a[0])-1 for a in p)
V=np.array(V)
def apply(name,w):
    for l in gzip.open(D+"targets/"+name).read().decode().splitlines():
        if not l or l[0]=='#': continue
        i,x,y,z=l.split(); V[int(i)]+=w*np.array([float(x),float(y),float(z)])
for n,w in [("macrodetails/caucasian-male-young.target.gz",0.6),("macrodetails/caucasian-female-young.target.gz",0.4),
            ("macrodetails/universal-male-young-averagemuscle-averageweight.target.gz",0.6),
            ("macrodetails/universal-female-young-averagemuscle-averageweight.target.gz",0.4),
            ("hands/r-hand-fingers-length-incr.target.gz",0.08),("hands/l-hand-fingers-length-incr.target.gz",0.08),
            ("hands/r-hand-fingers-diameter-decr.target.gz",0.3),("hands/l-hand-fingers-diameter-decr.target.gz",0.3)]:
    apply(n,w)
P=np.stack([V[:,0],-V[:,2],V[:,1]],1)*0.1
rig=json.load(open(D+"rigs/standard/rig.default.json"))
W=json.load(open(D+"rigs/standard/weights.default.json"))["weights"]
def pos(s):
    if s['strategy']=='CUBE': return P[sorted(groups[s['cube_name']])].mean(0)
    if s['strategy']=='MEAN': return P[s['vertex_indices']].mean(0)
    return P[s['vertex_index']]
NV=len(VT)
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def build(S):
    sx=-1 if S=='R' else 1
    bones=['lowerarm01','lowerarm02','wrist']+[f'metacarpal{i}' for i in range(1,5)]+[f'finger{i}-{j}' for i in range(1,6) for j in range(1,4)]
    bones=[b+'.'+S for b in bones]
    H={b:pos(rig[b]['head']) for b in bones}; T={b:pos(rig[b]['tail']) for b in bones}
    wrist=H['wrist.'+S]; elbow=H['lowerarm01.'+S]
    fa=(wrist-elbow); L=np.linalg.norm(fa); fa/=L
    # mesh: body verts on this side, beyond a plane across forearm (keep ~ 62% of forearm)
    nb=19158
    cut=elbow+fa*L*0.30
    # weights collect
    wv={}
    for b in bones:
        for i,w in W.get(b,[]): wv.setdefault(i,{})[b]=w
    keep=np.zeros(nb,bool)
    for i,d in wv.items():
        if i<nb and sum(d.values())>0.3 and np.dot(P[i]-cut,fa)>-0.03: keep[i]=True
    for b,lst in W.items():
        if b in bones: continue
        for i,w in lst:
            if i<nb and keep[i]: wv.setdefault(i,{})['lowerarm01.'+S]=wv.get(i,{}).get('lowerarm01.'+S,0)+w
    # anatomical slimming: phalanx shafts thinner than joints, distal taper
    Q=P[:nb].copy()
    acc=np.zeros((nb,3)); wsum=np.zeros(nb)
    for b in bones:
        if not b.startswith('finger'): continue
        h=H[b]; t=T[b]; L_=np.linalg.norm(t-h); ax=(t-h)/L_
        seg=int(b[8])
        for i,w in W.get(b,[]):
            if i>=nb or not keep[i]: continue
            u=np.clip(np.dot(P[i]-h,ax)/L_,0,1); c=h+ax*u*L_; r=P[i]-c
            if seg==3: k=1-0.05*np.sin(np.pi*u)-0.06*u**1.5
            elif seg==2: k=1-0.06*np.sin(np.pi*u)**2
            else: k=1-0.05*np.sin(np.pi*u)**2
            acc[i]+=w*(c+r*k); wsum[i]+=w
    m_=wsum>0
    Q[m_]=acc[m_]/wsum[m_,None]*np.minimum(1,wsum[m_,None])+Q[m_]*(1-np.minimum(1,wsum[m_,None]))
    me=bpy.data.meshes.new("Hand_"+S); me.from_pydata(Q.tolist(),[],F); me.update()
    uv=me.uv_layers.new(name="UVMap"); VTa=np.array(VT); flat=[t for f in FT for t in f]; uv.data.foreach_set("uv",VTa[flat].ravel())
    ob=bpy.data.objects.new("Hand_"+S,me); bpy.context.scene.collection.objects.link(ob)
    for b in bones: ob.vertex_groups.new(name=b)
    for i,d in wv.items():
        if i<nb and keep[i]:
            for b,w in d.items(): ob.vertex_groups[b].add([i],w,'ADD')
    bm=bmesh.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not keep[v.index]],context='VERTS')
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
    bm.to_mesh(me); bm.free()
    # bisect cleanly
    bm=bmesh.new(); bm.from_mesh(me)
    bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=cut,plane_no=-fa,clear_outer=True)
    edges=[e for e in bm.edges if e.is_boundary]
    res=bmesh.ops.holes_fill(bm,edges=edges,sides=300)
    pk=bmesh.ops.poke(bm,faces=res['faces'])
    for v in pk['verts']: v.co-=Vector(fa*0.012)
    bm.to_mesh(me); bm.free()
    # armature
    ad=bpy.data.armatures.new("HandRig_"+S); arm=bpy.data.objects.new("HandRig_"+S,ad); bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
    for b in bones:
        eb=ad.edit_bones.new(b); eb.head=Vector(H[b]); eb.tail=Vector(T[b]); eb.roll=rig[b]['roll']
    for b in bones:
        p=rig[b]['parent']
        if p in ad.edit_bones: ad.edit_bones[b].parent=ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    ob.parent=arm; m=ob.modifiers.new("Armature",'ARMATURE'); m.object=arm
    for p in me.polygons: p.use_smooth=True
    return ob,arm,wrist,fa
obR,armR,wR,faR=build('R'); obL,armL,wL,faL=build('L')
bpy.ops.wm.save_as_mainfile(filepath="/home/claude/work/hand/hand_raw.blend")
print("verts",len(obR.data.vertices),"wrist",wR,"fa",faR)
