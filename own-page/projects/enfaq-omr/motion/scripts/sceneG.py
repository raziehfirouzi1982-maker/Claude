# trenches carved in the earth beyond the town; built on the city of sceneC so the whip pan from the shield is seamless
import sceneC_def as CD, sceneG_def as G
import sceneC as SCN
from bl import *
def lit(name,body=(.03,.035,.03),k=.16):
    m=mat(name,body,.55); nt=m.node_tree; p=nt.nodes['Principled BSDF']; oi=nt.nodes.new('ShaderNodeObjectInfo'); s=nt.nodes.new('ShaderNodeVectorMath'); s.operation='SCALE'; s.inputs['Scale'].default_value=k; nt.links.new(oi.outputs['Color'],s.inputs[0]); nt.links.new(s.outputs[0],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1; return m
def bagmesh(m,n=14,k=9):
    v=[];f=[]
    for j in range(k+1):
        ph=-math.pi/2+math.pi*j/k
        for i in range(n):
            a=2*math.pi*i/n; c=lambda x,e:math.copysign(abs(x)**e,x); x=.31*c(math.cos(ph),.7)*c(math.cos(a),.55); y=.165*c(math.cos(ph),.7)*c(math.sin(a),.55); z=.115*c(math.sin(ph),.8)
            z*=1-.35*(abs(x)/.31)**4; v.append((x,y,z+.115))
    for j in range(k):
        for i in range(n): f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
    me=bpy.data.meshes.new('bag'); me.from_pydata(v,[],f); me.materials.append(m); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.update(); return me
def pawnmesh(body,head):
    n=18; prof=[(0,0),(.17,0),(.175,.05),(.13,.12),(.115,.30),(.14,.42),(.10,.50),(.05,.53),(.085,.555),(.115,.61),(.118,.66),(.10,.72),(.055,.765),(0,.775)]; v=[];f=[];mi=[]
    for r,z in prof:
        for k in range(n): a=2*math.pi*k/n; v.append((r*math.cos(a),r*math.sin(a),z))
    for i in range(len(prof)-1):
        for k in range(n): f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k)); mi.append(1 if i>=7 else 0)
    me=bpy.data.meshes.new('pawn'); me.from_pydata(v,[],f); me.materials.append(body); me.materials.append(head); me.polygons.foreach_set('material_index',mi); me.polygons.foreach_set('use_smooth',[True]*len(f)); me.update(); return me
def earth():
    """broken soil: a berm in front of the line, spoil around every pit; dips to the slab at the trenches"""
    import shapely
    x0,x1,y0,y1=G.P3[0]-19,G.XE+1.2,G.P3[1]-13,G.P3[1]+24; o,X,Y=grid('earth',x0,x1,y0,y1,430,470,None)
    q=np.c_[X-G.P3[0],Y-G.P3[1]]; a=q@G.U; b=q@G.V; d=shapely.distance(G.LINE,shapely.points(q)); r=np.random.default_rng(5); n=0
    for f,w in ((.35,.5),(.8,.32),(1.7,.20),(3.6,.13),(7.5,.08),(12.,.05)):
        for _ in range(4): k=r.normal(size=2)*f; n=n+w*np.sin(q@k+r.random()*6.28)
    berm=.62*np.exp(-((b-1.95-.25*np.sin(a*.9))/.55)**2); rim=.16*np.exp(-((d-.55)/.35)**2)
    h=np.maximum(berm+rim+.13*n+.10,.045)*smooth(clamp((d-.03)/.42)); edge=smooth(clamp((x1-X)/2.5)); h=h*edge-.03*(1-smooth(clamp(d/.05)))-.05*(1-edge)
    co=np.empty(len(X)*3); co[0::3]=X; co[1::3]=Y; co[2::3]=h; o.data.vertices.foreach_set('co',co); o.data.update()
    # open the mesh over the trenches
    import bmesh; bm=bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); bd=G.LINE.buffer(.02).boundary; from shapely.geometry import Point as Pt
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if d[v.index]<.02],context='VERTS')
    for v in bm.verts:                      # snap the torn rim to the real outline: a clean lip
        if v.is_boundary and abs(v.co.x-x0)>.1 and abs(v.co.x-x1)>.1 and abs(v.co.y-y0)>.1 and abs(v.co.y-y1)>.1:
            p=Pt(v.co.x-G.P3[0],v.co.y-G.P3[1]); w=bd.interpolate(bd.project(p)); v.co.x=w.x+G.P3[0]; v.co.y=w.y+G.P3[1]; v.co.z=.012
    bm.to_mesh(o.data); bm.free()
    m=mat('soil',(.040,.030,.022),.92,bump=1.0,bscale=5,rvar=.05,spec=.12); o.data.materials.append(m); return o
