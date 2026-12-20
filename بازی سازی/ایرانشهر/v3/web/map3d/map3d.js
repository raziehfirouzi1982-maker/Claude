/* نقشهٔ سه‌بعدی ایرانشهر — زمین با پستی‌بلندی واقعی، دوربین کج در زوم زیاد، ساختمان‌ها، اثرها
   مختصات: همان مختصات نقشهٔ بازی (میلر ۴۰۰۰×۱۹۸۷). x شرق، y جنوب. ارتفاع روی محور Y سه‌بعدی.
   API کوتاه:
     MAP3D.init({el, base, worldImg, drawOverlay(ctx,rect,ppu)}) → Promise
     MAP3D.setView(x,y,z)  z = پیکسل صفحه به ازای هر واحد نقشه (مثل cam.z بازی)
     MAP3D.view  MAP3D.pick(sx,sy)→[x,y]|null  MAP3D.project(x,y,h)→[sx,sy,visible]
     MAP3D.heightAt(x,y) متر   MAP3D.invalidateOverlay()
     MAP3D.site(id,{k,x,y,st,prog})  st: ok|ruin|build|gone   MAP3D.removeSite(id)
     MAP3D.strike(from[x,y], to[x,y], kind, onHit)  MAP3D.boom(x,y,big)
     MAP3D.float(x,y,text,cls)  MAP3D.label(id,x,y,text,cls,minZ,maxZ)
*/
(function(){
const T = window.THREE;
T.ColorManagement.enabled = false;
const M3 = {};
const FOV = 34, MAXTILT = 50*Math.PI/180;
const HSCALE = 4.2/8500;              // واحد نقشه به ازای هر متر (اغراق ×۴٫۲)
let R, scene, cam, terr, mat, el, cv, W=1, H=1, DPR=1, gridN=160;
let L = {};                           // لایه‌های داده
const view = {x:2600, y:900, z:6};
M3.view = view;
let dirty = true, ovDirty = true, lastT = 0, mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);

/* ───── بارگذاری ───── */
function loadImg(src){ return new Promise((ok,no)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=()=>no(src); im.src=src; }); }
function texFromImg(im){ const t=new T.Texture(im); t.flipY=false; t.needsUpdate=true; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.anisotropy=4; t.wrapS=t.wrapT=T.ClampToEdgeWrapping; return t; }
async function loadLayer(base, name){
  const meta = await (await fetch(base+name+'.json')).json();
  const [a, h] = await Promise.all([loadImg(base+name+'-albedo.webp'), loadImg(base+name+'-height.png')]);
  const c=document.createElement('canvas'); c.width=h.width; c.height=h.height; const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(h,0,0); const d=g.getImageData(0,0,h.width,h.height).data; g.canvas.width=1;
  const n=h.width*h.height, F=new Float32Array(n), LM=new Uint8Array(n), HF=new Uint16Array(n*2);
  for(let i=0;i<n;i++){ const m=d[i*4]*256+d[i*4+1]; F[i]=m; LM[i]=d[i*4+2]; HF[i*2]=T.DataUtils.toHalfFloat(m/1000); HF[i*2+1]=T.DataUtils.toHalfFloat(d[i*4+2]/255); }
  const ht=new T.DataTexture(HF,h.width,h.height,T.RGFormat,T.HalfFloatType); ht.magFilter=ht.minFilter=T.LinearFilter; ht.needsUpdate=true;
  return {meta, box:meta.box, w:h.width, h:h.height, F, LM, alb:texFromImg(a), ht};
}
function sampleLayer(l, x, y){ const b=l.box; const u=(x-b[0])/(b[2]-b[0])*l.w-0.5, v=(y-b[1])/(b[3]-b[1])*l.h-0.5;
  if(u<0||v<0||u>l.w-1.001||v>l.h-1.001) return null;
  const i=u|0, j=v|0, fx=u-i, fy=v-j, k=j*l.w+i, F=l.F;
  return F[k]*(1-fx)*(1-fy)+F[k+1]*fx*(1-fy)+F[k+l.w]*(1-fx)*fy+F[k+l.w+1]*fx*fy; }
function edgeW(b,x,y,m){ return Math.max(0,Math.min(1,(x-b[0])/m,(b[2]-x)/m,(y-b[1])/m,(b[3]-y)/m)); }
M3.heightAt = function(x,y){
  let h=0, w=0; if(L.ir){ const v=sampleLayer(L.ir,x,y); if(v!==null){ w=edgeW(L.ir.box,x,y,3); h=v*w; } }
  if(w<1 && L.me){ const v=sampleLayer(L.me,x,y); if(v!==null) h+=v*(1-w)*edgeW(L.me.box,x,y,6); }
  return h; };
