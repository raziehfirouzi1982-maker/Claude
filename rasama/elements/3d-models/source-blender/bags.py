"""The two canvas bags, modelled as sewn cloth panels. Front = -y, z up, bottom centre at the origin."""
from lib import *
S=1/.9
def fabric():
    mesh=mat('mesh_black',c='mesh_c.jpg',n='mesh_n.jpg',orm='mesh_orm.jpg',ns=1.)
    plain=mat('gusset_black',c='plain_c.jpg',n='plain_n.jpg',rough=.60,ns=1.)
    blue=mat('nylon_blue',c='blue_c.jpg',n='blue_n.jpg',orm='blue_orm.jpg',ns=1.,sheen=.18,sheen_c=(.20,.45,1.),sheen_r=.4)
    lin=mat('lining',(.022,.022,.024),.75,n='plain_n.jpg')
    web=mat('webbing_black',c='web_c.jpg',n='web_n.jpg',rough=.60,ns=1.)
    rivet=mat('rivet',(.78,.77,.74),.20,1.); buck=mat('buckle_black',(.026,.025,.025),.44,n='grain_n.jpg',ns=.8)
    return mesh,plain,blue,lin,web,rivet,buck
def rounder(w2,z0,z1,rb,rt=0):
    """map a square-cornered point of the panel to rounded corners (rb bottom, rt top)"""
    def f(x,z):
        for zc,r,s in((z0+rb,rb,-1),(z1-rt,rt,1)):
            if r<=0: continue
            dx=abs(x)-(w2-r); dz=(z-zc)*s
            if dx>0 and dz>0:
                m=max(dx,dz); l=math.hypot(dx,dz); return (math.copysign(w2-r+dx/l*m,x),zc+s*dz/l*m)
        return x,z
    return f
def grid(name,nu,nv,pos,uv,m,parent,skip=None,ang=60):
    bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); V=[[bm.verts.new(pos(i/nu,j/nv)) for j in range(nv+1)] for i in range(nu+1)]
    for i in range(nu):
        for j in range(nv):
            q=[(i,j),(i+1,j),(i+1,j+1),(i,j+1)]
            f=bm.faces.new([V[a][b] for a,b in q])
            for l,(a,b) in zip(f.loops,q): l[L].uv=uv(a/nu,b/nv)
    return bm
def finish(bm,name,m,parent,thick=0,lining=None,out=None,ang=60,flip=None):
    """out: function(centre)->desired outward vector for normal orientation"""
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.normal_update()
    me=bpy.data.meshes.new(name); 
    if out:
        s=sum(f.normal.dot(Vector(out(f.calc_center_median())))*f.calc_area() for f in bm.faces)
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces); s=sum(f.normal.dot(Vector(out(f.calc_center_median())))*f.calc_area() for f in bm.faces)
        if s<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
    bm.to_mesh(me); bm.free(); mm=m if isinstance(m,(list,tuple)) else [m]
    for x in mm: me.materials.append(x)
    o=link(bpy.data.objects.new(name,me),parent)
    if thick:
        n=len(mm); me.materials.append(lining or mm[0]); apply(o,'SOLIDIFY',thickness=thick,offset=-1,material_offset=n,material_offset_rim=n)
    shade(o.data,ang); return o
def arcs(pts,n=8):
    return pts
