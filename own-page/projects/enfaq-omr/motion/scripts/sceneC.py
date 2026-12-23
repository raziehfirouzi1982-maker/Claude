# mini-city: voids (shield, tent) carved in the plazas; an already-full shield; tents everywhere
from bl import *
import sceneC_def as D
from shapely.geometry import MultiPolygon
from shapely import affinity
from shapely.ops import unary_union
def winmat(col):
    m=mat('win',(.02,.02,.02),.25,emit=col,es=1); nt=m.node_tree; p=nt.nodes['Principled BSDF']
    oi=nt.nodes.new('ShaderNodeObjectInfo'); nt.links.new(oi.outputs['Color'],p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value=1
    try: m.cycles.emission_sampling='NONE'
    except Exception as e: print(e)
    return m
def building(k,h,body,win,seed):
    r=random.Random(seed); w=D.G*.70; v=[];f=[];mi=[]
    def bx(x0,y0,z0,x1,y1,z1,m):
        n=len(v); v.extend([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])
        for q in [(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]: f.append(tuple(n+i for i in q)); mi.append(m)
    a=w/2; dx=r.uniform(-.08,.08)
    bx(-a,-a,0,a,a,h,0)
    pw=.09                                                    # parapet
    for q in [(-a,-a,a,-a+pw),(-a,a-pw,a,a),(-a,-a+pw,-a+pw,a-pw),(a-pw,-a+pw,a,a-pw)]: bx(q[0],q[1],h,q[2],q[3],h+.13,0)
    if r.random()<.7: x=r.uniform(-.7,.3); y=r.uniform(-.2,.5); bx(x,y,h,x+.6,y+.5,h+.42,0)    # stair room
    if r.random()<.6: x=r.uniform(-.9,.6); bx(x,-.9,h,x+.28,-.62,h+.22,0)                        # cooler
    fl=max(1,int(h/.52)); 
    for z in range(fl):
        zz=.20+z*.52
        if zz+.26>h: break
        for c in range(4):
            u=-a+.26+c*(w-.52)/3
            for side in range(4):
                if r.random()<.42: continue
                e=.012; s=.13
                if side==0: q=[(u-s,-a-e,zz),(u+s,-a-e,zz),(u+s,-a-e,zz+.27),(u-s,-a-e,zz+.27)]
                elif side==1: q=[(a+e,u-s,zz),(a+e,u+s,zz),(a+e,u+s,zz+.27),(a+e,u-s,zz+.27)]
                elif side==2: q=[(-a-e,u+s,zz),(-a-e,u-s,zz),(-a-e,u-s,zz+.27),(-a-e,u+s,zz+.27)]
                else: continue
                n=len(v); v.extend(q); f.append((n,n+1,n+2,n+3)); mi.append(1)
    me=bpy.data.meshes.new('b'); me.from_pydata(v,[],f); me.materials.append(body); me.materials.append(win)
    me.polygons.foreach_set('material_index',mi); me.update(); return me
def tentmesh(cloth,glow,trim):
    n=16; v=[];f=[];mi=[]
    prof=[(1.12,0),(1.10,.62),(1.16,.66),(.70,1.0),(.38,1.38),(.16,1.78),(.05,2.05)]
    for i,(r,z) in enumerate(prof):
        for k in range(n):
            a=2*math.pi*(k+.5)/n; rr=r*(1-.035*(k%2)) ; v.append((rr*math.cos(a),rr*math.sin(a),z))
    for i in range(len(prof)-1):
        for k in range(n):
            f.append((i*n+k,i*n+(k+1)%n,(i+1)*n+(k+1)%n,(i+1)*n+k))
            a=(k+1)/n*2*math.pi; door=(i==0 and abs(((a-1.5*math.pi+math.pi)%(2*math.pi))-math.pi)<.45)
            mi.append(1 if door else (2 if (i==0 and k%4==0) else (2 if i==1 else 0)))
    b=len(v)
    for x,y,z in [(-.022,0,2.0),(.022,0,2.0),(.022,0,3.0),(-.022,0,3.0),(.02,0,2.98),(1.0,.08,2.74),(.02,0,2.44)]: v.append((x,y,z))
    f+= [(b,b+1,b+2,b+3),(b+4,b+5,b+6)]; mi+=[0,2]
    me=bpy.data.meshes.new('tent'); me.from_pydata(v,[],f)
    for m in (cloth,glow,trim): me.materials.append(m)
    me.polygons.foreach_set('material_index',mi); me.update(); return me
def sandmat():
    sm=mat('sand',(.16,.14,.08),.8,emit=AMBER,es=1); nt=sm.node_tree; p=nt.nodes['Principled BSDF']
    at=nt.nodes.new('ShaderNodeAttribute'); at.attribute_name='em'; tc=nt.nodes.new('ShaderNodeTexCoord'); vo=nt.nodes.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value=24
    nt.links.new(tc.outputs['Object'],vo.inputs['Vector']); sep=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(vo.outputs['Color'],sep.inputs[0])
    r=nt.nodes.new('ShaderNodeMapRange'); r.inputs[3].default_value=.25; r.inputs[4].default_value=1.75; nt.links.new(sep.outputs[0],r.inputs[0])
    mx=nt.nodes.new('ShaderNodeVectorMath'); mx.operation='SCALE'; nt.links.new(at.outputs['Color'],mx.inputs[0]); nt.links.new(r.outputs[0],mx.inputs['Scale']); nt.links.new(mx.outputs[0],p.inputs['Emission Color'])
    b=nt.nodes.new('ShaderNodeBump'); b.inputs['Strength'].default_value=.6; b.inputs['Distance'].default_value=.03; nt.links.new(vo.outputs['Distance'],b.inputs['Height']); nt.links.new(b.outputs[0],p.inputs['Normal'])
    return sm
def build(spp=12,res=1.):
    s=reset(spp,res); world((.05,.065,.11),.45)
    g=mat('ground',(.040,.041,.046),.40,bump=.3,bscale=40,rvar=.15); body=mat('body',(.105,.10,.10),.75,bump=.15,bscale=30); win=winmat((1,.7,.35)); wall=mat('wall',(.05,.05,.055),.6)
    shapes=unary_union([affinity.translate(D.SHIELD,*D.P1),affinity.translate(D.TENT,*D.P3)])
    shapes=shapes if shapes.geom_type=='MultiPolygon' else MultiPolygon([shapes])
    poly_obj('slab',shapes,g,extrude=D.DEPTH,bevel=.03,z=0,holes_in=(-80,-60,50,70))
    z=-D.DEPTH-.05; mesh('base',[(-60,-20,z),(20,-20,z),(20,20,z),(-60,20,z)],[(0,1,2,3)],wall)
    kerb=mat('kerb',(.07,.07,.075),.5,bump=.2,bscale=40)
    # full, raised shield at P2
    fm=mat('fullshield',(.05,.25,.08),.35,emit=(.10,1,.22),es=0); fs=poly_obj('full',D.SHIELD,fm,extrude=.30,bevel=.05,z=.36); fs.location.x,fs.location.y=D.P2
    from shapely.geometry import LineString
    tick=LineString([(-.62,.05),(-.15,-.42),(.72,.52)]).buffer(.16,cap_style=2,join_style=2); tk=poly_obj('tick',MultiPolygon([tick]),mat('tick',(.8,.85,.8),.4,emit=(.75,1,.8),es=.9),extrude=.06,bevel=.02,z=.45); tk.location.x,tk.location.y=D.P2
    dm=mat('dome',(.03,.20,.22),.22,coat=.6,bump=.1,bscale=25)      # a turquoise dome in the skyline
    dome=lathe('dome',[(.98,2.0),(.98,2.35),(1.06,2.5),(1.10,2.8),(.98,3.2),(.68,3.6),(.30,3.92),(.05,4.1),(.03,4.5),(0,4.5)],dm,48); dome.location=(D.G,3*D.G,-.2)
    sm=sandmat(); sands=[]
    for poly,p in ((D.SHIELD,D.P1),(D.TENT,D.P3)):
        x0,y0,x1,y1=poly.bounds; o,X,Y=grid('sand',x0-.1,x1+.1,y0-.1,y1+.1,110,110,sm); o.location.x,o.location.y=p; o.data.color_attributes.new('em','FLOAT_COLOR','POINT'); sands.append((o,X,Y))
    vars_={}
    blds=[]
    for k,(x,y,h,vv,sd) in enumerate(D.CELLS):
        key=(round(h,2),vv)
        if key not in vars_: vars_[key]=building(k,h,body,win,vv*31+int(h*100))
        o=bpy.data.objects.new('b',vars_[key]); o.location=(x,y,0); o.rotation_euler.z=(math.pi/2 if sd>.5 else 0)*0; link(o); blds.append((o,x,y,sd))
    cloth=mat('cloth',(.045,.05,.05),.8,bump=.2,bscale=20)
    tg=winmat(GREEN); trim=winmat(GREEN); tm=tentmesh(cloth,tg,trim); tents=[]
    for k,c in D.TENTS:
        o=bpy.data.objects.new('t',tm); o.location=(c[0],c[1],0); link(o); tents.append((o,k,c))
    hero=bpy.data.objects.new('hero',tm); hero.location=(D.P3[0],D.P3[1]+.1,0); link(hero)
    # lamps
    lampm=mat('lamp',(.03,.03,.03),.4,.6); bulb=winmat((1,.7,.4)); lamps=[]
    for p in (D.P1,D.P2,D.P3):
        for sx,sy in ((-1,1),(1,1)):
            x=p[0]+sx*2.15; y=p[1]+sy*1.75; lathe('pole',[(.0,0),(.09,0),(.07,.08),(.028,.12),(.022,1.75),(0,1.75)],lampm,10).location=(x,y,0)
            b=lathe('bulb',[(0,1.70),(.10,1.76),(.12,1.86),(.06,1.97),(0,1.98)],bulb,16); b.location=(x,y,0)
            l=light('POINT',(x,y-.02,1.62),0,(1,.66,.34),.12); lamps.append((b,l,p,sx))
    key=light('SUN',(0,0,20),0,(.55,.68,1.0),.06); 
    glow=[light('AREA',(p[0],p[1],1.0),0,GREEN,2.0) for p in (D.P1,D.P2,D.P3)]
    red=light('POINT',(0,0,2),0,(1,.1,.06),.6); amb=light('POINT',(0,0,3),0,AMBER,.4)
    for l in glow: l.rotation_euler=(math.pi,0,0)   # shines up onto facades
    return dict(s=s,sands=sands,blds=blds,tents=tents,hero=hero,lamps=lamps,key=key,glow=glow,red=red,amb=amb,fm=fm)
def pose(S,t):
    cam=D.camera(t); setcam(cam,None)
    # night → morning time-lapse: the moon sweeps while he keeps watch
    a=float(keys(t,[(22.4,[-55.]),(23.2,[-50.]),(24.9,[48.]),(26,[52.])])[0]); el=math.radians(38+14*math.cos(math.radians(a)))
    dawn=bump3=float(smooth(lin(t,24.3,25.0)))*(1-float(smooth(lin(t,26.9,27.7))))
    d=Vector((math.sin(math.radians(a))*math.cos(el),-.35*math.cos(el)*-1,math.sin(el))); S['key'].rotation_euler=d.to_track_quat('Z','Y').to_euler()
    S['key'].data.energy=2.6+1.0*dawn; S['key'].data.color=tuple(np.array((.50,.66,1.0))*(1-dawn)+np.array((1.0,.70,.42))*dawn)
    # sands
    for (o,X,Y),F,tg in ((S['sands'][0],D.F1,24.95),(S['sands'][1],D.F3,34.1)):
        k=D.fill(t,F); r=np.hypot(X,Y); R=r.max(); kk=smooth(clamp((k*1.5*R-r)/(.5*R)+0)) if k>0 else 0*X
        h=-D.DEPTH-.12+kk*(D.DEPTH+.05)+(np.sin(X*9+Y*5)*np.sin(Y*11-X*4)*.018)*kk
        g=float(smooth(lin(t,tg-.12,tg+.25))); fl=math.exp(-max(0,t-tg)*3.5)*(t>tg)
        c=np.array(AMBER)*(1-g)*1.35+np.array((.14,1,.22))*g*(1.05+2.2*fl)
        if tg>30: c=c*(1-.93*float(smooth(lin(t,34.15,34.75))))      # the light moves up into the tent
        n=len(X); co=np.empty(n*3); co[0::3]=X; co[1::3]=Y; co[2::3]=h; me=o.data; me.vertices.foreach_set('co',co)
        c4=np.ones((n,4)); c4[:,:3]=c[None]*np.reshape(kk,(-1,1)); me.color_attributes['em'].data.foreach_set('color',c4.ravel()); me.update()
    g1=float(smooth(lin(t,24.8,25.15))); g3=float(smooth(lin(t,33.98,34.3)))
    S['glow'][0].data.energy=160*g1; S['glow'][1].data.energy=110; S['glow'][2].data.energy=170*g3
    emission(S['fm'],(.05,.80,.13),.55+.05*math.sin(t*3))
    for o,x,y,sd in S['blds']:
        w=D.windows(t,x,y,sd); o.color=(1.0*w*3.2,.62*w*3.2,.26*w*3.2,1)
    for b,l,p,sx in S['lamps']:
        if p==D.P1: on=float(smooth(lin(t,24.95,25.2))); on=max(on,(.35 if (math.sin(t*31)+math.sin(t*47)>.9 and sx>0) else 0)*(1-on))
        else: on=1.
        l.data.energy=55*on; b.color=(9*on,5.6*on,2.6*on,1)
    # tents rise with overshoot, buildings under them sink
    pops=0
    for o,k,c in S['tents']:
        q=float(spring(t-D.tent_t(c),1.9,5.5)) if t>D.tent_t(c) else 0
        o.hide_render=q<=.001; o.scale=(max(q,.001)*(1.06-.06*q),)*2+(max(q,.001),); o.color=(.10*1.9,1.0*1.9,.18*1.9,1)
        B=S['blds'][k][0]; b=float(smoother(lin(t,D.tent_t(c)-.28,D.tent_t(c)+.02))); B.location.z=-3.9*b; B.hide_render=b>=1
    q=float(spring(t-34.02,1.9,5.2)) if t>34.02 else 0
    S['hero'].hide_render=q<=.001; S['hero'].scale=(1.32*max(q,.001),)*3; S['hero'].color=(.10*2.4,2.4,.18*2.4,1)
    r=max(D.bump(t,29.6,30.05,30.7,31.4),0); r2=D.bump(t,38.3,38.95,39.6,40.3)
    if r>=r2: S['red'].location=(D.P2[0],D.P2[1]-1.6,1.6); S['red'].data.energy=230*r
    else: S['red'].location=(D.P3[0]+D.G/2,D.P3[1]-1.0*D.G,3.2); S['red'].data.energy=1500*r2
    a1=D.bump(t,22.9,23.3,24.7,25.0); a2=D.bump(t,28.2,28.5,29.9,30.3); a3=D.bump(t,32.3,32.6,33.8,34.1); m=max(a1,a2,a3)
    p=D.P1 if m==a1 else (D.P2 if m==a2 else D.P3); S['amb'].location=(p[0],p[1],2.2); S['amb'].data.energy=90*m
if __name__=='__main__':
    out,res,spp=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]); import time
    S=build(spp,res)
    for a in sys.argv[4:]:
        t=float(a); q=time.time(); pose(S,t); render(f'{out}/C_{round(t*FPS):05d}.exr'); print('T',a,round(time.time()-q,1),flush=True)