M3.isLand = function(x,y){ const l=(L.ir && edgeW(L.ir.box,x,y,0.5)>0)? L.ir : L.me; if(!l) return true; const b=l.box;
  const i=Math.floor((x-b[0])/(b[2]-b[0])*l.w), j=Math.floor((y-b[1])/(b[3]-b[1])*l.h); if(i<0||j<0||i>=l.w||j>=l.h) return true; return l.LM[j*l.w+i]>127; };
M3.slopeAt = function(x,y){ const e=0.15, a=M3.heightAt(x-e,y), b=M3.heightAt(x+e,y), c=M3.heightAt(x,y-e), d=M3.heightAt(x,y+e);
  return Math.hypot(b-a,d-c)/(2*e*8500); };

/* ───── شیدر زمین ───── */
const VS = `
uniform vec4 gridRect; uniform sampler2D hIr, hMe; uniform vec4 bIr, bMe; uniform float hs;
varying vec2 vW; varying float vH; varying float vDist;
float ew(vec4 b, vec2 p, float m){ vec4 d=vec4(p.x-b.x, b.z-p.x, p.y-b.y, b.w-p.y)/m; return clamp(min(min(d.x,d.y),min(d.z,d.w)),0.,1.); }
float hgt(vec2 p){
  float wi=ew(bIr,p,3.), wm=ew(bMe,p,6.);
  float a=texture2D(hIr,(p-bIr.xy)/(bIr.zw-bIr.xy)).r, b=texture2D(hMe,(p-bMe.xy)/(bMe.zw-bMe.xy)).r;
  return (a*wi + b*(1.-wi)*wm)*1000.; }
void main(){
  vec2 p = gridRect.xy + position.xz*(gridRect.zw-gridRect.xy);
  float h = hgt(p);
  vW = p; vH = h;
  vec4 mv = modelViewMatrix*vec4(p.x, h*hs, p.y, 1.);
  vDist = -mv.z;
  gl_Position = projectionMatrix*mv;
}`;
const FS = `
uniform sampler2D aIr, aMe, aW, hIr, hMe, ov; uniform vec4 bIr, bMe, ovRect; uniform float zoom, tilt, time, hs, ovOn;
uniform vec3 fogC; uniform float fogN, fogF;
varying vec2 vW; varying float vH; varying float vDist;
float ew(vec4 b, vec2 p, float m){ vec4 d=vec4(p.x-b.x, b.z-p.x, p.y-b.y, b.w-p.y)/m; return clamp(min(min(d.x,d.y),min(d.z,d.w)),0.,1.); }
float hash(vec2 p){ vec3 p3=fract(vec3(p.xyx)*.1031); p3+=dot(p3,p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vn(vec2 p){ p=mod(p,4096.); vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
vec2 land(vec2 p){ float wi=ew(bIr,p,3.), wm=ew(bMe,p,6.);
  vec2 a=texture2D(hIr,(p-bIr.xy)/(bIr.zw-bIr.xy)).rg, b=texture2D(hMe,(p-bMe.xy)/(bMe.zw-bMe.xy)).rg;
  return vec2((a.r*wi + b.r*(1.-wi)*wm)*1000., mix(mix(1., b.g, wm), a.g, wi)); }
void main(){
  vec2 p = vW; vec2 pl = vW - floor(vW/16.)*16.;
  float wi=ew(bIr,p,3.), wm=ew(bMe,p,6.);
  vec3 cw = texture2D(aW, p/vec2(4000.,1987.)).rgb;
  vec3 cm = texture2D(aMe,(p-bMe.xy)/(bMe.zw-bMe.xy)).rgb;
  vec3 ci = texture2D(aIr,(p-bIr.xy)/(bIr.zw-bIr.xy)).rgb;
  vec3 col = mix(mix(cw, cm, wm), ci, wi);
  vec2 lh = land(p); float isW = 1.-smoothstep(0.35,0.65,lh.y);
  // جزئیات ریز در زوم زیاد
  float dz = smoothstep(14., 80., zoom);
  float mic = 0.;
  if(dz>0.){
    float n1=vn(pl*45.), n2=vn(pl*160.), n3=vn(pl*520.), n4=vn(pl*1700.);
    float f = n1*0.36+n2*0.32+n3*0.24+n4*0.08;
    float lnd = 1.-isW;
    col *= mix(1., 0.8+0.42*f, dz*lnd);
    float sp = smoothstep(0.7,0.82, vn(pl*950.+n2*4.));
    col = mix(col, col*vec3(0.62,0.6,0.5), sp*0.55*dz*lnd);
    mic = dz*lnd;
  }
  // نور جهت‌دار وقتی دوربین کج است
  float e = 0.06;
  float hx = land(p+vec2(e,0.)).x - land(p-vec2(e,0.)).x;
  float hy = land(p+vec2(0.,e)).x - land(p-vec2(0.,e)).x;
  vec3 nrm = normalize(vec3(-hx*hs, 2.*e, -hy*hs));
  if(mic>0.){ float q=0.004; float a0=vn(pl*180.)*0.6+vn(pl*600.)*0.4;
    float ax=vn((pl+vec2(q,0.))*180.)*0.6+vn((pl+vec2(q,0.))*600.)*0.4, ay=vn((pl+vec2(0.,q))*180.)*0.6+vn((pl+vec2(0.,q))*600.)*0.4;
    nrm = normalize(nrm + vec3(-(ax-a0),0.,-(ay-a0))*mic*1.6); }
  vec3 sun = normalize(vec3(-0.5, 0.75, -0.45));
  float lam = clamp(dot(nrm,sun),0.,1.)*0.75+0.42;
  col *= mix(1., lam, max(tilt*0.55, mic*0.35)*(1.-isW));
  // آب زنده
  if(isW>0.){
    float w = vn(pl*35.+vec2(time*0.35,time*0.2))*0.6 + vn(pl*110.-vec2(time*0.5,0.))*0.4;
    float sp = pow(clamp(w,0.,1.),6.)*0.35*(0.4+tilt);
    col = mix(col, col*(0.93+0.12*w) + vec3(sp), isW);
  }
  // لایهٔ مرز و راه و رنگ کشورها
  if(ovOn>0.){
    vec2 ou = (p-ovRect.xy)/(ovRect.zw-ovRect.xy);
    if(ou.x>0.&&ou.y>0.&&ou.x<1.&&ou.y<1.){ vec4 o=texture2D(ov,ou); col = mix(col, o.rgb, o.a); }
  }
  // مه افق
  float f = smoothstep(fogN, fogF, vDist)*tilt;
  col = mix(col, fogC, f*0.85);
  gl_FragColor = vec4(col,1.);
}`;