# ------------------------------------------------------------------ side release buckle, origin = strap slot, front -y, hangs down -z
def buckle(name,m,web,par_top,par_low,at,tilt=0.,rx=0.):
    top=empty(name+'_top',par_top,at); low=empty(name+'_low',par_low,at)
    for e in(top,low): e.rotation_euler=(rx,tilt,0); e.scale=(1.0,.84,.78)
    # cover plate (half outline, mirrored): horns, waist, body with a curved lower lip
    half=[(0,-.115),(.10,-.108),(.17,-.085),(.205,-.045),(.212,0),(.215,.045),(.235,.072),(.268,.074),(.292,.045),(.300,0),(.296,-.055),(.272,-.110),(.235,-.150),(.195,-.190),(.172,-.235),(.170,-.285),(.185,-.335),(.215,-.385),(.236,-.430),(.243,-.520),(.246,-.610),(.225,-.622),(.17,-.640),(.09,-.668),(0,-.680)]
    s=smooth_path([(x,0,z) for x,z in half[1:-3]],70); hp=[(0,half[0][1])]+[(p.x,p.z) for p in s]+[half[-3],half[-2],half[-1]]
    out=hp+[(-x,z) for x,z in reversed(hp[1:-1])]
    c=prism('b_cover',out,.085,(0,-.115,0),m,top,bev=.016,seg=3)
    bar=box('b_bar',(.50,.045,.050),(0,-.062,.055),m,top,bev=.012); 
    # raised pointed-arch pad with a groove line around it
    z0,z1=-.285,-.665
    def w_(t): return .134*math.sin(min(1,t*1.05)*pi/2)**.62
    def pad(u,v): q=2*u-1; x=q*w_(v); hh=.034*math.sqrt(max(0,1-q*q*.98))*min(1,(v*4)**.7); return Vector((x,-.1145-hh,z0+(z1-z0)*v))
    bm=grid('d',22,26,pad,lambda u,v:(u*.25,v*.4),m,top); finish(bm,'b_dome',m,top,out=lambda c:(0,-1,0),ang=60)
    P=[Vector((sg*(w_(t)+.024),-.1155,z0+.030+(z1-z0-.03)*t)) for sg,ts in((-1,[.86-.86*k/24 for k in range(24)]),(1,[.86*k/24 for k in range(1,25)])) for t in ts]
    tube('b_groove',P,.0042,mat('groove',(.004,.004,.004),.7),top,seg=6)
    # prongs, visible in the side windows
    for sg in(-1,1):
        o=[(.150,-.215),(.215,-.225),(.262,-.262),(.285,-.320),(.288,-.385),(.268,-.430),(.20,-.440),(.150,-.440)]; o=[(sg*x,z) for x,z in o]
        prism(f'b_prong{sg}',o,.070,(0,-.098,0),m,top,bev=.018,seg=3)
        for k in range(3): box(f'b_rib{sg}{k}',(.012,.012,.10),(sg*(.232+.018*k),-.100,-.335),m,top,bev=.004)
    # socket body and lower frame with the strap bar
    prism('b_socket',rr(.500,.30,.03,4,0,-.530),.075,(0,-.085,0),m,low,bev=.015)
    prism('b_frame',rr(.590,.345,(.062,.062,.03,.03),6,0,-.720),.105,(0,-.115,0),m,low,holes=[rr(.450,.105,.02,4,0,-.775)],bev=.018,seg=3)
    for sg in(-1,1): prism(f'b_lug{sg}',[(sg*.243,-.42),(sg*.268,-.44),(sg*.294,-.56),(sg*.243,-.56)],.100,(0,-.112,0),m,low,bev=.010)
    box('b_lowbar',(.47,.050,.035),(0,-.052,-.742),m,low,bev=.010)
    T=FLAT(.42,.034); X=(1,0,0)
    # strap seen through the lower window
    sweep('b_strapin',resample([(0,-.030,-.62),(0,-.085,-.725),(0,-.090,-.765),(0,-.050,-.83),(0,-.020,-.90)],16),X,T,web,low)
    return top,low
def FLAT(w,t): return [(-w/2,-t/2),(w/2,-t/2),(w/2,t/2),(-w/2,t/2)]
def rivet_(m,p,par,r=.052,axis='y'):
    return lathe('rivet',[(r,0),(r,.010),(r*.86,.017),(r*.45,.021),(0,.022)],p,m,par,axis=axis,seg=28,ang=50)

