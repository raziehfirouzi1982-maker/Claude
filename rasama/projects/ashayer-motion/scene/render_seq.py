"""رندر دنبالهٔ کامل: render_seq.py <فریم اول> <فریم آخر> <گام> <درصد> <سمپل> <پوشه> [ث سهم، تعداد سهم]
هر تکه فقط پرزهای داخل قاب همان تکه را نگه می‌دارد. فریم‌های موجود رد می‌شوند، پس بعد از قطع شدن دوباره همان دستور را بزن."""
import sys,os,time
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'film.py'); A=sys.argv[1:]
exec(compile(open(D).read().split("if __name__=='__main__'")[0].replace("__file__",repr(D)),D,'exec'))
f0,f1,step,pct,spp=map(int,A[:5]); out=A[5]; part,parts=(int(A[6]),int(A[7])) if len(A)>7 else (0,1); os.makedirs(out,exist_ok=True); CH=int(os.environ.get('CHUNK','30'))
FULL=pile.data; n=len(FULL.vertices); PP=np.empty(n*3,np.float32); FULL.vertices.foreach_get('co',PP); PP=PP.reshape(-1,3); AT={}
for a in FULL.attributes:
    k={'FLOAT_VECTOR':('vector',3),'INT':('value',1),'FLOAT':('value',1),'FLOAT_COLOR':('color',4)}.get(a.data_type)
    if a.name!='position' and k: q=np.empty(n*k[1],np.int32 if a.data_type=='INT' else np.float32); a.data.foreach_get(k[0],q); AT[a.name]=(a.data_type,k[0],q.reshape(n,k[1]))
def cull(ts,m=.12):
    keep=np.zeros(n,bool)
    for t in ts:
        camera(t); R=np.array(camo.rotation_quaternion.to_matrix()); q=(PP-np.array(camo.location))@R; d=-q[:,2]; th=18/cam.lens; dd=np.maximum(d,0)
        keep|=(d>-.5)&(np.abs(q[:,1])<th*dd*(1+m)+.5)&(np.abs(q[:,0])<th*9/16*dd*(1+m)+.5)
    new=bpy.data.meshes.new('lp'); new.vertices.add(int(keep.sum())); new.vertices.foreach_set('co',PP[keep].ravel())
    for k,(ty,f,q) in AT.items(): new.attributes.new(k,ty,'POINT').data.foreach_set(f,q[keep].ravel())
    old=pile.data; pile.data=new
    if old is not FULL: bpy.data.meshes.remove(old)
for m in bpy.data.materials: m.cycles.emission_sampling='NONE'   # نور واقعی از لامپ‌هاست؛ نمونه‌گیری از سطح‌های نورانی شش برابر کند بود
LO=[o for o in S.objects if o.type=='LIGHT']; setup_render(pct,spp); S.cycles.use_adaptive_sampling=False; S.cycles.denoising_quality='BALANCED'
F=[f for k,f in enumerate(range(f0,f1+1,step)) if (k*step//CH)%parts==part]; t00=time.time(); last=None; done=0
for f in F:
    fn=f'{out}/{f:04d}.png'
    if os.path.exists(fn): continue
    c=f//CH
    if c!=last: cull([x/FPS for x in range(c*CH,(c+1)*CH+1,3)]); last=c
    t=f/FPS+1e-6; pose(t)
    for o in LO:
        z=o.data.energy<=0
        if z: o.hide_render=True
        elif o in (fillo,rimo,suno): o.hide_render=False
    S.render.filepath=fn[:-4]+'.tmp.png'; bpy.ops.render.render(write_still=True); os.replace(fn[:-4]+'.tmp.png',fn); done+=1; print('SEQ',f,round((time.time()-t00)/done,2),flush=True)
print('SEQDONE',flush=True)
