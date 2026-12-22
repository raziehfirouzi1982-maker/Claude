"""Power station. x right, front = -y, z up; bottom centre at the origin. Built from photos 04-09."""
from lib import *
W,H=3.0,2.48; FT=.045       # front sheet, foot height
Y0=-.29                     # front face plane
FD=.55; SD=.45; T=.023      # flange depth, side depth, sheet thickness (2 mm)
def mats():
    blue=mat('blue_powder',c=None,color=(.0030,.222,.630),orm='powder_orm.jpg',n='powder_n.jpg',ns=.55,coat=.2,coat_r=.25)
    return blue
def build():
    G=empty('station'); blue=mats()
    ink=mat('ink',c='decal_front.png',alpha=True,rough=.42,ext='EXTEND'); inkR=mat('ink_side',c='decal_right.png',alpha=True,rough=.42,ext='EXTEND'); inkG=mat('ink_gauge',c='decal_gauge.png',alpha=True,rough=.35,ext='EXTEND')
    blk=mat('black_plastic',(.012,.012,.013),.42,n='grain_n.jpg'); rub=mat('black_rubber',(.014,.014,.015),.62,n='grain_n.jpg'); prnt=mat('grip_print',(.010,.010,.011),.50,n='grain_n.jpg')
    zinc=mat('zinc_polished',(.80,.81,.80),.16,1.); cap=mat('cap_brushed',(.80,.81,.80),.18,1.); hole=mat('hole',(.002,.002,.002),.8); brass=mat('contact',(.75,.62,.38),.25,1.); alu=mat('connector_nickel',(.62,.60,.55),.22,1.)
    # ---- one folded sheet: bottom flange -> front -> top flange -> handle plate ----
    R=1.88; cz=3.21-R; top=3.13
    def hw(kind,v):
        if kind=='arch':
            z=v; e=.055; x=math.sqrt(max(0,R*R-(max(z,2.50)-cz)**2)); x=min(x,1.485); return x
        if kind=='bot':                     # rounded rear corners
            r=.17; d=FD-v; return 1.5 if d>r else 1.5-r+math.sqrt(max(0,r*r-(r-d)**2))
        return 1.5
    rows=[]; add=lambda y,z,w:rows.append((y,z,w)); b=.034
    for i in range(13): v=FD*(1-(i/12)); v=FD-(FD-b)*(1-math.cos(pi/2*i/12)); add(v,0,hw('bot',v))
    for i in range(1,6): a=pi/2*i/6; add(b-b*math.sin(a),b-b*math.cos(a),1.5)
    for i in range(9): add(0,b+(H-2*b)*i/8,1.5)
    for i in range(1,6): a=pi/2*i/6; add(b-b*math.cos(a),H-b+b*math.sin(a),1.5)
    B=.06
    for i in range(5): add(b+(FD-B-b)*i/4,H,1.5-(.0 if i<4 else .004))
    for i in range(1,7): a=pi/2*i/7; z=H+B-B*math.cos(a); add(FD-B+B*math.sin(a),z,1.5-.015*i/6)
    for i in range(41): z=H+B+(top-H-B)*(i/40); add(FD,z,hw('arch',z))
    bm=bmesh.new(); nc=24; gr=[[bm.verts.new((w*(2*j/nc-1),y+Y0,z+FT)) for j in range(nc+1)] for y,z,w in rows]
    for p,q in zip(gr,gr[1:]):
        for j in range(nc): bm.faces.new((p[j],p[j+1],q[j+1],q[j]))
    sheet=from_bm('body_sheet',bm,blue,G,uv=None); 
    # keep the outer face where it is, thickness goes inward (towards +y at the front)
    sheet.data.update(); f=min(sheet.data.polygons,key=lambda p:(Vector(p.center)-Vector((0,Y0,1.2))).length)
    if f.normal.y>0: sheet.data.flip_normals()
    apply(sheet,'SOLIDIFY',thickness=T,offset=-1,use_even_offset=True)
    hc=prism('c',rr(1.17,.46,.062,8,0,2.635+.23),.3,(0,Y0+FD-.15,FT),blue)   # hand hole, runs under the grip
    # window behind the LED is not cut: diffuser sits on the sheet
    cut(sheet,[hc]); bevel(sheet,.006,2,40); shade(sheet.data,30); boxuv(sheet); apply(sheet,'WEIGHTED_NORMAL',keep_sharp=True,weight=100)
    # ---- inner box (sides + back) ----
    bw=1.5-.030; bm=bmesh.new(); 
    inner=prism('body_box',rr(2*bw,SD-T,(.012,.012,.03,.03),4,0,T+(SD-T)/2),H-.024-.05,(0,Y0,FT+.050),blue,G,plane='xy',bev=.004)
    # ports: holes through the right wall and pockets behind
    XR=bw; zy=lambda px:FT+H-.030-px/810; yd=lambda py:Y0+T+(858-py)/810*.85
    cs=[]; jacks=[(726,566),(866,566),(1003,570),(1101,570),(1198,570),(1296,570),(1641,566)]
    for px,py in jacks: cs.append(cyl('c',.0345,.2,(XR-.12,yd(py),zy(px)),hole,axis='x',seg=28))
    for px in (160,337): cs.append(box('c',(.26,.075,.133),(XR,yd(537),zy(px)),hole,bev=.008))
    cut(inner,cs); shade(inner.data,30); boxuv(inner)
    for i,(px,py) in enumerate(jacks):
        y,z=yd(py),zy(px)
        lathe(f'jack_{i+1}',[(.0342,0),(.0342,.100),(.0315,.104),(.0290,.100),(.0290,.012),(0,.012)],(XR-.110,y,z),blk,G,axis='x',seg=28)
        cyl(f'jack_pin_{i+1}',.0085,.075,(XR-.10,y,z),zinc,G,axis='x',seg=12); box(f'jack_leaf_{i+1}',(.05,.022,.006),(XR-.055,y,z+.026),brass,G)
    for i,px in enumerate((160,337)):
        y,z=yd(537),zy(px); c=(XR-.06,y,z)
        sh=box(f'usb_shell_{i+1}',(.118,.070,.127),(XR-.063,y,z),alu,G,bev=.004); cu=box('c',(.2,.060,.117),(XR+.005,y,z),hole); cut(sh,[cu]); shade(sh.data,30)
        box(f'usb_tongue_{i+1}',(.09,.020,.100),(XR-.058,y+.012,z),blk,G)
        for k in range(4): box(f'usb_pin_{i+1}{k}',(.055,.002,.012),(XR-.052,y+.0015,z+(k-1.5)*.024),brass,G)
    # ---- decals ----
    e=.0022
    quad('print_front',(-1.5+.12,Y0-e,FT+H-1.90),(2.78,0,0),(0,0,-.54),ink,G)
    quad('print_right',(XR+e,Y0+T,FT+H-.030),(0,.45,0),(0,0,-2.38),inkR,G)
    # ---- acrylic plate with printed frame, LED window and gauge slot ----
    fx=lambda p:p/320-1.5; fz=lambda p:FT+H-p/320
    acr=mat('acrylic',(.34,.62,.90),.06,ior=1.49,a=.055); acre=mat('acrylic_edge',(.74,.90,.92),.16,ior=1.49,a=.80)
    ax0,ax1,az1,az0=fx(94),fx(920),fz(4.5),fz(249); ya=Y0-.066; at=.040
    s0,s1,s2,s3=fx(753.5),fx(893),fz(206.5),fz(224.5)
    plate=prism('acrylic_plate',rr(ax1-ax0,az1-az0,.105,10,(ax0+ax1)/2,(az0+az1)/2),at,(0,ya,0),acr,G,holes=[rr(s1-s0,s2-s3,.006,2,(s0+s1)/2,(s2+s3)/2)])
    bevel(plate,.0045,2,40); shade(plate.data,30); boxuv(plate)
    plate.data.materials.append(acre)
    for p in plate.data.polygons:
        if abs(p.normal.y)<.8: p.material_index=1
    fr=mat('frame_ink',(.006,.006,.007),.38)
    ox0,ox1,oz1,oz0=fx(151),fx(810.5),fz(70),fz(183.5); th=.031; cx,cz_=(ox0+ox1)/2,(oz0+oz1)/2; w_,h_=ox1-ox0,oz1-oz0
    prism('led_frame',rr(w_,h_,.036,6,cx,cz_),.0015,(0,ya+at+.0005,0),fr,G,holes=[rr(w_-2*th,h_-2*th,.010,3,cx,cz_)])
    led=mat('LED_light',(.80,.80,.775),.55,emit=(1.,.965,.90),emit_s=0.)
    prism('led_diffuser',rr(w_-.03,h_-.03,.012,3,cx,cz_),.022,(0,Y0-.0232,0),led,G)
    gl=mat('gauge_light',(.004,.004,.006),.25,emit=(.10,.22,1.),emit_s=0.)
    box('gauge_window',(s1-s0-.004,.012,s2-s3-.004),((s0+s1)/2,Y0-.007,(s2+s3)/2),gl,G)
    quad('print_gauge',(fx(755)-.012,ya+at+.001,s2+.080),(.46,0,0),(0,0,-.075),inkG,G)
    for i,(px,pz) in enumerate(((133.5,130),(478.5,56),(479,198.5),(825,131))):
        # screw cap: thin polished dome, on a spacer through the plate
        r=.066; lathe(f'cap_{i+1}',[(r*.97,0),(r,.006),(r,.026),(r*.985,.031),(r*.93,.0355),(r*.75,.040),(r*.45,.0435),(0,.045)],(fx(px),ya,fz(pz)),cap,G,axis='y',seg=56,ang=40)
        cyl(f'spacer_{i+1}',.030,.066,(fx(px),Y0,fz(pz)),zinc,G,axis='y',seg=24)
    # ---- grip: printed clip over the top edge ----
    gt=top+.012; z0=2.955; yf=Y0+FD
    def prof(w,z0,r): return [(-w,gt),(-w,z0+r)]+[(-w+r-r*math.cos(a),z0+r-r*math.sin(a)) for a in [pi/2*i/8 for i in range(1,9)]]+[(w-r+r*math.sin(a),z0+r-r*math.cos(a)) for a in [pi/2*i/8 for i in range(0,8)]]+[(w,z0+r)]
    def prof2(w,z0,r): return prof(w,z0,r)+[(w,gt)]
    prism('grip_front',prof2(.705,z0,.125),.082,(0,yf-.082-.001,FT),prnt,G,bev=.010,seg=3)
    prism('grip_back',prof2(.705,z0,.125),.060,(0,yf+T+.001-.0,FT),prnt,G,bev=.010,seg=3)
    box('grip_top',(1.41,.082+T+.060,.022),(0,yf+(T+.060-.082)/2,FT+gt+.009),prnt,G,bev=.008,seg=3)
    # ---- acorn nuts on the handle plate ----
    for i,x in enumerate((-1.155,1.155)):
        z=FT+2.600; lathe(f'nut_washer_{i+1}',[(.060,0),(.060,.010),(.030,.010)],(x,yf,z),zinc,G,axis='y',seg=36)
        lathe(f'nut_hex_{i+1}',[(.050,0),(.054,.004),(.054,.034),(.047,.040)],(x,yf-.010,z),zinc,G,axis='y',seg=6,ang=20)
        lathe(f'nut_dome_{i+1}',[(.045,0),(.045,.012)]+[(.045*math.cos(a),.012+.045*math.sin(a)) for a in [pi/2*k/9 for k in range(1,10)]],(x,yf-.049,z),zinc,G,axis='y',seg=36,ang=60)
        cyl(f'nut_bolt_{i+1}',.052,.028,(x,yf+T+.028,z),zinc,G,axis='y',seg=6)
    # ---- left side ----
    XL=-bw; ym=Y0+T+.215
    #  12 V socket with its hinged rubber cap
    z=zy(392); lathe('socket_flange',[(.182,0),(.182,.022),(.172,.034),(.150,.038),(.150,.052),(0,.052)],(XL,ym,z),rub,G,axis='-x',seg=64)
    lathe('socket_cap',[(.146,0),(.150,.004),(.150,.030),(.140,.044),(.128,.048),(.082,.050),(.078,.047),(.074,.050),(0,.053)],(XL-.052,ym,z),rub,G,axis='-x',seg=64)
    prism('socket_tab',rr(.092,.13,(.046,.046,.012,.012),8,ym,z-.185),.016,(XL-.070,0,0),rub,G,plane='yz',bev=.004)
    for s in(-1,1): prism(f'socket_hinge_{s}',rr(.074,.13,(.01,.01,.037,.037),8,ym+s*.046,z+.185),.018,(XL-.070,0,0),rub,G,plane='yz',holes=[rr(.026,.052,.013,6,ym+s*.046,z+.198)],bev=.003)
    text3d('socket_12v','12V',.062,.0025,(XL-.1055,ym,z),(pi/2,0,-pi/2),rub,G)
    #  power button: tall black puck, light ring with a gap and tick at 12 o'clock
    z=zy(945); bh=.132; ringm=mat('button_ring',(.62,.62,.58),.45,emit=(.75,.85,1.),emit_s=0.)
    lathe('button_body',[(.178,0),(.178,bh-.010),(.170,bh),(.080,bh),(.074,bh-.006),(.068,bh-.002),(0,bh+.001)],(XL,ym,z),blk,G,axis='-x',seg=80)
    def ring(r0,r1,a0,a1,n=80): return [(ym+r1*math.cos(math.radians(a0+(a1-a0)*i/n)),z+r1*math.sin(math.radians(a0+(a1-a0)*i/n))) for i in range(n+1)]+[(ym+r0*math.cos(math.radians(a1-(a1-a0)*i/n)),z+r0*math.sin(math.radians(a1-(a1-a0)*i/n))) for i in range(n+1)]
    prism('button_ring',ring(.142,.160,103,437),.0025,(XL-bh-.0025,0,0),ringm,G,plane='yz')
    prism('button_tick',rr(.013,.062,.005,3,ym,z+.140),.0028,(XL-bh-.0028,0,0),ringm,G,plane='yz')
    #  aviation connector on a round plate
    z=zy(1590); pl=mat('plate_print',c='decal_plate.png',alpha=True,rough=.5,ext='EXTEND')
    lathe('dc_plate',[(.210,0),(.210,.012),(.206,.016),(0,.016)],(XL,ym,z),blk,G,axis='-x',seg=72)
    quad('print_plate',(XL-.0185,ym+.21,z+.21),(0,-.42,0),(0,0,-.42),pl,G)
    lathe('dc_nut',[(.098,0),(.104,.004),(.104,.020),(.096,.026),(.088,.026)],(XL-.016,ym,z),alu,G,axis='-x',seg=48)
    pr=[(.086,0)]; k=.030
    for i in range(5): pr+=[(.086,k),(.0785,k+.006),(.086,k+.012)]; k+=.0145
    pr+=[(.082,k+.012),(.079,k+.016),(.070,k+.014),(.069,.040),(0,.040)]
    lathe('dc_thread',pr,(XL-.016,ym,z),alu,G,axis='-x',seg=48,ang=25)
    lathe('dc_insert',[(.068,0),(.068,.004),(0,.004)],(XL-.058,ym,z),blk,G,axis='-x',seg=32)
    for i,a in enumerate((90,210,330)):
        lathe(f'dc_pin_{i+1}',[(.0125,0),(.0125,.040),(.009,.048),(0,.051)],(XL-.058,ym+.036*math.cos(math.radians(a)),z+.036*math.sin(math.radians(a))),zinc,G,axis='-x',seg=16)
    # ---- feet ----
    for i,(x,y) in enumerate(((0,Y0+.13),(-1.2,Y0+.42),(1.2,Y0+.42))): lathe(f'foot_{i+1}',[(.085,0),(.10,.010),(.10,FT)],(x,y,0),rub,G,seg=32)
    return G
