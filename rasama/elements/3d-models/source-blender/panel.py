"""Folding solar panel, 2 x 20 W. Open = flat, glass facing -y (glTF +Z). Origin = centre of the open panel.
right_half_pivot sits on the hinge axis (front plane); rotate it about the vertical axis by -pi (glTF Y) to close glass to glass."""
from lib import *
W,H,TH=5.0,3.82,.25; F=.105; GAP=.062
def build():
    G=empty('panel'); fr=mat('panel_frame',c='frame_c.jpg',n='frame_n.jpg',orm='frame_orm.jpg',ns=.4); cell=mat('solar_cells',c='solar_c.jpg',orm='solar_orm.jpg',rough=.1,coat=1.,coat_r=.035,ext='EXTEND')
    caulk=mat('silicone_white',(.80,.79,.78),.35); chrome=mat('chrome',(.83,.82,.80),.10,1.); back=mat('backsheet',(.72,.73,.74),.55); blk=mat('junction_black',(.012,.012,.013),.45,n='grain_n.jpg'); hin=mat('hinge_grey',(.30,.29,.27),.45,.5)
    def half(sign,par):
        cx=sign*(W/2+GAP/2)
        # four mitred channel bars: face, outer wall, back lip
        def bar(name,a,b,nrm):
            """a,b = outer corners (x,z); nrm = inward direction. mitre at 45 deg"""
            a,b,n=Vector((a[0],0,a[1])),Vector((b[0],0,b[1])),Vector((nrm[0],0,nrm[1])); t=(b-a).normalized()
            sec=[(0,.004),(.004,0),(F-.004,0),(F,.004),(F,.030),(.022,.030),(.022,TH-.022),(.080,TH-.022),(.080,TH),(.004,TH),(0,TH-.004)]
            bm=bmesh.new(); e=.0016; R=[[bm.verts.new(p+n*u+t*s*(u+e)+Vector((0,-TH/2+v,0))) for u,v in sec] for p,s in((a,1),(b,-1))]
            k=len(sec)
            for i in range(k): bm.faces.new((R[0][i],R[0][(i+1)%k],R[1][(i+1)%k],R[1][i]))
            for r in R: bm.faces.new(r)
            o=from_bm(name,bm,fr,par,ang=30); return o
        x0,x1=cx-W/2,cx+W/2; s='L' if sign<0 else 'R'
        bar(f'frame_{s}_top',(x0,H/2),(x1,H/2),(0,-1)); bar(f'frame_{s}_bottom',(x0,-H/2),(x1,-H/2),(0,1)); bar(f'frame_{s}_a',(x0,-H/2),(x0,H/2),(1,0)); bar(f'frame_{s}_b',(x1,-H/2),(x1,H/2),(-1,0))
        gy=-TH/2+.020; q=quad(f'glass_{s}',(x0+F,gy,H/2-F),(W-2*F,0,0),(0,0,-(H-2*F)),cell,par)
        # hand-run silicone bead, slightly irregular
        P=[]; w,h=W-2*F-.012,H-2*F-.012
        for (ax,az),(bx,bz) in zip([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)],[(w/2,-h/2),(w/2,h/2),(-w/2,h/2),(-w/2,-h/2)]):
            for i in range(26): t=i/26; P.append(Vector((cx+ax+(bx-ax)*t,gy-.004,az+(bz-az)*t)))
        i0=sign*5
        def sd(i,p,t): return t.cross(Vector((0,1,0)))
        o=sweep(f'silicone_{s}',P,sd,[(-.030,0),(-.024,.012),(-.006,.019),(.014,.013),(.022,0)],caulk,par,closed=True,ang=70)
        for v in o.data.vertices: k=nz(v.co,5,i0)*.007+nz(v.co,22,i0)*.004; v.co.x+=k*(1 if abs(v.co.x-cx)>w/2-.06 else 0); v.co.z+=k*(1 if abs(v.co.z)>h/2-.06 else 0)
        # back sheet, junction box, cable glands
        box(f'back_{s}',(W-.05,.014,H-.05),(cx,TH/2-.035,0),back,par); 
        jx=cx-sign*.9; jb=prism(f'junction_{s}',rr(.92,.62,.05,5,jx,H/2-.62),.13,(0,TH/2-.030,0),blk,par,bev=.012,seg=3)
        for k in(-1,1): cyl(f'gland_{s}{k}',.055,.12,(jx+k*.2,TH/2+.035,H/2-1.02),blk,par,axis='z',seg=20)
    half(-1,G)
    pv=empty('right_half_pivot',G,(0,-TH/2,0)); hold=empty('right_half',pv,(0,TH/2,0)); half(1,hold)
    # piano hinge: leaves on the inner side walls, knuckles on the axis (front plane)
    n=25; L=H-.36; st=L/n
    for i in range(n):
        z=-L/2+st*i; p=G if i%2==0 else pv; y=-TH/2 if i%2==0 else 0
        cyl(f'hinge_knuckle_{i:02d}',.0265,st-.008,(0,y+.0,z+.004),hin,p,axis='z',seg=16,bev=.002)
    for s,p,y0 in((-1,G,0),(1,hold,0)): box(f'hinge_leaf_{s}',(.010,.17,L),(s*(GAP/2-.006),-TH/2+.085,0),hin,p)
    cyl('hinge_pin',.011,L+.01,(0,-TH/2,-L/2-.005),chrome,G,axis='z',seg=12)
    # ---- toggle latch on the outer wall of the left half, catch on the right half ----
    x=-(W+GAP/2); K=empty('latch',G,(x,0,.02))
    box('latch_base',(.016,.17,.30),(-.008,.01,0),chrome,K,bev=.004)
    for s in(-1,1): box(f'latch_ear_{s}',(.085,.014,.10),(-.050,.01+s*.062,.02),chrome,K,bev=.004)
    lv=prism('latch_lever',[(-.030,-.13),(-.030,.03),(-.052,.085),(-.100,.115),(-.118,.100),(-.090,.060),(-.060,.010),(-.048,-.13)],.105,(0,-.0425,0),chrome,K,bev=.005); 
    cyl('latch_axle',.013,.150,(-.066,-.065,.030),chrome,K,axis='+y',seg=14)
    P=[(-.075,-.030,.03),(-.095,-.10,.03),(-.090,-.135,.03),(-.080,-.150,.0),(-.075,-.150,-.06),(-.080,-.135,-.09),(-.095,-.10,-.09),(-.075,-.030,-.09)]
    tube('latch_bail',smooth_path(P,40),.0105,chrome,K,seg=10)
    xr=W+GAP/2; C=empty('catch',hold,(xr,0,.02)); box('catch_base',(.014,.11,.20),(.007,.02,0),chrome,C,bev=.004); prism('catch_hook',[(.014,.06),(.055,.06),(.060,.045),(.034,.040),(.030,-.02),(.014,-.02)],.09,(0,-.025,0),chrome,C,bev=.004)
    return G,pv