# =================================================================== BIG BAG (folded panel)
def bigbag():
    W,H,D=5.60,4.12,1.16; w2,d2=W/2,D/2; mesh,plain,blue,lin,web,rivet,buck=fabric(); G=empty('bigbag'); RB=.42
    HB=H-.17; rnd=rounder(w2,0,HB,RB,.05); nx,nz_=84,60
    def puff(x,z):  # 0 on the seams, 1 in the middle
        a=min(1,(w2-abs(x))/.75); b=min(1,min(z,H-z+.25)/.75); a=max(0,a);b=max(0,b); return (a*a*(3-2*a))*(b*b*(3-2*b))
    def front(sg,seed):
        def pos(u,v):
            x,z=rnd((2*u-1)*w2,v*HB); k=puff(x,z); p=(x,seed,z)
            wr=nz((x*1.0,0,z*.55),1.1,seed)*.12+nz(p,2.2,seed+1)*.032+abs(nz((x*.8,0,z*1.5),1.9,seed+2))*-.035+nz(p,6,seed+3)*.007
            kk=k*(1-.85*max(0,min(1,(z-(H-1.25))/.35))); return (x,sg*(d2+.055*kk+wr*kk),z)
        return pos
    bm=grid('f',nx,nz_,front(-1,1),lambda u,v:((2*u-1)*w2*S,v*HB*S),mesh,G); L=bm.loops.layers.uv['UVMap']
    b2=grid('b',nx,nz_,front(1,5),lambda u,v:(-(2*u-1)*w2*S,v*HB*S),mesh,G)
    # gusset follows the same border points
    B=[(0,1-j/nz_) for j in range(nz_+1)]+[(i/nx,0) for i in range(1,nx+1)]+[(1,j/nz_) for j in range(1,nz_+1)]; pts=[rnd((2*u-1)*w2,v*HB) for u,v in B]
    nd=16; cum=[0]
    for a,b in zip(pts,pts[1:]): cum.append(cum[-1]+math.dist(a,b))
    def gus(u,v):
        i=round(u*(len(pts)-1)); x,z=pts[i]; t=2*v-1; e=1-t*t
        side=1 if abs(x)>w2-.02 else 0; zz=max(0,min(1,(z-.1)/1.2))
        pin=-.10*e*side*zz*(.55+.45*math.sin(z*1.7+x)) + nz((x*.3,v*2.2,z),1.5,8)*.09*e*side
        # vertical fold in the middle of the side panel near the top
        pin-=.10*side*max(0,(z-2.4)/1.5)*math.exp(-(t/.35)**2)
        return (x+math.copysign(pin,x),t*d2,z+(nz((x,v,0),1.5,3)*.0 if z<.01 else 0))
    g=grid('g',len(pts)-1,nd,gus,lambda u,v:((v-.5)*D*S,cum[round(u*(len(pts)-1))]*S),plain,G); 
    for f in g.faces: f.material_index=1
    for src in(b2,g):
        t=bpy.data.meshes.new('t'); src.to_mesh(t); src.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
    finish(bm,'body',[mesh,plain],G,thick=.035,lining=lin,out=lambda c:(c.x/w2**2,c.y/d2**2*1.0,(c.z-H/2)/(H/2)**2),ang=70)
    # back panel runs on up to the flap hinge
    bm=grid('bt',60,6,lambda u,v:((2*u-1)*(w2+.03),d2+.016+.012*v+nz((u*5,v,0),1.2,77)*.02,HB-.10+(H+.055-HB+.10)*v),lambda u,v:((2*u-1)*w2*S,v*.3*S),plain,G); finish(bm,'back_top',plain,G,thick=.022,lining=lin,out=lambda c:(0,1,0),ang=70)
    # seam binding front and back (folded grosgrain tape)
    path=resample([Vector((x,0,z)) for x,z in pts],240)
    for sg,nm in((-1,'front'),(1,'back')):
        P=[]
        for i,p in enumerate(path): P.append(Vector((p.x,sg*d2,p.z))+Vector((nz(p,1.8,4+sg)*.018,nz(p,2.4,6+sg)*.022,0)))
        def sd(i,p,t,sg=sg):
            n=Vector((-t.z,0,t.x)) if True else 0; c=Vector((p.x,0,p.z-H/2)); n=n if n.dot(c)>0 else -n; return n*.80+Vector((0,sg*.60,0))
        sec=[(-.030,-.030),(.062,-.020),(.075,-.008),(.075,.008),(.062,.020),(-.030,.030)]
        sweep(f'binding_{nm}',P,sd,sec,web,G,vlen=.42)
    # mouth hem
    M=resample([(-w2,-d2,HB),(w2,-d2,HB),(w2,d2,HB),(-w2,d2,HB)],160,True); sweep('mouth_hem',M,(0,0,1),[(-.10,-.030),(.012,-.030),(.022,0),(.012,.030),(-.10,.030)],web,G,closed=True)
    # -------- front pocket --------
    px0,px1=-2.60,1.78; pw=(px1-px0)/2; pc=(px0+px1)/2; zt,zb=2.60,.045; dt,db=.17,.43; pr=rounder(pw,zb,zt,.05)
    yf=-(d2+.045)
    def pdep(z): t=(zt-z)/(zt-zb); return dt+(db-dt)*t**.8
    def ppos(u,v):
        x=(2*u-1)*pw; z=zb+(zt-zb)*v; a=max(0,min(1,(pw-abs(x))/.35)); b=max(0,min(1,(z-zb)/.30)); k=a*b
        return (pc+x,yf-pdep(z)-k*(.05+nz((x,0,z),1.3,11)*.12+nz((x,0,z*.6),2.4,12)*.030),z)
    bm=grid('p',64,44,ppos,lambda u,v:((pc+(2*u-1)*pw)*S,(zb+(zt-zb)*v)*S),mesh,G); L=bm.loops.layers.uv['UVMap']
    for sg in(-1,1):   # side walls
        def spos(u,v,sg=sg):
            z=zb+(zt-zb)*u; e=4*v*(1-v); return (pc+sg*(pw-.05*e*(1-u*.4)+nz((v,0,z),2,20+sg)*.03*e),yf+.10-(pdep(z)+.10)*v,z)
        q=grid('ps',44,8,spos,lambda u,v,sg=sg:(sg*v*.5*S,(zb+(zt-zb)*u)*S),mesh,G); t=bpy.data.meshes.new('t'); q.to_mesh(t); q.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
    q=grid('pb',64,8,lambda u,v:(pc+(2*u-1)*pw,yf+.10-(db+.10)*v,zb),lambda u,v:((2*u-1)*pw*S,v*.5*S),mesh,G); t=bpy.data.meshes.new('t'); q.to_mesh(t); q.free(); bm.from_mesh(t); bpy.data.meshes.remove(t)
    o=finish(bm,'pocket',mesh,G,out=lambda c:(0,-1,0),ang=50)
    # pocket flap: from the front panel, over the pocket mouth, hanging
    fz0,fL,fw=2.62,1.28,pw+.05; fr=rounder(fw,-fL,.6,.42)
    def pf(x,s,off=0.):
        """s = distance from the seam along the cloth"""
        r=.17; bend=pi/2*r; a0=.10
        if s<a0: y,z=yf-.012,fz0-s*.05
        elif s<a0+bend: a=(s-a0)/r; y,z=yf-.02-dt*math.sin(a)*1.0,fz0-.01-r*.55*(1-math.cos(a))
        else: d=s-a0-bend; z=fz0-.01-r*.55-d; y=yf-.02-dt-(pdep(min(zt,z))-dt)*1.02-.10*(lambda q:q*q*(3-2*q))(min(1,max(0,d)/.5))
        k=min(1,s/.4); e=max(0,min(1,(fw-abs(x))/.5)); w=(nz((x,0,s),1.2,31)*.075+nz((x*1.6,0,s*.5),2.3,32)*.030)*k
        return Vector((pc+x,y-w-off-.05*e*k,z))
    def fpos(u,v):
        x,q=fr((2*u-1)*fw,-v*fL); return pf(x,-q)
    bm=grid('pf',70,36,fpos,lambda u,v:((2*u-1)*fw*S,-v*fL*S),mesh,G); finish(bm,'pocket_flap',mesh,G,thick=.022,lining=mesh,out=lambda c:(0,-1,.6),ang=70)
    E=[(-fw,-.05)]+[fr(-fw,-fL*j/40) for j in range(3,41)]+[fr(-fw+2*fw*i/90,-fL) for i in range(1,91)]+[fr(fw,-fL+fL*j/40) for j in range(1,38)]+[(fw,-.05)]
    P=resample([pf(x,-q,.004) for x,q in E],220); cen=Vector((pc,-1,1.9))
    def fsd(i,p,t):
        n=t.cross(Vector((0,1,0))); return n if n.dot(p-cen)>0 else -n
    BS=[(-.085,-.020),(.018,-.020),(.028,0),(.018,.020),(-.085,.020)]
    sweep('pocket_binding',P,fsd,BS,web,G,vlen=.42)
    def front_y(x,z,r=.16):
        """front-most y of pocket / pocket flap around (x,z)"""
        m=yf
        for dx in(-r,0,r):
            X=x+dx-pc
            if abs(X)<fw:
                for q in range(14):
                    p=pf(X,.12+(fL-.12)*q/13)
                    if abs(p.z-z)<.11: m=min(m,p.y)
                if zb<z<zt: m=min(m,yf-pdep(z)-.12)
        return m
    def drape(P,gap=.03): 
        o=[Vector((p.x,min(p.y,front_y(p.x,p.z)-gap) if p.z<2.75 else p.y,p.z)) for p in P]
        for _ in range(45): o=[o[0]]+[Vector((b.x,(a.y+2*b.y+c.y)/4,b.z)) for a,b,c in zip(o,o[1:],o[2:])]+[o[-1]]
        return [Vector((a.x,min(a.y,front_y(a.x,a.z)-gap*.8) if a.z<2.7 else a.y,a.z)) for a in o]
    # -------- main flap --------
    piv=empty('flap_pivot',G,(0,d2+.02,H+.02)); FW=w2+.075; FL=.80; R=.26; TL=D+.09; tot=TL+FL; bigbag.TL=TL; mr=rounder(FW,-tot,.6,.60)
    def fl(x,s,off=0.):
        """cloth coordinates -> bag space. s=0 at the back hinge"""
        y0=d2+.02; a0=TL-R; bend=pi/2*R
        hump=.045*math.sin(pi*min(1,s/TL))*(1-(x/FW)**2)
        if s<a0: y=y0-s; z=H+.045+hump; n=Vector((0,0,1))
        elif s<a0+bend: a=(s-a0)/R; y=y0-a0-R*math.sin(a); z=H+.045+hump-R*(1-math.cos(a)); n=Vector((0,-math.sin(a),math.cos(a)))
        else: d=s-a0-bend; y=y0-a0-R-.13*min(1,d/.4)-.06*d; z=H+.045+hump-R-d; n=Vector((0,-1,.05)).normalized()
        k=min(1,s/.3); ed=abs(x)/FW; low=max(0,min(1,(s-TL)/.6))
        w=nz((x*.75,s*.9,0),1.25,41)*.055+nz((x*1.5,s*.45,1),2.0,42)*(.018+.050*low)+nz((x*3.0,s*1.3,2),2.0,43)*.014+low*(nz((x*1.9+s*.7,s*.35,5),1.7,46)*.055+nz((x*3.4-s*.8,s*.5,6),1.6,47)*.022)+nz((x*1.3+s*.8,s*2.6-x*.5,3),4.0,44)*.0055
        z_=(-.075*math.sin(pi*min(1,s/TL))**2*max(0,(ed-.80)/.20)) if s<TL else 0  # side edges sag over the gusset
        return Vector((x,y,z+z_))+n*(w*k+off)
    bigbag.fl=fl
    def mpos(u,v): x,q=mr((2*u-1)*FW,-v*tot); return fl(x,-q)-Vector(piv.location)
    bm=grid('mf',110,64,mpos,lambda u,v:((2*u-1)*FW*S,-v*tot*S),blue,piv); finish(bm,'flap',blue,piv,thick=.022,lining=lin,out=lambda c:(0,-1,1),ang=70)
    E=[(-FW,-.02)]+[mr(-FW,-tot*j/60) for j in range(1,61)]+[mr(-FW+2*FW*i/110,-tot) for i in range(1,111)]+[mr(FW,-tot+tot*j/60) for j in range(1,60)]+[(FW,-.02)]
    P=resample([fl(x,-q,.004)-Vector(piv.location) for x,q in E],330)
    def normal(x,s): a=fl(x+.02,s)-fl(x-.02,s); b=fl(x,s+.02)-fl(x,s-.02); n=a.cross(b); return -n.normalized()
    # tape normal = cloth normal: build frames from cloth coordinates
    Q=resample([Vector((x,q,0)) for x,q in E],330); P=[fl(p.x,-p.y,-.009)-Vector(piv.location) for p in Q]
    def msd(i,p,t):
        q=Q[i]; n=normal(q.x,max(.03,-q.y)); s=t.cross(n); c=Vector((q.x,0,0)); inn=fl(q.x*.97,-(q.y+tot*.5)*.97+tot*.5)-fl(q.x,-q.y); return s if s.dot(inn)<0 else -s
    sweep('flap_binding',P,msd,[(-.090,-.022),(.016,-.024),(.030,0),(.016,.024),(-.090,.022)],web,piv,vlen=.42)
    # -------- print on the flap (silver) : patch that follows the cloth --------
    ink=mat('print_silver',c='decal_flap.png',alpha=True,rough=.42,metal=.15,ext='EXTEND',n=None)
    x0,x1,s0,s1=PRINT; bm=grid('pr',120,60,lambda u,v:fl(x0+(x1-x0)*u,s0+(s1-s0)*v,.0035)-Vector(piv.location),lambda u,v:(u,1-v),ink,piv); finish(bm,'flap_print',ink,piv,out=lambda c:(0,-1,1),ang=80)
    # -------- buckle straps --------
    T=FLAT(.385,.024); X=Vector((1,0,0))
    def LOOP(e,x):
        ym=min(fl(x+dx,ss).y for dx in(-.2,0,.2) for ss in np.linspace(TL,tot,12))-piv.location.y-.012-.055
        return [Vector((e.x,(e.y+ym)/2-.012,e.z-.08)),Vector((e.x,ym-.030,e.z-.145)),Vector((e.x,ym-.020,e.z-.190)),Vector((e.x,ym+.012,e.z-.180)),Vector((e.x,(e.y+ym)/2+.02,e.z-.09))]
    for i,(x,tl,tail) in enumerate(((-1.73,.10,-.42),(1.72,0.,0.))):
        sA=TL+.03; n0=normal(x,sA+.1); A=[fl(x,sA+.34*k/8,.018)-Vector(piv.location) for k in range(9)]
        sweep(f'strap_sewn_{i+1}',resample(A,14),X,T,web,piv)
        A=[fl(x,sA+.06+.20*k/6,.044)-Vector(piv.location) for k in range(7)]; e=A[-1]; A+=[*LOOP(e,x)]
        sweep(f'strap_loop_{i+1}',smooth_path(A,40),X,T,web,piv)
        q=fl(x,sA+.105,.056)-Vector(piv.location); bigbag.riv=getattr(bigbag,'riv',[])+[q+Vector(piv.location)]; rivet_(rivet,q,piv)
        st=e+Vector((0,.0,-.160)); st.y=min(fl(x+dx,ss).y for dx in(-.2,0,.2) for ss in np.linspace(sA+.2,tot,12))-piv.location.y-.012; wp=st+Vector(piv.location)
        # stitches
        thr=mat('thread',(.010,.010,.011),.6)
        for zz in(.215,): 
            for k in range(11): p=fl(x-.16+.032*k,sA+zz,.034+.012)-Vector(piv.location); box('stitch',(.016,.008,.007),p,thr,piv)
        t,l=buckle(f'buckle_{i+1}',buck,web,piv,G,(0,0,0),tilt=tl,rx=.02); t.location=st; l.location=wp
        # tail below the buckle and the anchor strap behind it
        z0=wp.z-.62; x2=wp.x-math.tan(tl)*.62; L_=(1.35 if i==0 else .72)
        A=[Vector((x2,wp.y-.02,z0+.05)),Vector((x2-.03*(i==0),wp.y-.035,z0-.10)),Vector((x2+tail*.35,wp.y+.005-.10*(i==0),z0-L_*.5)),Vector((x2+tail*.75,wp.y-.02-.24*(i==0),z0-L_))]
        dr=(A[-1]-A[0]).normalized(); sweep(f'strap_tail_{i+1}',drape(smooth_path(A,34)),dr.cross(Vector((0,-1,0))),T,web,G)
        A=[Vector((x2,wp.y+.03,z0+.05)),Vector((x2,yf-.05,z0-.25)),Vector((x2,yf-.035,z0-.62))]; sweep(f'strap_anchor_{i+1}',smooth_path(A,18),X,T,web,G)
    # -------- carry handle --------
    hz=3.02; hy=yf-.03; HX=(-1.04,.78)
    for x in HX:
        sweep('handle_tab',resample([(x+.03,hy+.004,hz+.12),(x+.03,hy+.004,hz-.11)],4),(1,0,0),FLAT(.29,.030),web,G); rivet_(rivet,(x+.02,hy-.052,hz-.02),G,.050)
    a,b=HX; m_=(a+b)/2; hw=(b-a)/2
    C=[(a+.02,hy-.012,hz-.10),(a+.00,hy-.026,hz+.02),(a-.02,hy-.075,hz+.10),(a-.08,hy-.15,hz+.02),(a-.20,hy-.22,hz-.35),(a-.30,hy-.29,hz-.85),(a-.22,hy-.35,hz-1.32),(a+.16,hy-.42,hz-1.62),(m_,hy-.45,hz-1.78),(b-.16,hy-.42,hz-1.62),(b+.16,hy-.35,hz-1.32),(b+.20,hy-.29,hz-.85),(b+.13,hy-.22,hz-.35),(b+.05,hy-.15,hz+.02),(b+.02,hy-.075,hz+.10),(b,hy-.026,hz+.02),(b-.02,hy-.012,hz-.10)]
    HP=drape(smooth_path(C,170),.035)
    def hs(i,p,t):
        u=i/(len(HP)-1); f=math.sin(pi*u); n=Vector((0,-1,.10+1.0*f**5)); s=t.cross(n); s0=Vector((1,0,0)); k=min(1,min(u,1-u)/.055); sg=1 if s.dot(Vector((1,0,0)))*(1) >=0 else 1
        s=s.normalized(); ref=s if u<.5 else s
        e=Vector((-1,0,0)) if u<.5 else Vector((1,0,0)); e=e if e.dot(s)>0 else -e
        return e*(1-k)+s*k
    sweep('handle',HP,hs,FLAT(.25,.024),web,G)
    G['W'],G['H'],G['D']=W,H,D
    return G,piv