/* ───── لایهٔ نقاشی (مرز، رنگ، راه) ───── */
const OV = {cv:null, g:null, tex:null, rect:[0,0,1,1], ppu:1, need:true};
function ovSize(){ return mobile? 2048 : 3072; }
function updateOverlay(rect){
  if(!M3.drawOverlay) return;
  const S=ovSize(); const rw=rect[2]-rect[0], rh=rect[3]-rect[1]; const ppu=S/Math.max(rw,rh);
  const w=Math.max(16,Math.ceil(rw*ppu)), h=Math.max(16,Math.ceil(rh*ppu));
  if(OV.cv.width!==w||OV.cv.height!==h){ OV.cv.width=w; OV.cv.height=h; OV.tex.dispose(); OV.tex=new T.CanvasTexture(OV.cv); OV.tex.flipY=false; OV.tex.minFilter=T.LinearMipmapLinearFilter; OV.tex.anisotropy=4; mat.uniforms.ov.value=OV.tex; }
  const g=OV.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,w,h);
  g.setTransform(ppu,0,0,ppu,-rect[0]*ppu,-rect[1]*ppu);
  M3.drawOverlay(g, rect, ppu, view);
  OV.tex.needsUpdate=true; OV.rect=rect.slice(); OV.ppu=ppu;
  mat.uniforms.ovRect.value.set(rect[0],rect[1],rect[2],rect[3]); mat.uniforms.ovOn.value=1;
}
M3.invalidateOverlay = ()=>{ ovDirty=true; dirty=true; };

/* ───── دوربین ───── */
M3.tiltFor = z => MAXTILT*smoothstep(10, 110, z);
function smoothstep(a,b,x){ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); }
let camH = 0;
function placeCamera(){
  const z=view.z, t=M3.tiltFor(z);
  const visH = H/z;                                   // واحد نقشه در ارتفاع صفحه
  const d = visH/2/Math.tan(FOV*Math.PI/360);
  const th = M3.heightAt(view.x, view.y)*HSCALE;
  camH += (th-camH)*0.25; if(Math.abs(th-camH)>2) camH=th;
  cam.position.set(view.x, camH + d*Math.cos(t), view.y + d*Math.sin(t));
  cam.up.set(0,0,-1);
  cam.lookAt(view.x, camH, view.y);
  cam.near = d*0.05; cam.far = d*12; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  mat.uniforms.tilt.value = t/MAXTILT; mat.uniforms.zoom.value = z;
  mat.uniforms.fogN.value = d*1.15; mat.uniforms.fogF.value = d*4.2;
  return {t,d};
}
const _r=new T.Raycaster(), _v=new T.Vector2();
function groundRay(nx,ny,hh){ _v.set(nx,ny); _r.setFromCamera(_v,cam); const o=_r.ray.origin, d=_r.ray.direction;
  if(d.y>-1e-4) return null; const t=(hh-o.y)/d.y; return [o.x+d.x*t, o.z+d.z*t, t]; }
