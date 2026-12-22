import sys,subprocess,json,os
from trans import *
FPS=30;DUR=98.8;NF=int(DUR*FPS)
SC=[('star',0,13.30),('five',13.30,17.15),('family',17.15,24.95),('crack',24.95,36.98),('tawaf',36.98,47.05),('father',47.05,58.50),('embrace',58.50,71.95),('world',71.95,82.25),('march',82.25,94.0),('end',94.0,DUR)]
TR=[('arch',1.0,{}),('cloud',1.1,{}),('arch',1.0,dict(cx=700,cy=905,floor=985)),('flash',.8,dict(cx=540,cy=1000)),('arch',1.0,dict(cy=870,floor=1230)),('cloud',1.1,{}),('flash',.8,dict(cx=540,cy=1035)),('cloud',1.1,{}),('arch',1.0,dict(cy=940,floor=1100))]
# نشانه‌ها با زمان مطلق نریشن
CUE=dict(star=dict(flower=1.0,light=2.94,walk=7.45),five=dict(lights=14.75,step=.27),family=dict(build=22.35),crack=dict(crack=29.55,open=30.68,gift=35.55),tawaf=dict(axis=40.55,axis2=44.1),father=dict(dome=49.8,compass=52.75,done=57.1),embrace=dict(light=61.2,near=66.95,hug=69.15),world={},march=dict(world=89.1,yar=92.4),end=dict(logo=94.75))
def start(i):return SC[i][1]-(TR[i-1][1]/2 if i else 0)
def draw(i,t):
    n,a,b=SC[i];t0=start(i);cu={k:(v-t0 if k!='step' else v) for k,v in CUE[n].items()};end=b+(TR[i][1]/2 if i<len(TR) else 0)
    return lambda c:S[n](c,t-t0,end-t0,cu)
G=json.load(open(R+'/words.json'));TX=[]
for k,g in enumerate(G):
    nx=G[k+1][0][1] if k+1<len(G) else 99;out=max(min(nx-.24,g[-1][2]+.75),g[-1][1]+.24)
    for i,(kd,d,_) in enumerate(TR):
        b=SC[i][2]
        if g[0][1]<b and out>b-d/2-.12:out=max(g[-1][2]-.02,b-d/2-.12)
    if TX:g[0][1]=max(g[0][1],min(TX[-1][3]+.24,g[0][1]+.2))
    TX.append(([(w,a) for w,a,z,h in g],{i for i,x in enumerate(g) if x[3]},g[0][1],out))
TX.append(([('روز',95.35),('پدر',95.65),('مبارک',96.05)],{1},95.35,200))
_L={}
def overlay(c,t):
    for k,(ws,hot,a,out) in enumerate(TX):
        if a-.1<=t<=out+.3:
            if k not in _L:_L[k]=layout(ws,408 if len(ws)>3 else 418,size=104 if k==len(TX)-1 else 80,maxw=880,hot=hot)
            text(c,_L[k],t,out)
def frame_at(t):
    Sf=cached('SF',lambda:surf(W,H));c=Sf.getCanvas();c.clear(0xFF052830)
    i=max(k for k in range(len(SC)) if t>=SC[k][1]);tr=None
    if i<len(TR) and t>=SC[i][2]-TR[i][1]/2:tr=(i,i+1)
    elif i>0 and t<SC[i][1]+TR[i-1][1]/2:tr=(i-1,i)
    if tr:
        a,b=tr;kd,d,kw=TR[a];p=(t-(SC[a][2]-d/2))/d;compose(c,kd,p,draw(a,t),draw(b,t),**kw)
    else:draw(i,t)(c)
    overlay(c,t);im=post(Sf.toarray(colorType=skia.kBGRA_8888_ColorType),t)
    if t<.35:im=(im*outQ(t/.35)).astype(np.uint8)
    return im
def chunk(a):
    k,f0,f1=a;fn=f'out/c{k:03d}.mp4'
    if os.path.exists(fn):return
    p=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','veryfast','-crf','10','-pix_fmt','yuv420p','-threads','1',fn+'.tmp.mp4'],stdin=subprocess.PIPE)
    for f in range(f0,f1):p.stdin.write(frame_at(f/FPS).tobytes())
    p.stdin.close();p.wait();os.rename(fn+'.tmp.mp4',fn);print(k,flush=True)
if __name__=='__main__':
    from multiprocessing import Pool
    if sys.argv[1]=='render':
        os.makedirs('out',exist_ok=True);cv2.setNumThreads(1);J=[(k,f,min(f+60,NF)) for k,f in enumerate(range(0,NF,60))]
        with Pool(4) as p:p.map(chunk,J,1)
    else:
        with Pool(4) as p:I=p.map(frame_at,[float(x) for x in sys.argv[2:]],1)
        n=int(sys.argv[1]);k=1944//n/1080;q=[cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA) for i in I]
        while len(q)%n:q.append(np.zeros_like(q[0]))
        cv2.imwrite('prev/f.jpg',np.vstack([np.hstack(q[j:j+n]) for j in range(0,len(q),n)]),[1,92])