def build(spp=12,res=1.):
    keep=(CD.CELLS,CD.TENTS,CD.TENT); CD.CELLS=G.CELLS; CD.TENTS=[]; CD.TENT=MultiPolygonT(G.LINE)
    S=SCN.build(spp,res); CD.CELLS,CD.TENTS,CD.TENT=keep; S['hero'].hide_render=True
    # the shared sand grid under the line is replaced by one that only lives in the hero pit
    o,X,Y=S['sands'][1]; o.hide_render=True; x0,y0,x1,y1=G.PIT.bounds; so,X,Y=grid('sandG',x0-.2,x1+.2,y0-.2,y1+.2,150,130,o.data.materials[0]); so.location=(*G.P3,0); so.data.color_attributes.new('em','FLOAT_COLOR','POINT')
    import shapely; P=shapely.points(np.c_[X,Y]); ins=shapely.contains(G.PIT,P); dd=np.where(ins,0,shapely.distance(G.PIT,P)); S['gs']=(so,X,Y,dd)
    for b,l,p,sx in S['lamps']:
        if p==CD.P3: b.hide_render=True; l.hide_render=True; l.data.energy=0
    for ob in bpy.data.objects:
        if ob.name.startswith('pole') and ob.location.x<G.XE-2: ob.hide_render=True
    mesh('void',[(G.P3[0]-22,G.P3[1]-14,-.462),(G.XE,G.P3[1]-14,-.462),(G.XE,G.P3[1]+20,-.462),(G.P3[0]-22,G.P3[1]+20,-.462)],[(0,1,2,3)],mat('voidm',(.006,.006,.008),.9))
    earth(); bm=bagmesh(mat('jute',(.17,.135,.09),.95,bump=.8,bscale=60,spec=.2)); rg=random.Random(4)
    for x,y,z,a,tl,s in G.BAGS:
        ob=bpy.data.objects.new('bag',bm); ob.location=(G.P3[0]+x,G.P3[1]+y,z+.05); ob.rotation_euler=(tl,rg.uniform(-.05,.05),a); ob.scale=(s,s*rg.uniform(.92,1.08),s); link(ob)
    rr=random.Random(9); sm=mat('stone',(.055,.045,.036),.9,bump=.6,bscale=12,spec=.15); rk=[]
    for q in range(4):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2,radius=1); o=bpy.context.object; me=o.data; bpy.data.objects.remove(o)
        for v in me.vertices: v.co*=1+.22*math.sin(v.co.x*3.1+q)*math.cos(v.co.y*4.3+q*2)+rr.uniform(-.09,.09); v.co.z*=.7
        me.materials.append(sm); rk.append(me)
    from shapely.geometry import Point
    for q in range(1500):
        a,b=rr.uniform(-9,9),rr.uniform(-7,9); p=G.w2((a,b))
        if G.LINE.distance(Point(p))<.45: continue
        ob=bpy.data.objects.new('rk',rk[q%4]); k=.025+.10*rr.random()**4; ob.scale=(k,k*rr.uniform(.7,1.3),k); ob.rotation_euler=(rr.random(),rr.random(),rr.random()*6); ob.location=(G.P3[0]+p[0],G.P3[1]+p[1],.62*math.exp(-((b-1.95-.25*math.sin(a*.9))/.55)**2)+.09); link(ob)
    pm=pawnmesh(lit('pbody',(.05,.07,.05),.10),SCN.winmat(GREEN)); S['pawns']=[]
    for (p,tp,z) in [(G.HERO,34.03,-G.DG+.62)]+G.CROWD:
        ob=bpy.data.objects.new('pawn',pm); ob.location=(p[0],p[1],z); link(ob); S['pawns'].append((ob,tp,z))
    fm=lit('flag',(.05,.2,.07),.55); v=[(-.014,0,0),(.014,0,0),(.014,0,1.75),(-.014,0,1.75)]; fl=[];
    n=10
    for i in range(n+1): u=i/n; w=.34*(1-u); y=.07*math.sin(u*5); fl+= [(.014+.95*u,y,1.72-.34*.5+w*.5),(.014+.95*u,y,1.72-.34*.5-w*.5)]
    f=[(0,1,2,3)]+[(4+2*i,4+2*i+1,4+2*i+3,4+2*i+2) for i in range(n)]; S['flag']=mesh('flagG',v+fl,f,fm); q=G.HERO+np.array(G.w2((.30,.05))); S['flag'].location=(q[0],q[1],-.05)
    S['cold']=[light('AREA',(G.P3[0]+G.loc(k)[0],G.P3[1]+G.loc(k)[1]-1.5,5.5),0,(.55,.70,1.),1.2,(G.P3[0]+G.loc(k)[0],G.P3[1]+G.loc(k)[1],0)) for k in (1,2,4)]
    S['front']=light('POINT',(G.P3[0]-3.5,G.P3[1]+11,4.5),0,(1,.10,.05),1.5)
    return S