PRINT=(-1.52,1.40,.80,1.52)      # x0,x1,s0,s1 of the print patch in flap cloth coordinates (see decals.py)

# =================================================================== SMALL BAG (device)
def smallbag():
    W,H,D=3.28,3.34,1.85; LH=.30; Z=H-LH; w2,d2=W/2,D/2; mesh,plain,blue,lin,web,rivet,buck=fabric(); G=empty('smallbag'); RC=.33
    def ringpts(w,d,r,n):
        o=rr(w,d,r,10); P=resample([Vector((x,y,0)) for x,y in o],n,True); return P
    N=200
    def loop(z):
        t=z/Z; tw=1-.03*(1-t)**1.5; return ringpts(W*tw,D*tw,RC+.05*(1-t),N)
    ref=ringpts(W,D,RC,N); cum=[0]
    for i in range(N): cum.append(cum[-1]+(ref[(i+1)%N]-ref[i]).length)
    per=cum[-1]; tiles=round(per*S)
    nv=56
    def wall(z,i,Lp):
        p=Lp[i%N]; t=z/Z; n=Vector((p.x/w2**3*abs(p.x),p.y/d2**3*abs(p.y),0)).normalized() if p.length else Vector((0,0,0))
        flat=max(abs(p.x)/w2,abs(p.y)/d2); e=math.sin(pi*min(1,max(0,t)))
        fc=1-max(0,(abs(p.x)/w2)**4*(abs(p.y)/d2)**4)
        w=nz((p.x,p.y,z*.7),1.0,51)*.13+nz((p.x*1.2,p.y*1.2,z*.5),2.3,52)*.045+abs(nz((p.x,p.y,z*1.8),1.7,53))*-.045
        low=math.exp(-((z-.35)/.30)**2)*abs(nz((p.x*1.5,p.y*1.5,z*2.5),1.6,54))*-.12
        return Vector((p.x,p.y,z))+n*((w+.055)*e*fc+low*min(1,z/.12))
    loops=[loop(Z*j/nv) for j in range(nv+1)]
    bm=grid('w',N,nv,lambda u,v:wall(Z*v,round(u*N),loops[round(v*nv)]),lambda u,v:(cum[round(u*N)]*tiles/per,Z*v*S),mesh,G)
    # floor
    base=loops[0]; c=bm.verts.new((0,0,0)); vs=[bm.verts.new((p.x,p.y,0)) for p in base]
    for i in range(N): bm.faces.new((vs[i],vs[(i+1)%N],c))
    finish(bm,'body',mesh,G,thick=.040,lining=lin,out=lambda c:(c.x,c.y,-.1 if c.z<.01 else 0),ang=70)
    bp=[Vector((p.x*1.012,p.y*1.014,.021)) for p in base]; tube('base_piping',bp,.021,mat('piping_black',(.016,.016,.017),.5,n='plain_n.jpg'),G,closed=True)
    # zipper tape + coil just under the lid
    ed=[Vector((p.x,p.y,0)) for p in ref]
    def outw(i,p,t): n=t.cross(Vector((0,0,1))); return n if n.dot(Vector((p.x,p.y,0)))>0 else -n
    zp=mat('zipper_black',c='zip_c.jpg',n='zip_n.jpg',rough=.35)
    P=[Vector((p.x*1.012,p.y*1.018,Z-.030)) for p in ed]; sweep('zipper',P,(0,0,1),[(-.055,-.012),(.055,-.012),(.050,.012),(0,.026),(-.050,.012)],zp,G,closed=True)
    # flap hem lines above/below the coil
    for z,r,nm in((Z-.100,.016,'a'),): tube('zip_seam_'+nm,[Vector((p.x*1.008,p.y*1.012,z)) for p in ed],r,mats_pip(),G,closed=True,seg=8)
    # ---- lid ----
    piv=empty('lid_pivot',G,(0,d2,Z)); off=Vector((0,-d2,-Z)); 
    def band(u,v):
        i=round(u*N); p=ref[i%N]; b=math.sin(pi*v)*.022+nz((p.x,p.y,v),1.6,61)*.030*math.sin(pi*v); q=Vector((p.x,p.y,0)); k=1+b/max(.5,q.length); dz=tz(p.x,p.y)*v
        return Vector((p.x*k*1.006,p.y*k*1.010,Z+LH*v+dz))+off
    def tz(x,y):    # the soft top edge waves a little and lifts at the front-left corner
        return nz((x,y,0),.85,62)*.10+.02*math.sin(2.2*x+.6)
    bm=grid('lb',N,10,band,lambda u,v:(cum[round(u*N)]*tiles/per,(Z+LH*v)*S),mesh,piv); finish(bm,'lid_band',mesh,piv,thick=.030,lining=lin,out=lambda c:(c.x,c.y+d2,0),ang=70)
    # blue top: disc grid, slightly sunken towards the front with soft creases
    R_=26; bm=bmesh.new(); L=bm.loops.layers.uv.new('UVMap'); ringv=[]
    def top(p,k):
        x,y=p.x*k,p.y*k; e=1-k**6; z=Z+LH+tz(p.x,p.y)*k**2+tz(x,y)*(1-k**2)
        w=nz((x*1.2+y*.6,y*2.4-x*.4,3),3.6,65)*.010+nz((x,y,0),1.1,63)*.075+nz((x*.5+y*.4,y*2.2,1),1.6,64)*.045-.07*math.exp(-((y+d2*.62)/.32)**2)
        cr=-.045*math.exp(-((y-.10-.22*x+.05*math.sin(3*x))/.045)**2)*max(0,min(1,(x+.6)/1.2))
        return Vector((x,y,z+(w+cr)*e))+off
    for r in range(R_+1): k=r/R_; ringv.append([bm.verts.new(top(p,k)) for p in ref] if r else [bm.verts.new(top(ref[0],0))])
    uvp=lambda v:((v.co.x)*S,(v.co.y)*S)
    for r in range(R_):
        for i in range(N):
            j=(i+1)%N; a,b=ringv[r],ringv[r+1]; q=[a[0],b[i],b[j]] if r==0 else [a[i],b[i],b[j],a[j]]; f=bm.faces.new(q)
            for l in f.loops: l[L].uv=uvp(l.vert)
    finish(bm,'lid_top',mat('nylon_blue_lid',c='blue_lid_c.jpg',n='blue_n.jpg',orm='blue_orm.jpg',ns=1.,sheen=.12,sheen_c=(.25,.40,1.),sheen_r=.4),piv,thick=.020,lining=lin,out=lambda c:(0,0,1),ang=70)
    P=[top(p,1)+Vector((p.x*.010,p.y*.014,.012)) for p in ref]; tube('lid_piping',P,.034,mats_pip(),piv,closed=True,seg=12)
    # ---- zip pullers (pair) ----
    zinc=mat('puller_dark',(.16,.16,.165),.28,1.); blkp=mat('buckle_black',(.026,.025,.025),.44,n='grain_n.jpg')
    for sg,x in((-1,.72),(1,.86)):
        y=-d2*1.018-.040; box('slider',(.085,.045,.060),(x,y,Z-.03),blkp,G,bev=.012); 
        lp=[Vector((x+.022*math.cos(a),y-.030,Z-.045+.022*math.sin(a))) for a in [2*pi*i/16 for i in range(16)]]; tube('pull_loop',lp,.007,zinc,G,closed=True,seg=8)
        a=sg*math.radians(42); L_=.235; o=prism('pull_tab',rr(.030,L_,.013,5,0,-L_/2),.012,(x+sg*.02,y-.040,Z-.060),zinc,G,bev=.003); o.rotation_euler=(math.radians(-6),-a,0)
    # ---- webbing handles front and back ----
    for sg in(-1,1):
        a,b=-.70,.78
        def surf(x,z): return sg*(d2*(1-.03*(1-z/Z)**1.5)+.075)
        C=[(a,Z-.075),(a,Z-.35),(a+.015,Z-.80),(a+.09,Z-1.18),(a+.32,Z-1.55),((a+b)/2,Z-1.74),(b-.32,Z-1.55),(b-.09,Z-1.18),(b-.015,Z-.80),(b,Z-.35),(b,Z-.075)]
        HP=smooth_path([(x,surf(x,z)+sg*(.050+.17*math.sin(pi*min(1,(Z-z)/1.95))),z) for x,z in C],130)
        def hs(i,p,t,sg=sg): u=i/129; return t.cross(Vector((0,sg,.10+.95*math.sin(pi*u)**5)))
        sweep(f'handle_{"front" if sg<0 else "back"}',HP,hs,FLAT(.255,.024),web,G)
        for x in(a,b): sweep('handle_seam',resample([(x-.15,surf(x,Z-.09)+sg*.050,Z-.082),(x+.15,surf(x,Z-.09)+sg*.050,Z-.082)],4),(0,0,1),FLAT(.050,.022),web,G)
    G['W'],G['H'],G['D']=W,H,D
    return G,piv
def mats_pip(): return mat('piping_black',(.016,.016,.017),.5,n='plain_n.jpg')