function footprint(){
  const pts=[]; const hh=camH*0.5; const {d}=placeCamera.last||{d:1};
  for(const [nx,ny] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]]){ let q=groundRay(nx,ny,hh);
    if(!q||q[2]>d*5){ _v.set(nx,ny); _r.setFromCamera(_v,cam); const o=_r.ray.origin, dd=_r.ray.direction; const tt=d*5; q=[o.x+dd.x*tt, o.z+dd.z*tt]; }
    pts.push(q); }
  let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const q of pts){ x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); }
  const mx=(x1-x0)*0.12+0.5/view.z*40, my=(y1-y0)*0.12+0.5/view.z*40;
  return [x0-mx, y0-my, x1+mx, y1+my];
}
let gridRect=[0,0,1,1];
function contains(a,b){ return b[0]>=a[0]&&b[1]>=a[1]&&b[2]<=a[2]&&b[3]<=a[3]; }

M3.setView = function(x,y,z){ view.x=x; view.y=y; view.z=Math.max(M3.minZ||2, Math.min(M3.maxZ||420, z)); dirty=true; };
M3.pick = function(sx,sy){
  const nx=sx/W*2-1, ny=-(sy/H)*2+1; _v.set(nx,ny); _r.setFromCamera(_v,cam);
  const o=_r.ray.origin.clone(), d=_r.ray.direction.clone(); if(d.y>=0) return null;
  // پیمایش پرتو تا برخورد با زمین
  let t0=0, t1=(0-o.y)/d.y*1.02; const N=48; let prev=0;
  for(let i=1;i<=N;i++){ const t=t1*i/N; const x=o.x+d.x*t, z=o.z+d.z*t, y=o.y+d.y*t; const h=M3.heightAt(x,z)*HSCALE;
    if(y<=h){ let a=prev, b=t; for(let k=0;k<12;k++){ const m=(a+b)/2; const xx=o.x+d.x*m, zz=o.z+d.z*m; if(o.y+d.y*m<=M3.heightAt(xx,zz)*HSCALE) b=m; else a=m; }
      return [o.x+d.x*b, o.z+d.z*b]; }
    prev=t; }
  return [o.x+d.x*t1, o.z+d.z*t1]; };
const _p=new T.Vector3();
M3.project = function(x,y,hm){ _p.set(x,(hm==null?M3.heightAt(x,y):hm)*HSCALE,y); _p.project(cam);
  return [(_p.x+1)/2*W, (1-_p.y)/2*H, _p.z<1 && _p.z>-1]; };
M3.hs = HSCALE;

/* ───── ساختمان‌ها ───── */
const SITES = new Map(); let siteRoot, matB, matScaf, radarGeo;
const SITE_W = 0.46;  // اندازهٔ جهانی یک مجموعه (حدود ۳ کیلومتر)
function siteScale(){ return Math.max(SITE_W, 9/view.z); }
M3.siteMinZ = 9;
M3.site = function(id, o){
  let s=SITES.get(id);
  if(!s){ s={id, g:new T.Group(), k:null, st:null}; s.g.userData.id=id; siteRoot.add(s.g); SITES.set(id,s); }
  Object.assign(s, o);
  if(s._k!==s.k || s._st!==s.st){
    s.g.clear(); const md=MODELS3D.get(s.k);
    s.mesh=new T.Mesh(s.st==='ruin'?md.ruin:md.ok, matB); s.mesh.userData.id=id; s.g.add(s.mesh);
    s.em=s.st==='ruin'? [{t:'fire',x:0,y:0.08,z:0,r:1},{t:'fire',x:0.25,y:0.05,z:-0.2,r:0.6}] : (s.st==='ok'? md.em : []);
    s.radar=null; if(s.st!=='ruin') for(const a of md.anim){ if(a.t==='radar'){ const r=new T.Mesh(radarGeo,matB); r.position.set(a.x,a.y,a.z); s.g.add(r); s.radar=r; } }
    s.scaf=null; if(s.st==='build'){ s.scaf=new T.Mesh(MODELS3D.scaffold(), matB); s.g.add(s.scaf); }
    if(s._st && s._st!==s.st && s.st!=='build'){ s.pop=1; }   // تغییر حالت → جهش کوچک
    s._k=s.k; s._st=s.st;
  }
  s.ry = s.ry ?? ((id.length*37 + (s.x*13|0))%4)*Math.PI/2*0.25;
  dirty=true; return s; };