def MultiPolygonT(g):
    from shapely.geometry import MultiPolygon
    return g if g.geom_type=='MultiPolygon' else MultiPolygon([g])
def pose(S,t):
    D=CD; cam0=CD.camera; CD.camera=G.camera; CD_T=(CD.F3,); 
    SCN.pose(S,t); CD.camera=cam0; S['hero'].hide_render=True; S['sands'][1][0].hide_render=True
    if t>32.5:
        for o,*_ in S['blds']: o.hide_render=True
    S['key'].data.energy*=1+.7*float(smooth(lin(t,31.6,32.3)))
    # hero pit
    so,X,Y,dd=S['gs']; k=float(smooth(lin(t,*G.F3))); a=(np.c_[X,Y]@G.U); front=2.6-5.2*k; kk=smooth(clamp((a-front)/.8))*(k>0); kk=kk*np.exp(-(dd/.35)**2)       # fills from the right, along the trench
    h=-G.DG-.10+kk*(G.DG*.62)+(np.sin(X*9+Y*5)*np.sin(Y*11-X*4)*.02)*kk; g=float(smooth(lin(t,G.TG-.12,G.TG+.25))); fl=math.exp(-max(0,t-G.TG)*3.5)*(t>G.TG)
    red=float(smooth(lin(t,38.85,39.25))); c=np.array(AMBER)*(1-g)*1.35+np.array((.14,1,.22))*g*(1.05+2.2*fl); c=c*(1-.72*float(smooth(lin(t,34.3,35.3)))); c=c*(1-red)+np.array((1.,.07,.04))*.5*red
    n=len(X); co=np.empty(n*3); co[0::3]=X; co[1::3]=Y; co[2::3]=h; me=so.data; me.vertices.foreach_set('co',co); c4=np.ones((n,4)); c4[:,:3]=c[None]*kk[:,None]; me.color_attributes['em'].data.foreach_set('color',c4.ravel()); me.update()
    # pawns: each pops with overshoot; their light sours when life is lost
    for i,(ob,tp,z) in enumerate(S['pawns']):
        q=float(spring(t-tp,1.9,5.6)) if t>tp else 0; ob.hide_render=q<=.001; s=1.12*max(q,.001); ob.scale=(s*(1.10-.10*q),)*2+(s,); fl=1+2.0*math.exp(-max(0,t-tp)*4); gg=np.array(GREEN)*(2.3 if i==0 else 1.5)*fl; rr=np.array((1.6,.10,.06))*1.3; m=gg*(1-red)+rr*red; ob.color=(*m,1)
        ob.location.z=z+.10*math.exp(-7*max(0,t-tp))*abs(math.sin(9*max(0,t-tp)))
    q=float(spring(t-34.05,1.7,5.0)) if t>34.05 else 0; F=S['flag']; F.hide_render=q<=.001; F.scale=(max(q,.001),1,max(q,.001)); F.rotation_euler.z=.18*math.sin(t*2.3)+.2; F.color=(*(np.array(GREEN)*2.0*(1-red)+np.array((1.8,.12,.07))*red),1)
    S['glow'][2].data.energy=90*float(smooth(lin(t,33.98,34.3)))*(1-red); S['glow'][2].location=(G.HERO[0],G.HERO[1],.9)
    e=float(smooth(lin(t,36.75,37.35))); 
    for l in S['cold']: l.data.energy=120*e*(1-.5*red)
    S['front'].data.energy=1500*float(smooth(lin(t,37.1,38.6)))
    r2=D.bump(t,38.3,38.95,39.6,40.3)
    if t>36: S['red'].location=(G.HERO[0],G.HERO[1]-.8,2.4); S['red'].data.energy=700*r2+160*float(smooth(lin(t,37.2,37.9)))
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/G_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