M3.removeSite = id=>{ const s=SITES.get(id); if(s){ siteRoot.remove(s.g); SITES.delete(id); dirty=true; } };
M3.sites = SITES;
function updateSites(dt){
  const sc=siteScale(); let any=false; siteRoot.visible = view.z>=M3.siteMinZ;
  for(const s of SITES.values()){
    const h=M3.heightAt(s.x,s.y)*HSCALE;
    let k=sc; if(s.pop){ s.pop=Math.max(0,s.pop-dt*1.8); k*=1+Math.sin(s.pop*Math.PI)*0.18; any=true; }
    s.g.position.set(s.x,h,s.y); s.g.rotation.y=s.ry; s.g.scale.setScalar(k);
    if(s.st==='build'){ const pr=easeOutBack(Math.min(1,s.prog||0)); s.mesh.scale.set(1,Math.max(0.02,pr),1); if(s.scaf) s.scaf.scale.set(1,1,1); any=true; }
    else s.mesh.scale.set(1,1,1);
    if(s.radar){ s.radar.rotation.y += dt*2.2; any=true; }
  }
  return any; }
function easeOutBack(x){ const c1=1.70158, c3=c1+1; return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2); }

/* ───── ذره‌ها: دود، شعله، آتش، انفجار ───── */
const NP = 1800; let PG, PM, PP, pAlive=0;
const pa = {x:new Float32Array(NP),y:new Float32Array(NP),z:new Float32Array(NP),vx:new Float32Array(NP),vy:new Float32Array(NP),vz:new Float32Array(NP),
  life:new Float32Array(NP),max:new Float32Array(NP),s0:new Float32Array(NP),s1:new Float32Array(NP),c:new Uint8Array(NP)};
let pHead=0;
const PCOL = [[0.55,0.55,0.55,0.55],[1.0,0.62,0.18,0.95],[1.0,0.42,0.1,0.95],[0.22,0.2,0.19,0.42],[1,0.92,0.6,1],[0.9,0.9,0.9,0.35]];
function emit(x,y,z,vx,vy,vz,life,s0,s1,c){ const i=pHead; pHead=(pHead+1)%NP;
  pa.x[i]=x; pa.y[i]=y; pa.z[i]=z; pa.vx[i]=vx; pa.vy[i]=vy; pa.vz[i]=vz; pa.life[i]=life; pa.max[i]=life; pa.s0[i]=s0; pa.s1[i]=s1; pa.c[i]=c; }
const PVS=`attribute float sz; attribute vec4 col; varying vec4 vc; uniform float ps;
void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize = sz*ps/-mv.z; vc=col; gl_Position=projectionMatrix*mv; }`;
const PFS=`varying vec4 vc; void main(){ vec2 d=gl_PointCoord-0.5; float r=length(d); if(r>0.5) discard; float a=smoothstep(0.5,0.1,r); gl_FragColor=vec4(vc.rgb, vc.a*a); }`;
function updateParticles(dt){
  const P=PG.attributes.position.array, S=PG.attributes.sz.array, Cc=PG.attributes.col.array; let n=0;
  for(let i=0;i<NP;i++){ if(pa.life[i]<=0) continue; pa.life[i]-=dt; if(pa.life[i]<=0) continue;
    pa.x[i]+=pa.vx[i]*dt; pa.y[i]+=pa.vy[i]*dt; pa.z[i]+=pa.vz[i]*dt; pa.vx[i]*=0.985; pa.vz[i]*=0.985;
    const f=1-pa.life[i]/pa.max[i]; const c=PCOL[pa.c[i]];
    P[n*3]=pa.x[i]; P[n*3+1]=pa.y[i]; P[n*3+2]=pa.z[i]; S[n]=pa.s0[i]+(pa.s1[i]-pa.s0[i])*f;
    let a=c[3]*(f<0.15? f/0.15 : 1-(f-0.15)/0.85);
    let r=c[0],g=c[1],b=c[2]; if(pa.c[i]===2){ r=1; g=0.5-0.35*f; b=0.1*(1-f); if(f>0.55){ const k=(f-0.55)/0.45; r=r*(1-k)+0.2*k; g=g*(1-k)+0.18*k; b=b*(1-k)+0.17*k; a*=0.8; } }
    Cc[n*4]=r; Cc[n*4+1]=g; Cc[n*4+2]=b; Cc[n*4+3]=a; n++; }
  PG.setDrawRange(0,n); PG.attributes.position.needsUpdate=PG.attributes.sz.needsUpdate=PG.attributes.col.needsUpdate=true; pAlive=n; return n>0; }
let emAcc=0;
function siteEmitters(dt){
  emAcc+=dt; if(emAcc<0.05) return; const step=emAcc; emAcc=0;
  const sc=siteScale(); const fr=frustum(); let any=false;
  if(!siteRoot.visible) return false;
  for(const s of SITES.values()){ if(!s.em||!s.em.length) continue; if(!fr.containsPoint(s.g.position)) continue; any=true;
    for(const e of s.em){ const c=Math.cos(s.ry), sn=Math.sin(s.ry); const ex=s.x+(e.x*c+e.z*sn)*sc, ez=s.y+(-e.x*sn+e.z*c)*sc, ey=s.g.position.y+e.y*sc;
      const rate = e.t==='smoke'? 6 : e.t==='flame'? 14 : 18; const cnt = rate*step*(e.r||1); let k=Math.floor(cnt)+(Math.random()<cnt%1?1:0);
      while(k--){
        if(e.t==='smoke') emit(ex,ey,ez,(Math.random()-0.3)*0.06*sc,0.14*sc,(Math.random()-0.5)*0.05*sc, 2.6+Math.random(), 0.12*sc,0.55*sc,0);
        else if(e.t==='flame') emit(ex,ey,ez,(Math.random()-0.5)*0.03*sc,0.22*sc,0, 0.35+Math.random()*0.2, 0.1*sc,0.03*sc,1);
        else { emit(ex+(Math.random()-0.5)*0.2*sc,ey,ez+(Math.random()-0.5)*0.2*sc,0,0.2*sc,0, 0.5+Math.random()*0.4, 0.18*sc,0.05*sc,2);
               if(Math.random()<0.45) emit(ex,ey+0.1*sc,ez,(Math.random()-0.2)*0.05*sc,0.18*sc,(Math.random()-0.5)*0.04*sc, 3+Math.random()*1.5, 0.12*sc,0.55*sc,3); }
      } } }
  return any; }
const _fr=new T.Frustum(), _pm=new T.Matrix4();
function frustum(){ _pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_pm); return _fr; }

/* ───── موشک و انفجار ───── */
const FL = []; let missileGeo, matM;
M3.strike = function(from, to, kind, onHit){
  const g=new T.Mesh(missileGeo, matM); scene.add(g);
  const h0=M3.heightAt(from[0],from[1])*HSCALE, h1=M3.heightAt(to[0],to[1])*HSCALE;
  const dist=Math.hypot(to[0]-from[0],to[1]-from[1]);
  FL.push({g, a:from, b:to, h0, h1, t:0, dur:Math.min(4.2, 1.6+dist*0.05), arc:Math.max(0.6, dist*0.28), kind, onHit});
  dirty=true; };
function updateFlights(dt){
  const sc=siteScale();
  for(let i=FL.length-1;i>=0;i--){ const f=FL[i]; f.t+=dt/f.dur; const u=Math.min(1,f.t); const e=u<0.5? 2*u*u : 1-Math.pow(-2*u+2,2)/2;
    const x=f.a[0]+(f.b[0]-f.a[0])*e, z=f.a[1]+(f.b[1]-f.a[1])*e, y=f.h0+(f.h1-f.h0)*e + Math.sin(e*Math.PI)*f.arc;
    const px=f.g.position.clone(); f.g.position.set(x,y,z); f.g.scale.setScalar(sc*0.9); if(u>0.01) f.g.lookAt(px.lerp(f.g.position,2));
    emit(x,y,z,(Math.random()-0.5)*0.02*sc,0.01*sc,(Math.random()-0.5)*0.02*sc, 1.6, 0.06*sc,0.35*sc,5);
    emit(x,y,z,0,0,0, 0.12, 0.08*sc,0.02*sc,1);
    if(u>=1){ scene.remove(f.g); FL.splice(i,1); M3.boom(f.b[0],f.b[1],true); f.onHit&&f.onHit(); } }
  return FL.length>0; }
const RINGS=[]; let ringGeo;
M3.boom = function(x,y,big){ const sc=siteScale()*(big?1:0.6); const h=M3.heightAt(x,y)*HSCALE;
  for(let i=0;i<70;i++){ const a=Math.random()*6.28, v=Math.random(); emit(x,h+0.05*sc,y,Math.cos(a)*v*0.9*sc,(0.3+Math.random()*0.9)*sc,Math.sin(a)*v*0.9*sc, 0.5+Math.random()*0.6, 0.25*sc,0.06*sc, i%3?2:4); }
  for(let i=0;i<22;i++){ const a=Math.random()*6.28, v=Math.random()*0.3; emit(x,h+0.05*sc,y,Math.cos(a)*v*sc,(0.12+Math.random()*0.35)*sc,Math.sin(a)*v*sc, 2.5+Math.random()*2, 0.18*sc,0.7*sc,3); }
  const r=new T.Mesh(ringGeo,new T.MeshBasicMaterial({color:0xffe6b8,transparent:true,opacity:0.6,depthWrite:false,side:T.DoubleSide}));
  r.rotation.x=-Math.PI/2; r.position.set(x,h+0.02*sc,y); scene.add(r); RINGS.push({m:r,t:0,sc});
  shake=Math.min(1,shake+0.6); dirty=true; };
let shake=0;
function updateRings(dt){ for(let i=RINGS.length-1;i>=0;i--){ const r=RINGS[i]; r.t+=dt; const k=r.t/0.9; r.m.scale.setScalar(r.sc*(0.1+k*1.5)); r.m.material.opacity=0.6*(1-k)*(1-k);
  if(k>=1){ scene.remove(r.m); r.m.material.dispose(); RINGS.splice(i,1); } } return RINGS.length>0; }

/* ───── برچسب‌ها و نوشتهٔ شناور (DOM، فارسی) ───── */
let labLayer; const LABS=new Map(); const FLOATS=[];
M3.label = function(id,x,y,text,cls,minZ,maxZ){ let l=LABS.get(id); if(!l){ const d=document.createElement('div'); d.className='m3lab '+(cls||''); d.style.display='none'; labLayer.appendChild(d); l={d,on:0}; LABS.set(id,l); }
  if(l.text!==text){ l.d.textContent=text; l.text=text; } Object.assign(l,{x,y,minZ:minZ||0,maxZ:maxZ||1e9}); return l; };
M3.unlabel = id=>{ const l=LABS.get(id); if(l){ l.d.remove(); LABS.delete(id); } };
M3.float = function(x,y,text,cls){ const d=document.createElement('div'); d.className='m3float '+(cls||''); d.textContent=text; labLayer.appendChild(d); FLOATS.push({d,x,y,t:0}); dirty=true; };
function updateLabels(dt){
  for(const l of LABS.values()){ const vis=view.z>=l.minZ&&view.z<l.maxZ; if(!vis){ if(l.on){ l.d.style.display='none'; l.on=0; } continue; }
    const [sx,sy,ok]=M3.project(l.x,l.y); if(!ok||sx<-80||sy<-40||sx>W+80||sy>H+40){ if(l.on){ l.d.style.display='none'; l.on=0; } continue; }
    if(!l.on){ l.d.style.display=''; l.on=1; } l.d.style.transform=`translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-50%)`; }
  for(let i=FLOATS.length-1;i>=0;i--){ const f=FLOATS[i]; f.t+=dt; const [sx,sy]=M3.project(f.x,f.y);
    const k=f.t/2.6, e=1-Math.pow(1-Math.min(1,k*1.6),3);
    f.d.style.transform=`translate(${sx}px,${sy-30-60*e}px) translate(-50%,-50%) scale(${0.6+0.4*Math.min(1,k*5)})`; f.d.style.opacity= k<0.7?1:Math.max(0,(1-k)/0.3);
    if(k>=1){ f.d.remove(); FLOATS.splice(i,1); } }
  return FLOATS.length>0; }

/* ───── راه‌اندازی ───── */
M3.init = async function(o){
  el=o.el; M3.drawOverlay=o.drawOverlay; DPR=Math.min(window.devicePixelRatio||1, mobile?1.75:2); gridN = mobile? 150 : 200;
  R=new T.WebGLRenderer({antialias:!mobile, powerPreference:'high-performance'}); R.outputColorSpace=T.LinearSRGBColorSpace;
  R.setPixelRatio(DPR); cv=R.domElement; cv.className='m3cv'; el.appendChild(cv);
  labLayer=document.createElement('div'); labLayer.className='m3labs'; el.appendChild(labLayer);
  scene=new T.Scene(); scene.background=new T.Color('#b9cbd6');
  cam=new T.PerspectiveCamera(FOV,1,0.01,1000);
  const base=o.base||'map3d/data/';
  const [ir, me, wim] = await Promise.all([loadLayer(base,'iran'), loadLayer(base,'mideast'), loadImg(o.worldImg||'mapimg/terrain-world.webp')]);
  L.ir=ir; L.me=me; const wt=texFromImg(wim);
  OV.cv=document.createElement('canvas'); OV.cv.width=OV.cv.height=16; OV.g=OV.cv.getContext('2d'); OV.tex=new T.CanvasTexture(OV.cv); OV.tex.flipY=false;
  const u = { gridRect:{value:new T.Vector4()}, hIr:{value:ir.ht}, hMe:{value:me.ht}, aIr:{value:ir.alb}, aMe:{value:me.alb}, aW:{value:wt},
    bIr:{value:new T.Vector4(...ir.box)}, bMe:{value:new T.Vector4(...me.box)}, hs:{value:HSCALE}, zoom:{value:1}, tilt:{value:0}, time:{value:0},
    ov:{value:OV.tex}, ovRect:{value:new T.Vector4(0,0,1,1)}, ovOn:{value:0}, fogC:{value:new T.Color('#c4d3dc')}, fogN:{value:10}, fogF:{value:40} };
  mat=new T.ShaderMaterial({vertexShader:VS, fragmentShader:FS, uniforms:u});
  const g=new T.PlaneGeometry(1,1,gridN,gridN); g.rotateX(-Math.PI/2); g.translate(0.5,0,0.5);
  terr=new T.Mesh(g,mat); terr.frustumCulled=false; scene.add(terr);
  // نور مدل‌ها
  scene.add(new T.HemisphereLight(0xfff4e0, 0x6a6050, 2.1)); const sun=new T.DirectionalLight(0xffffff, 2.3); sun.position.set(-0.5,0.8,-0.4); scene.add(sun);
  matB=new T.MeshLambertMaterial({vertexColors:true, flatShading:true});
  siteRoot=new T.Group(); scene.add(siteRoot);
  radarGeo=(()=>{ const a=new T.CylinderGeometry(0.07,0.07,0.012,10,1,false,0,Math.PI); a.rotateZ(Math.PI/2); a.rotateY(Math.PI/2); a.translate(0,0.04,0); const c=a.toNonIndexed(); const col=new Float32Array(c.attributes.position.count*3).fill(0.85); c.setAttribute('color',new T.BufferAttribute(col,3)); c.computeVertexNormals(); return c; })();
  missileGeo=(()=>{ const b=new T.CylinderGeometry(0.018,0.018,0.2,8); b.rotateX(Math.PI/2); const c=new T.ConeGeometry(0.018,0.06,8); c.rotateX(Math.PI/2); c.translate(0,0,0.13); return mergeSimple([b,c]); })();
  matM=new T.MeshLambertMaterial({color:0xeeeeee, emissive:0x331100});
  ringGeo=new T.RingGeometry(0.93,1,48);
  PG=new T.BufferGeometry(); PG.setAttribute('position',new T.BufferAttribute(new Float32Array(NP*3),3)); PG.setAttribute('sz',new T.BufferAttribute(new Float32Array(NP),1)); PG.setAttribute('col',new T.BufferAttribute(new Float32Array(NP*4),4));
  PM=new T.ShaderMaterial({vertexShader:PVS, fragmentShader:PFS, transparent:true, depthWrite:false, uniforms:{ps:{value:1}}});
  PP=new T.Points(PG,PM); PP.frustumCulled=false; PP.renderOrder=5; scene.add(PP);
  M3.resize(); requestAnimationFrame(loop);
  return M3; };
function mergeSimple(gs){ const p=[]; gs.forEach(g=>{ const n=g.index?g.toNonIndexed():g; p.push(...n.attributes.position.array); }); const G=new T.BufferGeometry(); G.setAttribute('position',new T.Float32BufferAttribute(p,3)); G.computeVertexNormals(); return G; }
M3.resize = function(){ W=el.clientWidth||innerWidth; H=el.clientHeight||innerHeight; R.setSize(W,H); cam.aspect=W/H; cam.updateProjectionMatrix(); PM.uniforms.ps.value=H*DPR/(2*Math.tan(FOV*Math.PI/360)); dirty=true; ovDirty=true; };
M3.isBusy = ()=> FL.length>0;
M3._dbg = ()=>({p:pAlive, sites:SITES.size, z:view.z});

let acc=0;
function loop(now){
  requestAnimationFrame(loop);
  const dt=Math.min(0.05,(now-(lastT||now))/1000); lastT=now;
  if(!mat) return;
  mat.uniforms.time.value=now/1000;
  placeCamera.last=placeCamera();
  if(shake>0){ shake=Math.max(0,shake-dt*1.8); const a=shake*shake*(H/view.z)*0.012; cam.position.x+=(Math.random()-0.5)*a; cam.position.z+=(Math.random()-0.5)*a; cam.updateMatrixWorld(); }
  // شبکهٔ زمین دنبال دید
  const fp=footprint();
  const need = !contains(gridRect, [fp[0]+ (fp[2]-fp[0])*0.08, fp[1]+(fp[3]-fp[1])*0.08, fp[2]-(fp[2]-fp[0])*0.08, fp[3]-(fp[3]-fp[1])*0.08]) || (gridRect[2]-gridRect[0]) > (fp[2]-fp[0])*1.9;
  if(need){ const cx=(fp[0]+fp[2])/2, cy=(fp[1]+fp[3])/2, hw=(fp[2]-fp[0])*0.62, hh=(fp[3]-fp[1])*0.62; gridRect=[cx-hw,cy-hh,cx+hw,cy+hh];
    mat.uniforms.gridRect.value.set(...gridRect); ovDirty=true; }
  if(ovDirty){ ovDirty=false; updateOverlay(gridRect); }
  const a1=updateSites(dt), a2=updateFlights(dt), a3=updateRings(dt);
  siteEmitters(dt); updateParticles(dt); const a4=updateLabels(dt);
  if(M3.onFrame) M3.onFrame(dt);
  R.render(scene,cam);
}
window.MAP3D = M3;
})();
