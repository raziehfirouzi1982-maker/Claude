/* نقشهٔ سه‌بعدی ایرانشهر، نسخهٔ ۲ — زمین، آب، نور، راه، شهر، ساختمان، یگان، جنگ
   مختصات: همان مختصات نقشهٔ بازی (میلر ۴۰۰۰×۱۹۸۷). x شرق، y جنوب. ارتفاع روی محور Y سه‌بعدی.
   API نسخهٔ ۱ سر جایش است (INTEGRATE.md):
     init, setView, pick, project, heightAt, isLand, slopeAt, invalidateOverlay, site, removeSite, strike, boom, float, label, unlabel, resize, onFrame, minZ, maxZ, siteMinZ
   تازه‌های نسخهٔ ۲:
     site(id,{…, lv:1..3})            سطح ساختمان
     unit(id,{k,x,y,n,side,name})     یگان؛ جابه‌جایی x و y خودش به حرکت نرم با سمت و گردوخاک تبدیل می‌شود
     move(id,[x,y]|[[x,y],…],{dur,onArrive})   attack(id,[x,y],{salvos,onHit})   removeUnit(id)
     sortie(from,to,{k,n,side,onHit})  strike(from,to,'msl'|'nav'|'art',onHit,icpt)
     route(from,to,'land'|'sea')       roads(E,{level(i),dmg(i)})   city(id,{x,y,pop,inf,iran})   removeCity(id)
     night(0..1)   setQuality(0..2)   stats() */
(function(){
const T = window.THREE;
T.ColorManagement.enabled = false;
const M3 = {}, MD = window.MODELS3D;
const FOV = 34, MAXTILT = 52*Math.PI/180;
const HSCALE = 4.2/8500;              // واحد نقشه به ازای هر متر (اغراق ×۴٫۲)
const MW = 4000, MH = 1987, RR = MW/(2*Math.PI), Y0 = 2.00147;
let R, scene, cam, terr, mat, el, cv, W=1, H=1, DPR=1, DPR0=1, gridN=160, labLayer;
const L = {};
const view = {x:2600, y:900, z:6};
M3.view = view;
let ovDirty = true, lastT = 0, NOW = 0, quality = 2;
const mobile = /Android|iPhone|iPad/i.test(navigator.userAgent);
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, rand=(a,b)=>a+Math.random()*(b-a);
const sstep=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); };
const io3=u=>u<0.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2, out3=u=>1-Math.pow(1-u,3), outBack=x=>{ const c=1.70158; return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2); };
const damp=(dt,k)=>1-Math.exp(-dt*k);
const SUN = new T.Vector3(-0.56,0.66,-0.5).normalize();
/* ───── بارگذاری ───── */
const getJ=u=>{ const k=u.split('/').pop(); if(window.M3J&&window.M3J[k]) return Promise.resolve(window.M3J[k]); return fetch(u).then(r=>r.json()); };
function loadImg(src){ return new Promise((ok,no)=>{ const im=new Image(); im.onload=()=>ok(im); im.onerror=()=>no(src); im.src=src; }); }
function texImg(im){ const t=new T.Texture(im); t.flipY=false; t.generateMipmaps=true; t.minFilter=T.LinearMipmapLinearFilter; t.magFilter=T.LinearFilter; t.needsUpdate=true; return t; }
const mkLut=h=>{ const l=new Float32Array(256); for(let i=0;i<256;i++) l[i]=(i/255)*(i/255)*h; return l; };
const LUT=mkLut(8800), LUTI=mkLut(5800);
/* پیکسل‌های بوم (خاکستری = ارتفاع، آلفا = خشکی) → بافت دوکاناله */
function decode(g,w,h,D){ const d=g.getImageData(0,0,w,h).data, n=w*h; D=D||new Uint8Array(n*2); for(let i=0,j=0;i<n;i++,j+=4){ const a=d[j+3]; D[i*2]= a>8? d[j] : 0; D[i*2+1]=a; } return D; }
function rgTex(D,w,h){ const t=new T.DataTexture(D,w,h,T.RGFormat,T.UnsignedByteType); t.magFilter=t.minFilter=T.LinearFilter; t.unpackAlignment=1; t.needsUpdate=true; return t; }
function layer(box,w,h,lut){ return {box,w,h,lut,D:null,tex:null,rt:null,ok:false}; }
function fromImg(im,box,lut){ const l=layer(box,im.width,im.height,lut); const c=document.createElement('canvas'); c.width=l.w; c.height=l.h; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0); l.D=decode(g,l.w,l.h); c.width=1; l.tex=rgTex(l.D,l.w,l.h); l.ok=true; return l; }
function samp(l,x,y){ const b=l.box; const u=(x-b[0])/(b[2]-b[0])*l.w-0.5, v=(y-b[1])/(b[3]-b[1])*l.h-0.5; if(u<0||v<0||u>l.w-1.001||v>l.h-1.001) return -1;
  const i=u|0,j=v|0,fx=u-i,fy=v-j,k=(j*l.w+i)*2,D=l.D,t=l.lut,s=l.w*2; return (t[D[k]]*(1-fx)+t[D[k+2]]*fx)*(1-fy)+(t[D[k+s]]*(1-fx)+t[D[k+s+2]]*fx)*fy; }
function edgeW(b,x,y,m){ return Math.max(0,Math.min(1,(x-b[0])/m,(b[2]-x)/m,(y-b[1])/m,(b[3]-y)/m)); }
M3.heightAt = function(x,y){ let h=0,v; if(L.w0){ v=samp(L.w0,x,y); if(v>0) h=v; }
  for(const [l,m] of [[WIN.l,4],[WF.l,3],[L.ir,3]]){ if(!l||!l.ok) continue; const w=edgeW(l.box,x,y,m); if(w>0){ v=samp(l,x,y); if(v>=0) h=h*(1-w)+v*w; } } return h; };
M3.isLand = function(x,y){ let l=null; if(L.ir&&edgeW(L.ir.box,x,y,0.5)>0) l=L.ir; else if(WF.l&&WF.l.ok&&edgeW(WF.l.box,x,y,0.5)>0) l=WF.l; else if(WIN.l&&WIN.l.ok&&edgeW(WIN.l.box,x,y,0.5)>0) l=WIN.l; else l=L.w0; if(!l) return true;
  const b=l.box, i=Math.floor((x-b[0])/(b[2]-b[0])*l.w), j=Math.floor((y-b[1])/(b[3]-b[1])*l.h); if(i<0||j<0||i>=l.w||j>=l.h) return true; return l.D[(j*l.w+i)*2+1]>127; };
M3.slopeAt = function(x,y){ const e=0.15, a=M3.heightAt(x-e,y), b=M3.heightAt(x+e,y), c=M3.heightAt(x,y-e), d=M3.heightAt(x,y+e); return Math.hypot(b-a,d-c)/(2*e*8500); };
const gy=(x,y)=>M3.heightAt(x,y)*HSCALE;
/* رنگ پایهٔ خاک در CPU برای دامن ساختمان‌ها و درخت‌ها */
let BIO=null; function mkBio(im,im2){ const c=document.createElement('canvas'); c.width=1000; c.height=497; const g=c.getContext('2d',{willReadFrequently:true}); g.drawImage(im,0,0,1000,497); const D=g.getImageData(0,0,1000,497).data; c.width=456; c.height=398; g.drawImage(im2,0,0,456,398); BIO=[D,g.getImageData(0,0,456,398).data]; c.width=1; }
M3.soil = function(x,y){ const b=L.ir&&L.ir.box; let D,k; if(b&&x>b[0]&&y>b[1]&&x<b[2]-0.5&&y<b[3]-0.5){ D=BIO[1]; k=(((y-b[1])*2|0)*456+((x-b[0])*2|0))*4; } else { D=BIO[0]; k=((clamp(y/4,0,496)|0)*1000+(clamp(x/4,0,999)|0))*4; } return [D[k]/255,D[k+1]/255,D[k+2]/255]; };
/* ───── نقشهٔ شیب (یک گذر روی کارت گرافیک): RG شیب، B ساحل نرم، A پستی‌وبلندی نسبی ───── */
let NQ=null;
function normalPass(l,mip){ if(!NQ){ const m=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},px:{value:new T.Vector2()},hm:{value:1},ups:{value:1}},
    vertexShader:'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:`varying vec2 u; uniform sampler2D t; uniform vec2 px; uniform float hm, ups;
void main(){ float gx=0.,gy=0.,m=0.,w=0.,la=0.; float c=0.;
 for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 o=vec2(float(i),float(j)); vec2 s=texture2D(t,u+o*px).rg; float h=s.r*s.r*hm; float k=exp(-dot(o,o)*.42); gx+=o.x*k*h; gy+=o.y*k*h; m+=k*h; la+=k*s.g; w+=k; }
 float q=0.; for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 o=vec2(float(i),float(j)); q+=exp(-dot(o,o)*.42)*o.x*o.x; }
 vec2 g=vec2(gx,gy)/q*ups*${HSCALE.toFixed(9)}; g=g/(1.+abs(g))*.5+.5; m/=w; la/=w;
 float f=0.,lf=0.; for(int i=0;i<12;i++){ float a=float(i)*.5236; vec2 o=vec2(cos(a),sin(a))*(i-(i/2)*2==0?5.:9.); vec2 s=texture2D(t,u+o*px).rg; f+=s.r*s.r*hm; lf+=s.g; }
 f/=12.; lf/=12.; gl_FragColor=vec4(g, la*.5+lf*.5, clamp(.5+(m-f)/900.,0.,1.)); }`}); const s=new T.Scene(); s.add(new T.Mesh(new T.PlaneGeometry(2,2),m)); s.children[0].frustumCulled=false; NQ={m,s,c:new T.OrthographicCamera(-1,1,1,-1,0,1)}; }
  if(!l.rt){ l.rt=new T.WebGLRenderTarget(l.w,l.h,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}); l.rt.texture.anisotropy=quality>1?4:2; }
  NQ.m.uniforms.t.value=l.tex; NQ.m.uniforms.px.value.set(1/l.w,1/l.h); NQ.m.uniforms.hm.value=l.lut[255]; NQ.m.uniforms.ups.value=l.w/(l.box[2]-l.box[0]); R.setRenderTarget(l.rt); R.render(NQ.s,NQ.c); R.setRenderTarget(null); }
/* ───── پنجره‌های کاشی: میانی (۲ نمونه در واحد) و ریز (۴ نمونه در واحد) ───── */
const WN=3;
const mkWin=(dir,TU,HP,nx,ny,maxFp)=>({dir,TU,HP,nx,ny,maxFp,l:null,tx:-99,ty:-99,busy:false,idx:new Set()});
const WIN=mkWin('t',256,2,16,8,700), WF=mkWin('f',128,4,32,16,300);
let BASE='', PACK=null; const ATL=new Map();
function atlas(n){ if(!ATL.has(n)){ ATL.set(n,loadImg(BASE+n+'.webp').catch(()=>null)); if(ATL.size>10) ATL.delete(ATL.keys().next().value); } return ATL.get(n); }
async function buildWindow(Q,tx,ty,uO){ Q.busy=true; const TU=Q.TU,HP=Q.HP,S=WN*TU,N=S*HP,s=TU*HP; const ks=[];
  for(let j=0;j<WN;j++) for(let i=0;i<WN;i++){ const k=(tx+i)+'_'+(ty+j); const e=Q.idx.has(k)&&PACK[Q.dir][k]; ks.push(e?atlas('h'+e[0]).then(im=>im&&[i,j,im,e[1]*s,e[2]*s]):null); }
  const im=await Promise.all(ks); const g=Q.g, x0=tx*TU,y0=ty*TU; g.clearRect(0,0,N,N); g.drawImage(L.w0.img,x0,y0,S,S,0,0,N,N);
  for(const e of im){ if(!e) continue; g.clearRect(e[0]*s,e[1]*s,s,s); g.drawImage(e[2],e[3],e[4],s,s,e[0]*s,e[1]*s,s,s); }
  const l=Q.l; decode(g,N,N,l.D); l.box=[x0,y0,x0+S,y0+S]; l.tex.needsUpdate=true; l.ok=true; Q.tx=tx; Q.ty=ty; normalPass(l);
  mat.uniforms['b'+uO].value.set(...l.box); Q.want=1; Q.busy=false; ROAD.dirty=1; HV++; }
let HV=0; // شمارهٔ نسخهٔ ارتفاع
function updateWin(Q,fp,uO){ const w=fp[2]-fp[0],h=fp[3]-fp[1],TU=Q.TU; if(w>Q.maxFp||h>Q.maxFp){ if(Q===WF&&Q.want){ Q.want=0; Q.l.ok=false; Q.tx=-99; mat.uniforms['on'+uO].value=0; HV++; } return; }
  const cx=(fp[0]+fp[2])/2,cy=(fp[1]+fp[3])/2; const tx=clamp(Math.round(cx/TU-WN/2),0,Q.nx-WN),ty=clamp(Math.round(cy/TU-WN/2),0,Q.ny-WN); if(Q.busy||(tx===Q.tx&&ty===Q.ty&&Q.l.ok)) return;
  if(Q.l.ok){ const b=Q.l.box,m=TU*0.06; if(fp[0]>b[0]+m&&fp[1]>b[1]+m&&fp[2]<b[2]-m&&fp[3]<b[3]-m) return; } if(Q===WF&&(WIN.busy||inIran(fp))) return; buildWindow(Q,tx,ty,uO); }
const inIran=fp=>{ const b=L.ir.box; return fp[0]>b[0]+3&&fp[1]>b[1]+3&&fp[2]<b[2]-3&&fp[3]<b[3]-3; };
/* ───── شیدرها ───── */
const NOISE=`
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 nd(vec2 v,float f){ vec2 q=v*f; vec2 i=floor(q),r=q-i; i=mod(i+mod(org*f,1024.),1024.); vec2 u=r*r*(3.-2.*r),du=6.*r*(1.-r); vec2 j=mod(i+1.,1024.);
  float a=h21(i),b=h21(vec2(j.x,i.y)),c=h21(vec2(i.x,j.y)),d=h21(j); return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+d)*u.x*u.y, du*(vec2(b-a,c-a)+(a-b-c+d)*u.yx)); }`;
const EW=`float ew(vec4 b, vec2 p, float m){ vec4 d=vec4(p.x-b.x, b.z-p.x, p.y-b.y, b.w-p.y)/m; return clamp(min(min(d.x,d.y),min(d.z,d.w)),0.,1.); }`;
const LIGHT=`uniform float night; uniform vec3 fogC; uniform float fogN,fogF; uniform vec4 flash; uniform vec3 camP; uniform float time;
vec3 lit(vec3 c, vec3 n, float occ){ float d=clamp(dot(n,vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)})),0.,1.); vec3 day=vec3(1.05,.96,.83)*d*.92+mix(vec3(.30,.30,.31),vec3(.44,.50,.60),n.y*.5+.5)*occ;
  vec3 ngt=vec3(.27,.36,.60)*(d*.60+.48)*occ; return c*mix(day,ngt,night); }
vec3 haze(vec3 c,float dist){ float f=smoothstep(fogN,fogF,dist); return mix(c,mix(fogC,vec3(.055,.09,.17),night),f*.82); }
vec3 boomL(vec3 c,vec3 p){ if(flash.w<.001) return vec3(0.); vec3 d=p-flash.xyz; return c*vec3(1.6,.85,.35)*flash.w*exp(-dot(d,d)*camP.z); }`;
const TVS=`uniform vec4 gRect; uniform vec2 gF, org; uniform sampler2D hW,hWin,hWf,hIr; uniform vec4 bWin,bWf,bIr; uniform float onWin,onWf,warp; uniform vec4 pads[24]; uniform int nPad; varying vec2 vW,vL; varying float vH,vD,vF; varying vec3 vP;
${EW}
float d8(sampler2D t,vec2 u,float m){ float r=texture2D(t,u).r; return r*r*m; }
float hgt(vec2 p){ float h=d8(hW,p/vec2(4000.,1987.),8800.)*step(0.,p.x)*step(p.x,4000.)*step(0.,p.y)*step(p.y,1987.);
  h=mix(h,d8(hWin,(p-bWin.xy)/(bWin.zw-bWin.xy),8800.),ew(bWin,p,4.)*onWin); h=mix(h,d8(hWf,(p-bWf.xy)/(bWf.zw-bWf.xy),8800.),ew(bWf,p,3.)*onWf); return mix(h,d8(hIr,(p-bIr.xy)/(bIr.zw-bIr.xy),5800.),ew(bIr,p,3.)); }
void main(){ vec2 t=position.xz*2.-1.; vec2 w=t*(warp+(1.-warp)*t*t); vec2 p=gF+mix((gF-gRect.xy),(gRect.zw-gF),step(0.,w))*w; float h=hgt(p); vW=p; vL=p-org; vH=h; float y=h*${HSCALE.toFixed(9)}; vF=0.; for(int i=0;i<24;i++){ if(i>=nPad) break; vec4 q=pads[i]; float f=smoothstep(q.w*1.75,q.w*1.02,length(p-q.xy)); y=mix(y,q.z,f); vF=max(vF,f); } vec4 wp=vec4(p.x,y,p.y,1.); vP=wp.xyz; vec4 mv=viewMatrix*wp; vD=-mv.z; gl_Position=projectionMatrix*mv; }`;
const TFS=`uniform sampler2D nW,nWin,nWf,nIr,bio,bioI,sea,ov; uniform vec4 bWin,bWf,bIr,ovRect; uniform float onWin,onWf,zoom,tilt,ovOn; uniform vec2 org; uniform vec4 cty[6]; varying vec2 vW,vL; varying float vH,vD,vF; varying vec3 vP;
${EW}${NOISE}${LIGHT}
void main(){ vec2 p=vW; float inW=step(0.,p.x)*step(p.x,4000.)*step(0.,p.y)*step(p.y,1987.); vec2 uw=p/vec2(4000.,1987.); float wi=ew(bIr,p,3.);
  vec4 N=mix(vec4(.5,.5,0.,.5),texture2D(nW,uw),inW); N=mix(N,texture2D(nWin,(p-bWin.xy)/(bWin.zw-bWin.xy)),ew(bWin,p,4.)*onWin); N=mix(N,texture2D(nWf,(p-bWf.xy)/(bWf.zw-bWf.xy)),ew(bWf,p,3.)*onWf); N=mix(N,texture2D(nIr,(p-bIr.xy)/(bIr.zw-bIr.xy)),wi);
  vec2 s=N.xy*2.-1.; s=s/(1.02-abs(s))*(1.-vF*.9); float rel=(N.a-.5)*2.; float dz=smoothstep(10.,60.,zoom), dz2=smoothstep(45.,130.,zoom);
  vec3 a1=nd(vL,1.),a2=nd(vL,4.); vec3 a3=vec3(.5,0.,0.),a4=a3,a5=a3; if(dz>0.){ a3=nd(vL,13.); a4=nd(vL,41.); } if(dz2>0.) a5=nd(vL,149.);
  float nn=a1.x*.4+a2.x*.35+a3.x*.25; float fine=a3.x*.5+a4.x*.35+a5.x*.15;
  float lw=max(fwidth(N.b)*.75,.02); float e=N.b+(a3.x-.5)*.10*dz+(a4.x-.5)*.05*dz; float land=smoothstep(.5-lw,.5+lw,e);
  float sl=length(s); float lat=degrees(2.5*atan(exp(.8*(${Y0}-p.y/${RR.toFixed(4)})))-1.9634954); float al=abs(lat);
  vec3 b=mix(texture2D(bio,uw).rgb,texture2D(bioI,(p-bIr.xy)/(bIr.zw-bIr.xy)).rgb,wi); float wet=smoothstep(-.02,.13,b.g-.5*(b.r+b.b)-.02);
  /* رنگ زمین */
  float gl=dot(b,vec3(.35,.5,.15)); vec3 c=mix(vec3(gl),b,.98); c=pow(max(c,0.),vec3(.90))*vec3(1.02,1.03,1.06);
  c*=.93+.14*a1.x+.10*(a2.x-.5)*dz; c=mix(c,c*vec3(.80,1.05,.72),wet*smoothstep(.05,-.35,rel)*.7);
  c=mix(c,vec3(.80,.71,.54),(1.-wet)*smoothstep(.12,.0,sl)*smoothstep(1600.,400.,vH)*.35);
  float rk=smoothstep(.55,1.55,sl+(nn-.5)*.9)*(1.-wet*.45); vec3 rc=mix(vec3(.55,.44,.35),vec3(.60,.565,.53),smoothstep(1200.,3200.,vH)); float rg=1.-abs(2.*a3.x-1.),rg2=1.-abs(2.*a4.x-1.); rc*=.92+.13*sin(vH*.019+a2.x*5.+a3.x*2.)*(.35+.65*dz)+(rg*.5+rg2*.35-.42)*.42*dz; c=mix(c,rc,rk*.80);
  c*=1.+clamp(rel,-.8,.8)*.30;
  if(dz>0.){ /* کشتزار و بافت ریز */
    float fl=wet*smoothstep(.34,.12,sl)*dz*smoothstep(.42,.62,a1.x*.6+a2.x*.4); if(fl>.01){ vec2 rv=mat2(.94,.34,-.34,.94)*(vL+(a1.yz)*.04); vec2 cel=floor(rv*vec2(3.2,5.)+mod(org.x,37.)); float hc=h21(cel+7.); vec2 fr=fract(rv*vec2(3.2,5.)+mod(org.x,37.)); float bd=smoothstep(0.,.06,fr.x)*smoothstep(0.,.08,fr.y); vec3 fc=mix(vec3(.46,.55,.24),mix(vec3(.72,.66,.36),vec3(.34,.47,.22),step(.55,hc)),step(.3,hc)); fc*=.93+.12*sin(rv.x*(120.+80.*hc))*dz2; c=mix(c,fc*(.72+.28*bd),fl*step(.30,hc)*.60); }
    for(int i=0;i<6;i++){ vec4 q=cty[i]; if(q.z<=0.) continue; vec2 d=vL-q.xy; float u=smoothstep(1.12,.62,length(d)/q.z+(a3.x-.5)*.55+(a2.x-.5)*.3)*dz; if(u<.01) continue; float cs=cos(q.w),sn=sin(q.w); vec2 g=vec2(d.x*cs+d.y*sn,-d.x*sn+d.y*cs)/.115; vec2 f=abs(fract(g/vec2(5.,4.))-.5)*vec2(5.,4.); float st=max(smoothstep(.62,.50,f.x),smoothstep(.62,.50,f.y)); vec3 uc=mix(vec3(.70,.64,.55),vec3(.60,.57,.50),a4.x); uc=mix(uc,vec3(.42,.41,.40),st*smoothstep(26.,60.,zoom)); c=mix(c,uc,u*.88); }
    c*=1.+(fine-.5)*.26*dz; c=mix(c,c*vec3(.66,.72,.52),smoothstep(.60,.86,a4.x*.55+a5.x*.55)*dz2*(.16+.5*wet)*(1.-rk)); }
  float snl=mix(5000.,4250.,smoothstep(0.,30.,al))-smoothstep(28.,68.,al)*3950.; float sn=smoothstep(-260.,420.,vH-snl+(nn-.5)*900.+rel*700.+(fine-.5)*500.*dz)*(1.-smoothstep(1.7,3.6,sl)*.75); sn=max(sn,smoothstep(63.,72.,al)*smoothstep(250.,700.,vH)); c=mix(c,vec3(.86,.90,.96)*(.94+.10*fine),sn);
  /* لایهٔ رنگ کشورها، مرز */
  vec4 o=vec4(0.); if(ovOn>0.){ vec2 ou=(p-ovRect.xy)/(ovRect.zw-ovRect.xy); if(ou.x>0.&&ou.y>0.&&ou.x<1.&&ou.y<1.) o=texture2D(ov,ou); }
  float ks=mix(1.9,1.0,smoothstep(1.5,30.,zoom)); vec2 g=s*ks; vec2 mg=(a3.yz*.030*sign(.5-a3.x)*step(.3,rk)+a3.yz*.010+a4.yz*.016*(1.+rk)+a5.yz*.007*dz2)*dz*(.30+rk*2.1)*(1.-sn*.45); vec3 n=normalize(vec3(-g.x-mg.x*6.,1.,-g.y-mg.y*6.));
  vec3 co=mix(c,o.rgb,o.a); vec3 lc=lit(co,n,.78+.5*clamp(rel+.35,0.,.6)); lc=mix(lc,co*mix(1.,.42,night),o.a*o.a*.35); lc+=vec3(.5,.55,.6)*sn*pow(clamp(dot(n,normalize(vec3(${SUN.x.toFixed(3)},${SUN.y.toFixed(3)},${SUN.z.toFixed(3)})+vec3(0.,1.,.3))),0.,1.),24.)*.25*(1.-night);
  vec3 col=lc;
  if(land<.999){ /* آب */
    float q=mix(.12,texture2D(sea,uw).r,inW); vec3 wc=mix(vec3(.05,.20,.34),vec3(.07,.36,.52),smoothstep(.0,.30,q)); wc=mix(wc,vec3(.16,.56,.64),smoothstep(.26,.70,q)); float cs=smoothstep(.02,.5,N.b); wc=mix(wc,vec3(.30,.72,.70),cs*cs*(.55+.3*dz)); wc=mix(wc,vec3(.86,.92,.96),smoothstep(.80,.95,q)); wc*=.88+.24*(a1.x*.6+a2.x*.4); wc=mix(wc,wc*vec3(.9,1.25,1.15),smoothstep(.55,.8,a2.x*.5+a3.x*.5)*.35);
    vec2 wn=vec2(0.); float tw=time; if(zoom>5.){ vec3 w1=nd(vL+vec2(tw*.012,tw*.02),9.),w2=nd(vL-vec2(tw*.016,-tw*.007),23.); wn=(w1.yz*.05+w2.yz*.05)*smoothstep(5.,22.,zoom); if(dz2>0.) wn+=nd(vL+vec2(-tw*.01,tw*.013),71.).yz*.045*dz2; } else wn=(a2.yz)*.02;
    vec3 nw=normalize(vec3(-wn.x,1.,-wn.y)); vec3 vv=normalize(cameraPosition-vP); float fr=pow(1.-clamp(dot(nw,vv),0.,1.),4.); wc=wc*(.86+.30*(nw.x*-.7+nw.z*-.7+ .12)*3.); wc=mix(wc,vec3(.62,.76,.86),fr*.55);
    float sp=pow(clamp(dot(reflect(-vv,nw),normalize(vec3(${SUN.x.toFixed(3)},${(SUN.y+0.12).toFixed(3)},${SUN.z.toFixed(3)}))),0.,1.),120.)*1.1+pow(clamp(dot(reflect(-vv,nw),normalize(vec3(${SUN.x.toFixed(3)},${(SUN.y+0.12).toFixed(3)},${SUN.z.toFixed(3)}))),0.,1.),12.)*.10; 
    float fd=clamp((N.b-.10)/.42,0.,1.); float fo=0.; if(zoom>12.){ float ph=fd*9.-tw*.55+a2.x*5.; fo=smoothstep(.72,1.,sin(ph))*smoothstep(.15,.9,fd)*(.35+.65*smoothstep(.35,.7,a4.x)); fo=max(fo,smoothstep(.80,1.,fd+(a4.x-.5)*.3)*.85)*smoothstep(12.,40.,zoom); }
    wc=mix(wc,vec3(.93,.98,.98),fo*.75); wc*=mix(vec3(1.),vec3(.15,.20,.34),night); wc+=mix(vec3(1.,.93,.78),vec3(.35,.45,.7),night)*sp*.55; wc=mix(wc,o.rgb*mix(1.,.4,night),o.a*.9); col=mix(wc,lc,land); }
  /* سایهٔ ابر */
  float cz=smoothstep(3.,9.,zoom)*(1.-smoothstep(150.,300.,zoom))*(1.-night); if(cz>0.){ vec2 cv=vL+vec2(time*.10,time*.045); float f=nd(cv*.125,1.).x*.6+nd(cv*.375+5.,1.).x*.3+nd(cv*1.1+9.,1.).x*.1; col*=1.-.24*cz*(.35+.65*land)*smoothstep(.54,.70,f); }
  if(night>.01) for(int i=0;i<6;i++){ vec4 q=cty[i]; if(q.z<=0.) continue; float d=length(vL-q.xy)/q.z; col+=(co*1.5+.10)*vec3(1.,.62,.28)*night*(exp(-d*d*2.2)*.75*(.55+.9*a3.x)+exp(-d*1.6)*.10); }
  col+=boomL(co,vP); col=haze(col,vD); col=mix(col,col*col*(3.-2.*col),.20); gl_FragColor=vec4(col,1.); }`;
/* مدل‌های نمونه‌ای: یک شیدر برای همه */
const IVS=(sh)=>`attribute vec4 color,pv,iP,iR,iA,iT; uniform float time; varying vec4 vC; varying vec3 vN,vP,vO,vT; varying vec2 vB; varying float vD; varying float vK; varying float vSc;
mat2 rt(float a){ float s=sin(a),c=cos(a); return mat2(c,s,-s,c); }
void main(){ vec3 q=position,n=normal,c=pv.xyz; float k=pv.w,ph=iR.w; vK=floor(color.a*8.+.5); vSc=iP.w;
  if(k>.5){ float a=0.; if(k<1.25) a=time*1.7+ph*6.28; else if(k<1.75) a=sin(time*.45+ph*6.28)*.9; else if(k<2.5){ float d=q.x-c.x; float w=sin(time*5.-d*34.+ph*9.); q.z+=w*d*.20; q.y-=d*.10; n=normalize(vec3(-w*.5,0.,1.)); } else if(k<3.5) a=time*31.; else if(k<5.5){ a=iA.x; if(k>4.5) q-=vec3(.035,.004,0.)*iA.y; } else if(k<6.5) a=sin(time*.32+ph*6.28)*1.25+sin(time*.21+ph*3.)*.5;
    else { q.yz=c.yz+rt(time*43.)*(q.yz-c.yz); } if(a!=0.){ mat2 m=rt(-a); q.xz=c.xz+m*(q.xz-c.xz); n.xz=m*n.xz; } }
  vO=q; vB=iA.zw; float sq=1.; mat2 X=rt(iR.z),Z=rt(iR.y),Y=rt(-iR.x); q.yz=X*q.yz; n.yz=X*n.yz; q.xy=Z*q.xy; n.xy=Z*n.xy; q.xz=Y*q.xz; n.xz=Y*n.xz; vec3 w=q*iP.w+iP.xyz; vN=n; vC=color; vT=iT.rgb;
  ${sh?`float up=max(0.,w.y-iT.w); w.xz-=vec2(${(SUN.x/SUN.y).toFixed(4)},${(SUN.z/SUN.y).toFixed(4)})*up; w.y=iT.w+.012*iP.w; if(vK>5.5&&vK<6.5) w.y=-9.;`:''}
  vP=w; vec4 mv=viewMatrix*vec4(w,1.); vD=-mv.z; ${sh?'mv.xyz*=1.-min(.02,.10*iP.w/vD);':''} gl_Position=projectionMatrix*mv; }`;
const IFS=`uniform float upx; varying vec4 vC; varying vec3 vN,vP,vO,vT; varying vec2 vB; varying float vD; varying float vK; varying float vSc;
${LIGHT}
float hh(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
void main(){ float kc=floor(vK+.5); vec3 n=normalize(vN); vec3 c=vC.rgb; vec3 em=vec3(0.); float sp=0.; vec3 vv=normalize(cameraPosition-vP); vec3 S=vec3(${SUN.x.toFixed(4)},${SUN.y.toFixed(4)},${SUN.z.toFixed(4)});
  if(kc==6.) c=c*pow(mix(vec3(dot(vT,vec3(.35,.5,.15))),vT,.98),vec3(.90))*vec3(.94,.95,.98); else if(kc==4.) c=c*vT;
  if(kc==1.&&abs(n.y)<.5){ /* پنجره‌ها */ float u=abs(n.x)>.7?vO.z:vO.x; vec2 g=vec2(u,vO.y)*vec2(UW)+vec2(.5,.3); vec2 f=fract(g); float w=step(.28,f.x)*step(f.x,.74)*step(.32,f.y)*step(f.y,.78); float fd=smoothstep(2.5,7.,upx*vSc/UW.y); float id=hh(floor(g)+floor(vP.xz*3.)); vec3 gc=mix(vec3(.24,.36,.46),vec3(.55,.70,.80),clamp(n.x*-.5+.4+f.y*.3,0.,1.)); c=mix(mix(c,gc,.20),mix(c,gc,w),fd); em+=vec3(1.,.72,.34)*night*mix(.30,w*step(.36,id)*(.8+.6*id),fd)*1.35; }
  if(kc==7.){ float r=pow(1.-clamp(dot(n,vv),0.,1.),2.); c=mix(c*.8,vec3(.72,.86,.94),r*.8+.12*step(.5,fract((vO.y+vO.x)*9.))); sp=.7; em+=vec3(1.,.78,.42)*night*.55; }
  if(kc==5.) sp=.55;
  if(vB.y>.001){ float a=hh(floor(vO.xz*24.)+floor(vO.y*24.)); float s=smoothstep(a*.9,a*.9+.35,vB.y*1.25); c=mix(c,vec3(.13,.115,.105),s*.86); em+=vec3(1.,.32,.06)*step(.90,hh(floor(vO.xz*34.)))*s*(.45+.4*sin(time*7.+vO.x*60.))*.7; }
  float cut=vB.x; float ed=0.; if(cut<.999){ float lv=cut; if(vO.y>lv+.021){ vec2 q=fract(vec2(vO.x+vO.z,vO.y)*22.); float ln=max(step(.88,q.x),step(.86,q.y)); if(ln<.5) discard; gl_FragColor=vec4(haze(mix(vec3(1.,.80,.28),vec3(1.,.93,.7),q.y)*(.8+.2*sin(time*4.+vO.y*30.)),vD),1.); return; } ed=smoothstep(.035,.0,lv+.021-vO.y); }
  vec3 l=lit(c,n,1.)+c*vec3(.44,.43,.42)*max(dot(n,vec3(.28,.30,.91)),0.)*(1.-night*.75); vec3 hv=normalize(S+vv); l+=vec3(1.,.95,.85)*pow(clamp(dot(n,hv),0.,1.),38.)*sp*(1.-night*.7); l+=vec3(1.,.95,.86)*pow(1.-clamp(dot(n,vv),0.,1.),3.)*.13*(1.-night);
  if(kc==2.) em+=vec3(1.,.16,.10)*(.35+1.4*smoothstep(.55,.95,sin(time*3.1+vP.x*9.+vP.z*5.))); if(kc==3.) em+=c*(.55+.65*night);
  l+=c*vec3(1.,.64,.34)*night*.42*exp(-max(vO.y,0.)*5.); l+=em+boomL(c,vP)*.8+vec3(1.,.75,.2)*ed; l=haze(l,vD); l=mix(l,l*l*(3.-2.*l),.22); gl_FragColor=vec4(l,1.); }`;
const SFS=`uniform float night; void main(){ gl_FragColor=vec4(.05,.04,.10,.40*(1.-night*.6)); }`;
const U={ time:{value:0}, night:{value:0}, fogC:{value:new T.Color('#c3d3df')}, fogN:{value:10}, fogF:{value:40}, flash:{value:new T.Vector4()}, camP:{value:new T.Vector3(0,1,1)} };
/* ───── دسته‌های نمونه‌ای ───── */
class Batch{ constructor(geo,o){ o=o||{}; this.cap=o.cap||32; this.n=0; const g=this.g=new T.InstancedBufferGeometry(); for(const k in geo.attributes) g.setAttribute(k,geo.attributes[k]); this.alloc();
    if(!Batch.m){ Batch.m={}; } const uw=o.uw||'26.,21.'; const mk=(key,sh)=>Batch.m[key+uw]||(Batch.m[key+uw]=new T.ShaderMaterial({uniforms:{...U,upx:Batch.upx||(Batch.upx={value:50})},vertexShader:IVS(sh),fragmentShader:sh?SFS:IFS.replace(/UW\.y/g,uw.split(',')[1]).replace(/vec2\(UW\)/g,'vec2('+uw+')'),transparent:sh,depthWrite:!sh,...(sh?{stencilWrite:true,stencilFunc:T.EqualStencilFunc,stencilRef:0,stencilFuncMask:127,stencilWriteMask:127,stencilZPass:T.IncrementStencilOp,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}:{stencilWrite:true,stencilFunc:T.AlwaysStencilFunc,stencilRef:128,stencilWriteMask:128,stencilZPass:T.ReplaceStencilOp})}));
    this.m=new T.Mesh(g,mk('i',false)); this.m.frustumCulled=false; this.m.renderOrder=4; scene.add(this.m); if(o.shadow!==false){ this.s=new T.Mesh(g,mk('s',true)); this.s.frustumCulled=false; this.s.renderOrder=3; scene.add(this.s); } }
  alloc(){ this.A={}; for(const k of ['iP','iR','iA','iT']){ const a=new T.InstancedBufferAttribute(new Float32Array(this.cap*4),4); a.setUsage(T.DynamicDrawUsage); const o=this.g.getAttribute(k); if(o){ a.array.set(o.array); } this.g.setAttribute(k,a); this.A[k]=a; } }
  add(x,y,z,s,yaw,pitch,roll,ph,ax,ay,cut,dmg,r,g,b,gr){ if(this.n>=this.cap){ this.cap*=2; this.g.dispose(); this.alloc(); } const i=this.n++*4,A=this.A; let a=A.iP.array; a[i]=x;a[i+1]=y;a[i+2]=z;a[i+3]=s; a=A.iR.array; a[i]=yaw;a[i+1]=pitch;a[i+2]=roll;a[i+3]=ph; a=A.iA.array; a[i]=ax;a[i+1]=ay;a[i+2]=cut;a[i+3]=dmg; a=A.iT.array; a[i]=r;a[i+1]=g;a[i+2]=b;a[i+3]=gr; }
  flush(sh){ this.g.instanceCount=this.n; const v=this.n>0; this.m.visible=v; if(this.s) this.s.visible=v&&sh!==false&&quality>0; if(v) for(const k in this.A){ const a=this.A[k]; a.clearUpdateRanges&&(a.clearUpdateRanges(),a.addUpdateRange(0,this.n*4)); a.needsUpdate=true; } } }
const NOBLD={stencilWrite:true,stencilWriteMask:0,stencilFunc:T.EqualStencilFunc,stencilRef:0,stencilFuncMask:128};
const BT=new Map(); const batch=(key,geo,o)=>{ let b=BT.get(key); if(!b){ b=new Batch(geo(),o); BT.set(key,b); } return b; };
/* ───── لایهٔ نقاشی (مرز، رنگ) ───── */
const OV={cv:null,g:null,tex:null}; const ovSize=()=>mobile?2048:3072;
function updateOverlay(rect){ if(!M3.drawOverlay) return; const S=ovSize(),rw=rect[2]-rect[0],rh=rect[3]-rect[1],ppu=S/Math.max(rw,rh); const w=Math.max(16,Math.ceil(rw*ppu/64)*64),h=Math.max(16,Math.ceil(rh*ppu/64)*64);
  if(OV.cv.width!==w||OV.cv.height!==h){ OV.cv.width=w; OV.cv.height=h; OV.tex.dispose(); OV.tex=new T.CanvasTexture(OV.cv); OV.tex.flipY=false; OV.tex.minFilter=T.LinearFilter; OV.tex.generateMipmaps=false; mat.uniforms.ov.value=OV.tex; }
  const g=OV.g; g.setTransform(1,0,0,1,0,0); g.clearRect(0,0,w,h); g.setTransform(ppu,0,0,ppu,-rect[0]*ppu,-rect[1]*ppu); M3.drawOverlay(g,rect,ppu,view); OV.tex.needsUpdate=true; mat.uniforms.ovRect.value.set(rect[0],rect[1],rect[0]+w/ppu,rect[1]+h/ppu); mat.uniforms.ovOn.value=1; }
M3.invalidateOverlay=()=>{ ovDirty=true; };
/* ───── دوربین ───── */
M3.tiltFor = z => MAXTILT*sstep(8, 105, z);
let camH=0, shake=0, camD=1;
function placeCamera(dt){ const z=view.z,t=M3.tiltFor(z); const d=camD=H/z/2/Math.tan(FOV*Math.PI/360); let th=gy(view.x,view.y); if(t>0.3) th=Math.max(th,gy(view.x,view.y+0.25*d*Math.sin(t))*0.7); camH+=(th-camH)*damp(dt,7); if(Math.abs(th-camH)>d*0.6) camH=th;
  cam.position.set(view.x,camH+d*Math.cos(t),view.y+d*Math.sin(t)); cam.up.set(0,0,-1); cam.lookAt(view.x,camH,view.y); cam.near=d*0.08; cam.far=d*8; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const u=mat.uniforms; u.tilt.value=t/MAXTILT; u.zoom.value=z; const f=t/MAXTILT; U.fogN.value=d*lerp(6,1.05,f); U.fogF.value=d*lerp(9,2.9,f);
  if(shake>0){ shake=Math.max(0,shake-dt*1.7); const a=shake*shake*(H/z)*0.010; cam.position.x+=Math.sin(NOW*61)*a; cam.position.z+=Math.sin(NOW*47+1)*a; cam.updateMatrixWorld(); } }
const _r=new T.Raycaster(),_v=new T.Vector2();
function groundRay(nx,ny,hh){ _v.set(nx,ny); _r.setFromCamera(_v,cam); const o=_r.ray.origin,d=_r.ray.direction; const mx=camD*4; let t=d.y>-1e-4?mx:Math.min(mx,(hh-o.y)/d.y); return [o.x+d.x*t,o.z+d.z*t]; }
function footprint(k){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[0,-1]]){ const q=groundRay(a,b,camH*0.4); x0=Math.min(x0,q[0]); x1=Math.max(x1,q[0]); y0=Math.min(y0,q[1]); y1=Math.max(y1,q[1]); } const mx=(x1-x0)*k+6/view.z,my=(y1-y0)*k+6/view.z; return [x0-mx,y0-my,x1+mx,y1+my]; }
let gridRect=[0,0,1,1], FP=[0,0,1,1];
const contains=(a,b)=>b[0]>=a[0]&&b[1]>=a[1]&&b[2]<=a[2]&&b[3]<=a[3];
const seen=(x,y,m)=>x>FP[0]-m&&x<FP[2]+m&&y>FP[1]-m&&y<FP[3]+m;
M3.setView=function(x,y,z){ view.x=x; view.y=y; view.z=clamp(z,M3.minZ||2,M3.maxZ||420); idle=0; };
M3.pick=function(sx,sy){ _v.set(sx/W*2-1,-(sy/H)*2+1); _r.setFromCamera(_v,cam); const o=_r.ray.origin.clone(),d=_r.ray.direction.clone(); if(d.y>=0) return null; const t1=(0-o.y)/d.y*1.02,N=48; let prev=0;
  for(let i=1;i<=N;i++){ const t=t1*i/N,x=o.x+d.x*t,z=o.z+d.z*t,y=o.y+d.y*t; if(y<=gy(x,z)){ let a=prev,b=t; for(let k=0;k<12;k++){ const m=(a+b)/2; if(o.y+d.y*m<=gy(o.x+d.x*m,o.z+d.z*m)) b=m; else a=m; } return [o.x+d.x*b,o.z+d.z*b]; } prev=t; } return [o.x+d.x*t1,o.z+d.z*t1]; };
const _p=new T.Vector3();
const projW=(x,h,y)=>{ _p.set(x,h,y).project(cam); return [(_p.x+1)/2*W,(1-_p.y)/2*H,_p.z<1&&_p.z>-1]; };
M3.project=(x,y,hm)=>projW(x,(hm==null?M3.heightAt(x,y):hm)*HSCALE,y);
M3.hs=HSCALE;
/* ───── ذره‌ها: همه در شیدر (فقط هنگام زایش نوشته می‌شوند) ───── */
const NP=2400; let PG,PM,pHead=0,pNew=0; const PA={};
/* گونه: ۰ دود، ۱ شعله، ۲ گوی آتش، ۳ دود سیاه، ۴ جرقه، ۵ رد سفید، ۶ بخار، ۷ گرد و خاک، ۸ پاشش آب، ۹ برق دهانه */
function emit(x,y,z,vx,vy,vz,life,s0,s1,c,delay){ const i=pHead; pHead=(pHead+1)%NP; pNew=Math.min(NP,pNew+1); let a=PA.aP; a[i*4]=x;a[i*4+1]=y;a[i*4+2]=z;a[i*4+3]=NOW+(delay||0); a=PA.aV; a[i*4]=vx;a[i*4+1]=vy;a[i*4+2]=vz;a[i*4+3]=life; a=PA.aS; a[i*4]=s0;a[i*4+1]=s1;a[i*4+2]=c;a[i*4+3]=Math.random(); }
const PVS=`attribute vec4 aP,aV,aS; uniform float time,ps; varying vec4 vI; varying float vD; void main(){ float t=(time-aP.w)/aV.w; vI=vec4(t,aS.z,aS.w,0.); if(t<0.||t>1.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; } float ag=time-aP.w; float dr=aS.z>3.5&&aS.z<4.5?1.6:1.3; vec3 p=aP.xyz+aV.xyz*(1.-exp(-ag*dr))/dr; if(aS.z==4.) p.y-=ag*ag*.55*aS.x*6.; if(aS.z==0.||aS.z==3.||aS.z==6.) p.x+=ag*ag*.012*aS.y; vec4 mv=viewMatrix*vec4(p,1.); vD=-mv.z; float e=1.-pow(1.-t,2.6); gl_PointSize=clamp(mix(aS.x,aS.y,e)*ps/vD,0.,420.); gl_Position=projectionMatrix*mv; }`;
const PFS=`varying vec4 vI; varying float vD; uniform float night,time; uniform vec4 flash;
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ float t=vI.x,k=vI.y; vec2 d=gl_PointCoord*2.-1.; float r=length(d); if(r>1.) discard; float n=vn(d*2.2+vI.z*40.+t*.6)*.6+vn(d*5.+vI.z*90.)*.4; float sh=clamp(.5-d.x*.33-d.y*.42+ (n-.5)*.6,0.,1.); vec3 c; float a,ad=0.; float puff=smoothstep(1.,.35,r+(n-.5)*.9+t*.25);
  float inn=smoothstep(0.,.12,t), ou=1.-smoothstep(.45,1.,t);
  if(k<.5){ c=mix(vec3(.42,.41,.42),vec3(.86,.84,.81),sh); a=puff*.50*inn*ou; } else if(k<1.5){ c=mix(vec3(1.,.93,.62),vec3(1.,.36,.06),clamp(t*1.3+r*.5,0.,1.)); a=smoothstep(1.,.0,r)*(1.-t); ad=1.; }
  else if(k<2.5){ float h=t+r*.35-(n-.5)*.5; c=mix(vec3(1.4,1.2,.75),vec3(1.25,.50,.10),smoothstep(.0,.30,h)); c=mix(c,vec3(.24,.20,.19)*(.6+.8*sh),smoothstep(.30,.62,h)); a=puff*ou*1.0; ad=1.-smoothstep(.18,.55,h); }
  else if(k<3.5){ c=mix(vec3(.10,.095,.10),vec3(.38,.36,.35),sh); a=puff*.66*inn*ou; } else if(k<4.5){ c=vec3(1.5,1.05,.5); a=smoothstep(1.,.2,r)*(1.-t); ad=1.; } else if(k<5.5){ c=mix(vec3(.80,.82,.86),vec3(1.),sh); a=puff*.58*ou; } else if(k<6.5){ c=mix(vec3(.80,.86,.92),vec3(1.),sh); a=puff*.36*inn*ou; }
  else if(k<7.5){ c=mix(vec3(.62,.50,.35),vec3(.90,.80,.60),sh); a=puff*.42*inn*ou; } else if(k<8.5){ c=vec3(.94,.98,1.); a=puff*.55*ou; } else { float st=max(0.,1.-abs(d.x*d.y)*22.)*(1.-r); c=vec3(1.5,1.25,.8); a=max(smoothstep(.7,.0,r),st)*(1.-t*t); ad=1.; }
  c=mix(c,c*mix(vec3(.24,.28,.42),vec3(1.1),ad),night); gl_FragColor=vec4(c*a,a*(1.-ad*.9)); }`;
/* ───── نشانه‌های روی زمین: کف آب، سوختگی، موج انفجار، ردپا، هاله، نشانهٔ هدف ───── */
const ND=700; let DG,dHead=0,dNew=0; const DA={};
function decal(x,h,y,rot,s0,s1,life,kind,asp,delay){ const i=dHead; dHead=(dHead+1)%ND; dNew=Math.min(ND,dNew+1); let a=DA.dP; a[i*4]=x;a[i*4+1]=h;a[i*4+2]=y;a[i*4+3]=rot; a=DA.dS; a[i*4]=s0;a[i*4+1]=s1;a[i*4+2]=NOW+(delay||0);a[i*4+3]=life; a=DA.dK; a[i*2]=kind; a[i*2+1]=asp||1; }
const DVS=`attribute vec4 dP,dS; attribute vec2 dK; uniform float time; varying vec2 u; varying vec3 vI; void main(){ float t=(time-dS.z)/dS.w; vI=vec3(t,dK.x,dP.x*7.+dP.z*3.); u=position.xz*2.; if(t<0.||t>1.){ gl_Position=vec4(2.,2.,2.,1.); return; } float s=mix(dS.x,dS.y,1.-pow(1.-t,3.)); vec2 q=position.xz*vec2(s*dK.y,s); float c=cos(dP.w),n=sin(dP.w); q=vec2(q.x*c+q.y*n,-q.x*n+q.y*c); vec4 mv=viewMatrix*vec4(dP.x+q.x,dP.y,dP.z+q.y,1.); mv.xyz*=1.-min(.05,.5*s/-mv.z); gl_Position=projectionMatrix*mv; }`;
const DFS=`varying vec2 u; varying vec3 vI; uniform float night,time; float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ float t=vI.x,k=vI.y,r=length(u); if(r>1.&&k!=3.) discard; vec4 c; float n=vn(u*4.+vI.z);
  if(k<.5){ float a=smoothstep(1.,.3,r)*smoothstep(.25,.75,n+.18)*(1.-t)*(1.-t); c=vec4(vec3(.93,.98,1.)*a*.75,a*.75); } else if(k<1.5){ float a=smoothstep(1.,.25,r+(n-.5)*.8)*(1.-smoothstep(.7,1.,t))*.82; c=vec4(vec3(.07,.055,.05)*a,a); } else if(k<2.5){ float a=smoothstep(.16,.0,abs(r-.84))*(1.-t)*(1.-t); c=vec4(vec3(1.,.90,.70)*a,a*.25); }
  else if(k<3.5){ float a=(smoothstep(.22,.05,abs(abs(u.y)-.6)))*step(abs(u.x),1.)*(1.-t)*.30; c=vec4(vec3(.22,.16,.10)*a,a); } else if(k<4.5){ float a=pow(max(0.,1.-r),2.)*night*.75; c=vec4(vec3(1.,.70,.34)*a,0.); } else { float q=smoothstep(.07,.0,abs(r-.82))+smoothstep(.05,.0,abs(r-.45))*.6; float an=atan(u.y,u.x); q+=step(.86,cos(an*4.+time*3.))*step(.62,r)*step(r,.98)*.8; float a=clamp(q,0.,1.)*min(1.,t*8.)*(1.-smoothstep(.8,1.,t)); c=vec4(vec3(1.,.25,.16)*a,a*.6); }
  if(k<4.) c.rgb*=mix(1.,.4,night); gl_FragColor=c; }`;
function flushRing(attrs,head,n,cap){ if(!n) return; for(const [a,sz] of attrs){ a.clearUpdateRanges&&a.clearUpdateRanges(); if(a.addUpdateRange&&n<cap){ const s=head-n; if(s>=0) a.addUpdateRange(s*sz,n*sz); else { a.addUpdateRange((cap+s)*sz,-s*sz); if(head) a.addUpdateRange(0,head*sz); } } a.needsUpdate=true; } }
/* ───── ساختمان‌ها ───── */
const SITES=new Map(); let siteList=[], layoutT=0, lastLZ=0, SV=0;
const siteScale=M3.siteScale=()=>Math.max(0.78,46/view.z);
const unitScale=()=>Math.max(0.84,82/view.z);
M3.siteMinZ=8;
M3.site=function(id,o){ let s=SITES.get(id); if(!s){ s={id,k:null,st:'ok',dmg:0,lv:1,ph:Math.random(),ox:0,oy:0,tx:0,ty:0,pop:0,born:NOW}; SITES.set(id,s); siteList.push(s); SV++; layoutT=0; }
  const pk=s.k,ps=s.st,pl=s.lv,pd=s.dmg>=60,px=s.x,py=s.y; Object.assign(s,o); s.lv=clamp(s.lv||1,1,3);
  if(pk!==s.k||px!==s.x||py!==s.y){ s.yaw=null; s.hv=-1; layoutT=0; SV++; } if(pk&&(ps!==s.st||pl!==s.lv||pd!==(s.dmg>=60))){ s.pop=1; if(s.st==='ok'&&ps==='build') burst(s); } return s; };
function burst(s){ const c=siteScale(),h=gy(s.x+s.ox,s.y+s.oy); for(let i=0;i<14;i++){ const a=i/14*6.28; emit(s.x+s.ox+Math.cos(a)*0.5*c,h+0.05*c,s.y+s.oy+Math.sin(a)*0.5*c,Math.cos(a)*0.5*c,0.16*c,Math.sin(a)*0.5*c,1.1,0.12*c,0.42*c,7); } decal(s.x+s.ox,h,s.y+s.oy,0,0.5*c,2.0*c,0.8,2); }
M3.removeSite=id=>{ const s=SITES.get(id); if(s){ SITES.delete(id); siteList=siteList.filter(q=>q!==s); SV++; layoutT=0; } };
M3.sites=SITES;
/* جای نمایش: وقتی دورتریم مدل‌ها بزرگ می‌شوند، پس از هم فاصله می‌گیرند */
const shown=(x,y)=>{ for(const s of siteList) if(s.x===x&&s.y===y) return [x+s.ox,y+s.oy]; return [x,y]; };
function layout(){ const c=siteScale(),us=unitScale(),m=40/view.z*8; const N=[]; for(const s of siteList) if(seen(s.x,s.y,m)&&view.z>=M3.siteMinZ){ s.px=s.x; s.py=s.y; s.rad=0.60*c; s.wt=1; N.push(s); }
  for(const u of UN.values()) if(!u.hidden&&u.vt>0){ u.px=u.x; u.py=u.y; u.rad=(0.17+0.05*Math.min(3,u.fn||1))*us; u.wt=u.moving?0:3; if(seen(u.x,u.y,m)) N.push(u); }
  for(let it=0;it<14;it++){ let mv=0; for(let i=0;i<N.length;i++) for(let j=i+1;j<N.length;j++){ const a=N[i],b=N[j]; if((a.wt+b.wt)===0) continue; let dx=b.px-a.px,dy=(b.py-a.py)*1.0; const D=a.rad+b.rad; let d=Math.hypot(dx,dy); if(d>=D) continue; if(d<1e-3){ const q=(i*2.4+j*1.7); dx=Math.cos(q)*1e-2; dy=Math.sin(q)*1e-2; d=1e-2; } const f=(D-d)/d*0.52/(a.wt+b.wt); a.px-=dx*f*a.wt; a.py-=dy*f*a.wt; b.px+=dx*f*b.wt; b.py+=dy*f*b.wt; mv+=D-d; } if(mv<0.02*c) break; }
  for(const a of N){ a.tx=a.px-a.x; a.ty=a.py-a.y; } if(view.z<M3.siteMinZ) for(const s of siteList){ s.tx=s.ty=0; } }
const PADS=[];
function drawSites(dt){ if(view.z<M3.siteMinZ){ mat.uniforms.nPad.value=0; return; } PADS.length=0; const c=siteScale(),k=damp(dt,5),lo=c*view.z<58, fade=sstep(M3.siteMinZ,M3.siteMinZ+1.2,view.z);
  for(const s of siteList){ s.ox+=(s.tx-s.ox)*k; s.oy+=(s.ty-s.oy)*k; const x=s.x+s.ox,y=s.y+s.oy; s.vis=seen(x,y,c); if(!s.vis) continue;
    if(s.yaw==null){ s.yaw=((s.x*13|0)%4)*Math.PI/2+((s.y*17|0)%5-2)*0.09+0.18; if(s.k==='nav'){ let bx=0,by=0; for(let t=0;t<16;t++) for(const r of [0.45,0.9]){ const a=t*0.3927; if(!M3.isLand(s.x+Math.cos(a)*r,s.y+Math.sin(a)*r)){ bx+=Math.cos(a); by+=Math.sin(a); } } s.yaw=(bx||by)?Math.atan2(bx,by):0; } s.soil=M3.soil(s.x,s.y); }
    if(s.hv!==HV||s.hx!==x){ s.hv=HV; s.hx=x; const q=c*0.42; s.h=s.k==='nav'?0.012*c:(gy(x,y)*2+gy(x-q,y)+gy(x+q,y)+gy(x,y-q)+gy(x,y+q))/6; }
    let sc=c*fade; if(s.pop>0){ s.pop=Math.max(0,s.pop-dt*1.5); sc*=1+Math.sin(s.pop*Math.PI*3)*0.14*s.pop; } const age=NOW-s.born; if(age<0.6) sc*=outBack(clamp(age/0.6,0.02,1));
    const ru=s.dmg>=60||s.st==='ruin', md=MD.get(s.k,s.lv), bd=s.st==='build'; const key=s.k+s.lv+(ru?'r':lo?'l':'o'); const b=batch('b'+key,()=>ru?md.ruin:lo?md.lo:md.ok); const S=s.soil;
    let cut=1; if(bd){ s.cp=(s.cp==null?0:s.cp)+(((s.prog||0)-(s.cp||0))*damp(dt,3)); cut=0.001+s.cp*(md.h+0.01); } else { s.cp=0; }
    b.add(x,s.h,y,sc,s.yaw,0,0,s.ph,0,0,cut,ru?0:(s.dmg||0)/100,S[0],S[1],S[2],s.h+0.02*sc); if(bd||s.rep) batch('scaf',MD.scaffold).add(x,s.h,y,sc,s.yaw,0,0,s.ph,0,0,1,0,1,1,1,s.h+0.02*sc);
    s.sc=sc; if(s.k!=='nav'&&view.z>18) PADS.push(s); }
  const u=mat.uniforms,n=Math.min(24,PADS.length); if(PADS.length>24) PADS.sort((a,b)=>Math.hypot(a.x-view.x,a.y-view.y)-Math.hypot(b.x-view.x,b.y-view.y)); u.nPad.value=n; for(let i=0;i<n;i++){ const s=PADS[i]; u.pads.value[i].set(s.x+s.ox,s.y+s.oy,s.h,c*.60); } }
let emA=0;
function siteEmit(dt){ emA+=dt; if(emA<0.07) return; const st=emA; emA=0; if(view.z<14) return; const c=siteScale(); let bud=26; for(const s of siteList){ if(!s.vis||bud<=0) continue; const ru=s.dmg>=60||s.st==='ruin'; if(s.st==='build') continue; const E=ru?[{t:'fire',x:0,y:.08,z:0,r:1},{t:'fire',x:.25,y:.05,z:-.2,r:.6}]:MD.get(s.k,s.lv).em.concat(s.dmg>=12?[{t:'fire',x:.1,y:.16,z:.05,r:.3+s.dmg/100}]:[]);
    const cs=Math.cos(s.yaw),sn=Math.sin(s.yaw); for(const e of E){ const x=s.x+s.ox+(e.x*cs+e.z*sn)*c,z=s.y+s.oy+(-e.x*sn+e.z*cs)*c,y=s.h+e.y*c; const rate=(e.t==='smoke'?3.2:e.t==='steam'?3:e.t==='flame'?11:9)*(e.r||1); let n=rate*st; n=(n|0)+(Math.random()<n%1?1:0); while(n--){ bud--;
        if(e.t==='smoke') emit(x,y,z,0.07*c,0.17*c,rand(-.03,.03)*c,3.4,0.09*c,0.42*c,0); else if(e.t==='steam') emit(x,y,z,0.05*c,0.16*c,rand(-.03,.03)*c,2.8,0.15*c,0.46*c,6); else if(e.t==='flame') emit(x,y,z,0.04*c,0.24*c,0,0.42,0.12*c,0.03*c,1);
        else { emit(x+rand(-.12,.12)*c,y,z+rand(-.12,.12)*c,0.02*c,0.24*c,0,0.6,0.17*c,0.04*c,1); if(Math.random()<.42) emit(x,y+.1*c,z,0.08*c,0.22*c,rand(-.03,.03)*c,3.6,0.12*c,0.62*c,3); } } } } }
/* ───── راه‌ها و راه‌آهن: نوار سه‌بعدی تیز در هر زوم ───── */
const ROAD={E:null,o:{},dirty:1,rect:null,m:null,lv:null,cap:0}; const RW=[0,0.034,0.05,0.074,0.11,0.11];
function smooth(p){ let a=[]; for(let i=0;i<p.length;i+=2) a.push([p[i],p[i+1]]); let b=[a[0]]; for(let i=1;i<a.length-1;i++){ const u=b[b.length-1],v=a[i],w=a[i+1]; const cr=Math.abs((v[0]-u[0])*(w[1]-u[1])-(v[1]-u[1])*(w[0]-u[0]))/(Math.hypot(w[0]-u[0],w[1]-u[1])||1); if(cr>0.05) b.push(v); } b.push(a[a.length-1]); a=b;
  for(let k=0;k<3;k++){ const c=[a[0]]; for(let i=0;i<a.length-1;i++){ const p0=a[i],p1=a[i+1]; if(i>0) c.push([p0[0]*.78+p1[0]*.22,p0[1]*.78+p1[1]*.22]); if(i<a.length-2) c.push([p0[0]*.22+p1[0]*.78,p0[1]*.22+p1[1]*.78]); } c.push(a[a.length-1]); a=c; } return a; }
function edgeGeo(e){ if(e._g) return e._g; const s=smooth(e.p),pt=[],cum=[0]; let L_=0; for(let i=0;i<s.length;i++){ if(i){ const a=s[i-1],b=s[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(d/0.45)); for(let k=1;k<=n;k++){ pt.push([lerp(a[0],b[0],k/n),lerp(a[1],b[1],k/n)]); L_+=d/n; cum.push(L_); } } else pt.push(s[0]); } let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(const q of pt){ x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1]); } return e._g={pt,cum,L:L_,bb:[x0-.3,y0-.3,x1+.3,y1+.3]}; }
function along(g,s){ const c=g.cum; s=clamp(s,0,g.L); let a=0,b=c.length-1; while(b-a>1){ const m=(a+b)>>1; if(c[m]>s) b=m; else a=m; } const t=(s-c[a])/((c[b]-c[a])||1),p=g.pt[a],q=g.pt[b]; return [lerp(p[0],q[0],t),lerp(p[1],q[1],t),q[0]-p[0],q[1]-p[1]]; }
M3.roads=function(E,o){ ROAD.E=E; ROAD.o=o||{}; ROAD.lv=null; ROAD.dirty=1; };
M3.roadsDirty=()=>{ ROAD.dirty=1; };
const RVS=`attribute vec4 rA; attribute vec4 rB; uniform float zoom,time; varying vec4 vR; varying vec3 vP; varying float vD,vS; varying vec3 vN; 
float wd(float l){ return l<1.?.034*l: l<2.?mix(.034,.05,l-1.): l<3.?mix(.05,.074,l-2.): mix(.074,.11,min(1.,l-3.)); }
void main(){ float sd=rA.x,s=rA.y,l=rA.z,kd=rB.w; float w=wd(l); float mw=max(w,min(1.,l)*(kd>.5?.9:mix(.8+l*.22,1.6+l*.35,smoothstep(8.,30.,zoom)))/zoom)*.5; vec2 nr=rB.xy; vec3 p=position; if(kd>.5){ float rw=max(.034,1.4/zoom)*.5; p.xz+=nr*(mw+rw*1.9+sd*rw); vS=sd*rw; } else { p.xz+=nr*sd*mw*1.12; vS=sd*mw*1.12; }
 vR=vec4(sd,s,l,rB.z); vD=0.; vN=vec3(mw,kd,0.); vP=p; vec4 mv=viewMatrix*vec4(p,1.); vD=-mv.z; mv.xyz*=1.-min(.03,.16/vD); gl_Position=projectionMatrix*mv; }`;
const RFS=`varying vec4 vR; varying vec3 vP,vN; varying float vD,vS; uniform float zoom;
${LIGHT}
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); } float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
void main(){ float sd=abs(vR.x),s=vR.y,l=vR.z,dm=vR.w; float aa=fwidth(vR.x)*.8; vec3 c; float a; float px=zoom;
 if(vN.y>.5){ if(l<4.02) discard; c=vec3(.42,.37,.33); a=smoothstep(1.,1.-aa*2.,sd)*.95; float f=smoothstep(28.,70.,px); float sl=step(.5,fract(s*62.)); c=mix(c,mix(vec3(.50,.45,.40),vec3(.33,.24,.18),sl),f); float rl=smoothstep(.10+aa,.10,abs(sd-.52)); c=mix(c,vec3(.80,.83,.86),rl*mix(.6,1.,f)); if(fract(s*.0)>1.) discard; }
 else { float d=sd*1.12; float core=smoothstep(1.+aa,1.-aa,d); float n=vn(vP.xz*vec2(14.)); vec3 dirt=mix(vec3(.60,.46,.30),vec3(.74,.60,.42),n); vec3 asp=mix(vec3(.30,.31,.33),vec3(.38,.385,.40),n); asp=mix(vec3(.46,.42,.37),asp,smoothstep(8.,28.,px)); if(l>=3.5) asp*=.92; float k=smoothstep(1.2,1.8,l); c=mix(dirt,asp,k); a=mix(core*.85*(.75+.35*n),core,k);
  float m=smoothstep(14.,40.,px*vN.x*2.); vec3 wh=vec3(.95,.94,.88); if(l>=1.8){ float ln; if(l<3.5) ln=smoothstep(.045+aa,.045,sd)*step(.5,fract(s*9.)); else { ln=smoothstep(.028+aa,.028,abs(sd-.46))*step(.5,fract(s*8.)); } float ed=smoothstep(.03+aa,.03,abs(sd-.84))*step(2.6,l); c=mix(c,wh,max(ln,ed)*m*.9); }
  if(l>=3.5){ float md=smoothstep(.10+aa,.10,sd); c=mix(c,vec3(.42,.52,.28)*(.8+.4*n),md*smoothstep(3.5,3.9,l)*m); }
  float sh=smoothstep(1.12,1.,d); a=max(a,sh*.30*k); if(core<.5) c=mix(vec3(.20,.17,.13),c,core); }
 if(dm>0.){ float b=smoothstep(.62-dm*.45,.70-dm*.45,vn(vP.xz*3.1)*.65+vn(vP.xz*11.)*.35); c=mix(c,vec3(.10,.08,.07),b*.9); }
 a*=min(1.,l*1.5); if(a<.02) discard; c=lit(c,vec3(0.,1.,0.),1.); c+=vec3(1.,.72,.35)*night*step(2.5,l)*smoothstep(.55,1.,sin(s*21.))*smoothstep(.35,1.,sd)*1.1; c+=boomL(c,vP); c=haze(c,vD); gl_FragColor=vec4(c,a); }`;
function roadLevels(dt){ const o=ROAD.o; if(!ROAD.E||!o.level) return; if(!ROAD.lv){ ROAD.lv=new Map(); } let ch=false; ROAD.tk=(ROAD.tk||0)+dt; if(ROAD.tk<0.05) return; const d=ROAD.tk; ROAD.tk=0; if(!ROAD.vis) return;
  for(const i of ROAD.vis){ const w=o.level(i)||0; let c=ROAD.lv.get(i); if(c==null){ ROAD.lv.set(i,w); ch=true; continue; } if(c!==w){ const s=d/1.5; c=Math.abs(w-c)<s?w:c+Math.sign(w-c)*s; ROAD.lv.set(i,c); ch=true; } const q=o.dmg?o.dmg(i)||0:0; const D=ROAD.dm||(ROAD.dm=new Map()); if(D.get(i)!==q){ D.set(i,q); ch=true; } } if(ch) ROAD.dirty=1; }
const ez=t=>{ const f=Math.floor(t),r=t-f; return f+io3(r); };
function buildRoads(){ const z=view.z; if(!ROAD.E) return; if(z<4.2){ if(ROAD.m) ROAD.m.visible=false; ROAD.rect=null; return; } if(ROAD.sb!==(z<8?0:z<18?1:2)) ROAD.dirty=1; if(!ROAD.dirty&&ROAD.rect&&contains(ROAD.rect,FP)&&(ROAD.rect[2]-ROAD.rect[0])<(FP[2]-FP[0])*4) { ROAD.m.visible=true; return; }
  const w=FP[2]-FP[0],h=FP[3]-FP[1]; const moved=!ROAD.rect||!contains(ROAD.rect,FP)||(ROAD.rect[2]-ROAD.rect[0])>=w*4; if(moved) ROAD.rect=[FP[0]-w*.35,FP[1]-h*.35,FP[2]+w*.35,FP[3]+h*.35]; const rc=ROAD.rect; ROAD.dirty=0; const sb=z<8?0:z<18?1:2; ROAD.sb=sb;
  const vis=new Set(),pos=[],A=[],B=[],ix=[]; ROAD.act=[]; const lvo=i=>{ let v=ROAD.lv&&ROAD.lv.get(i); return v==null?(ROAD.o.level?ROAD.o.level(i)||0:0):ez(v); }; const dmo=i=>(ROAD.o.dmg?(ROAD.o.dmg(i)||0)/100:0);
  for(const e of ROAD.E){ if(e.bb0==null){ let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9; for(let i=0;i<e.p.length;i+=2){ x0=Math.min(x0,e.p[i]);x1=Math.max(x1,e.p[i]);y0=Math.min(y0,e.p[i+1]);y1=Math.max(y1,e.p[i+1]); } e.bb0=[x0,y0,x1,y1]; } const b=e.bb0; if(b[2]<rc[0]||b[0]>rc[2]||b[3]<rc[1]||b[1]>rc[3]) continue; vis.add(e.a); vis.add(e.b);
    const la=lvo(e.a),lb=lvo(e.b); if(la<.02&&lb<.02) continue; const stp=z<8?5:z<18?2:1; const da=dmo(e.a),db=dmo(e.b); const g=edgeGeo(e); ROAD.act.push({e,g,la,lb}); const n=g.pt.length;
    if(g.hv!==HV){ g.hv=HV; g.h=g.pt.map(q=>gy(q[0],q[1])); for(let i=0;i<n;i++) g.h[i]=Math.max(g.h[i],((g.h[i-1]??g.h[i])+(g.h[i+1]??g.h[i]))/2); }
    for(let kd=0;kd<2;kd++){ if(kd&&Math.max(la,lb)<=4.02) continue; let v0=pos.length/3,vn=0; for(let i=0;i<n;i++){ if(i%stp&&i!==n-1) continue; const p=g.pt[i],a=g.pt[Math.max(0,i-1)],c=g.pt[Math.min(n-1,i+1)]; let dx=c[0]-a[0],dy=c[1]-a[1]; const d=Math.hypot(dx,dy)||1; dx/=d;dy/=d; const s=g.cum[i],u=s/g.L; const m=sstep(.42,.58,u); let l=la*(1-m)+lb*m; if(la<1&&u<.5) l=Math.min(l,la>u*2?Math.max(1,la):0); if(lb<1&&u>=.5) l=Math.min(l,lb>(1-u)*2?Math.max(1,lb):0); const dm=da*(1-m)+db*m;
        for(const sd of [-1,1]){ pos.push(p[0],g.h[i],p[1]); A.push(sd,s,l,0); B.push(-dy,dx,dm,kd); } if(vn){ const q=v0+vn*2; ix.push(q-2,q-1,q,q-1,q+1,q); } vn++; } } }
  ROAD.vis=vis; const G=new T.BufferGeometry(); G.setAttribute('position',new T.Float32BufferAttribute(pos,3)); G.setAttribute('rA',new T.Float32BufferAttribute(A,4)); G.setAttribute('rB',new T.Float32BufferAttribute(B,4)); G.setIndex(ix.length?ix:[0,0,0]);
  if(!ROAD.m){ ROAD.m=new T.Mesh(G,new T.ShaderMaterial({uniforms:{...U,zoom:mat.uniforms.zoom},vertexShader:RVS,fragmentShader:RFS,transparent:true,depthWrite:false,side:T.DoubleSide,...NOBLD})); ROAD.m.frustumCulled=false; ROAD.m.renderOrder=1; scene.add(ROAD.m); } else { ROAD.m.geometry.dispose(); ROAD.m.geometry=G; } ROAD.m.visible=pos.length>0; }
/* رفت‌وآمد: خودرو، کامیون و قطار روی راه‌ها */
const CARS=[]; const CCOL=[[.92,.92,.90],[.75,.18,.15],[.20,.42,.62],[.95,.75,.25],[.35,.38,.42],[.85,.55,.30]];
function traffic(dt){ if(view.z<48||!ROAD.act||!ROAD.act.length||quality<1){ CARS.length=0; return; } const act=ROAD.act.filter(a=>{ const b=a.g.bb; return b[2]>FP[0]&&b[0]<FP[2]&&b[3]>FP[1]&&b[1]<FP[3]; }); let want=0; act.forEach(a=>{ want+=Math.min(18,a.g.L*0.22*Math.max(a.la,a.lb)); }); want=Math.min(70,want|0);
  for(let i=CARS.length-1;i>=0;i--){ const c=CARS[i]; if(c.s<0||c.s>c.a.g.L||!act.some(q=>q.g===c.a.g)) CARS.splice(i,1); } let g=0; while(CARS.length<want&&g++<6&&act.length){ const a=act[Math.random()*act.length|0]; const u=Math.random(),lv=u<.5?a.la:a.lb; if(lv<1||(a.la<1||a.lb<1)) continue; const tr=Math.min(a.la,a.lb)>=4.9&&Math.random()<.07; if(tr&&CARS.some(c=>c.tr&&c.a.g===a.g)) continue; CARS.push({a,s:u*a.g.L,d:Math.random()<.5?1:-1,v:tr?0.55:rand(.22,.42),tr,k:Math.random()<.35?'lorry':'car',c:CCOL[Math.random()*6|0],ph:Math.random()}); }
  const S=Math.max(0.62,60/view.z); for(const c of CARS){ c.s+=c.d*c.v*dt*(1+.25*Math.sin(NOW*.7+c.ph*9)); const G=c.a.g; const W_=(l)=>Math.max(RW[Math.min(5,Math.round(l))]||.03,(1.6+l*.35)/view.z)*.5; const lv=c.s<G.L/2?c.a.la:c.a.lb, hw=W_(lv);
      const put=(k,s,col)=>{ if(s<0||s>G.L) return; const p=along(G,s),d=Math.hypot(p[2],p[3])||1; const nx=-p[3]/d,ny=p[2]/d; const off=c.tr?hw+Math.max(.034,1.4/view.z)*.95:hw*.46*(c.d>0?1:-1); const x=p[0]+nx*off,y=p[1]+ny*off; if(!seen(x,y,.2)) return; const h=gy(x,y)+.006; batch('u'+k,()=>MD.unit(k).ok,{cap:64,shadow:false}).add(x,h,y,S*(c.tr?.62:.55),Math.atan2(-p[3]*c.d,p[2]*c.d),0,0,c.ph,0,0,1,0,...col,h); };
      if(c.tr){ for(let i=0;i<6;i++) put(i?'wagon':'train',c.s-c.d*i*S*.62*.145,i?CCOL[i%6]:[.75,.16,.14]); } else put(c.k,c.s,c.c); } }
/* ───── شهرها و درخت‌ها ───── */
const CITY=new Map(); let CT=null;
M3.city=function(id,o){ let c=CITY.get(id); if(!c){ c={id}; CITY.set(id,c); } const k=[o.x,o.y,o.pop,o.inf,o.iran].join(); if(c.key!==k){ Object.assign(c,o); c.key=k; c.L=null; CT=null; } return c; };
M3.removeCity=id=>{ CITY.delete(id); CT=null; };
function cityGen(c){ let s=((c.x*7919+c.y*131)|0)>>>0; const R=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296); const pop=clamp(c.pop==null?.5:c.pop,0,1),rad=0.62+pop*1.05+(c.inf||0)*.05; c.rad=rad; const n=70+pop*230|0,rot=R()*1.5,cs=Math.cos(rot),sn=Math.sin(rot),P=0.115; c.rot=rot; const _z=0,occ=new Set(); const L_=[]; const lim=(a)=>rad*(.72+.2*Math.sin(2*a+s%7)+.14*Math.sin(3*a+s%5)); if(c.iran) L_.push(['masjid',0,0,.10,rot,0,[1,1,1]]);
  const pal=[[.95,.90,.80],[.88,.80,.68],[.98,.96,.92],[.80,.72,.62],[.90,.84,.78],[.78,.80,.82]]; let t=0; while(L_.length<n&&t++<n*7){ const a=R()*6.283,d=Math.pow(R(),.75)*lim(a); let u=Math.round(Math.cos(a)*d/P),v=Math.round(Math.sin(a)*d/P); if(u%5===0||v%4===0) continue; if(c.iran&&Math.abs(u)<3&&Math.abs(v)<3) continue; const key=u+','+v; if(occ.has(key)) continue; const x=(u*cs-v*sn)*P,y=(u*sn+v*cs)*P; if(!M3.isLand(c.x+x,c.y+y)||M3.slopeAt(c.x+x,c.y+y)>.2) continue; occ.add(key); const q=d/rad; const r=R(); const k=q<.36*pop+.08&&r<.5?'towr':q<.72&&r<.72?'block':r<.90?'house':'bush'; const w=k==='bush'?.06:.080+R()*.026; L_.push([k,x,y,w*(k==='towr'?.95:1),rot+(R()<.5?0:Math.PI/2),R(),pal[R()*6|0]]); } c.L=L_; }
function drawCities(){ const z=view.z; if(z<26||quality<0) return; if(!CT||CT.ox!==mat.uniforms.org.value.x||CT.oy!==mat.uniforms.org.value.y||CT.z!==(z>60)||!contains(CT.r,FP)||CT.sv!==SV||CT.hv!==HV||Math.abs(CT.lz-z)>z*.25){ const w=FP[2]-FP[0],h=FP[3]-FP[1]; CT={r:[FP[0]-w*.25,FP[1]-h*.25,FP[2]+w*.25,FP[3]+h*.25],z:z>60,lz:z,sv:SV,hv:HV,A:[]}; const rc=CT.r,sc=siteScale()*.60; const near=siteList.filter(s=>s.x>rc[0]-3&&s.x<rc[2]+3&&s.y>rc[1]-3&&s.y<rc[3]+3);
      for(const c of CITY.values()){ if(c.x<rc[0]-2||c.x>rc[2]+2||c.y<rc[1]-2||c.y>rc[3]+2) continue; if(!c.L) cityGen(c); const nr=near.filter(s=>Math.hypot(s.x-c.x,s.y-c.y)<3); const rp=[]; if(ROAD.act) for(const a of ROAD.act){ const bb=a.g.bb; if(c.x<bb[0]-2||c.x>bb[2]+2||c.y<bb[1]-2||c.y>bb[3]+2) continue; for(let q=0;q<a.g.L;q+=.11){ const p=along(a.g,q); if(Math.hypot(p[0]-c.x,p[1]-c.y)<c.rad*1.2) rp.push(p); } } for(const b of c.L){ const x=c.x+b[1],y=c.y+b[2]; if(nr.some(s=>Math.hypot(s.x+s.tx-x,s.y+s.ty-y)<sc+(b[0]==='masjid'?.1:0))) continue; if(rp.length&&b[0]!=='masjid'&&rp.some(q=>Math.hypot(q[0]-x,q[1]-y)<.095)) continue; CT.A.push([b[0],x,gy(x,y)-.004,y,b[3],b[4],b[5],b[6]]); } CT.A.push(['glow',c.x,gy(c.x,c.y),c.y,c.rad]); } { const A=[...CITY.values()].filter(c=>c.rad).sort((a,b)=>Math.hypot(a.x-view.x,a.y-view.y)-Math.hypot(b.x-view.x,b.y-view.y)); const o=mat.uniforms.org.value; for(let i=0;i<6;i++){ const c=A[i],q=mat.uniforms.cty.value[i]; if(c) q.set(c.x-o.x,c.y-o.y,c.rad,c.rot); else q.z=-1; } CT.ox=o.x; CT.oy=o.y; }
      if(z>38&&quality>0){ const st=z>90?.30:.46; const x0=Math.floor(rc[0]/st),x1=Math.ceil(rc[2]/st),y0=Math.floor(rc[1]/st),y1=Math.ceil(rc[3]/st); let n=0; const cx=view.x,cy=view.y; if((x1-x0)*(y1-y0)<14000) for(let j=y0;j<y1&&n<1100;j++) for(let i=x0;i<x1&&n<1100;i++){ let q=Math.sin(i*127.1+j*311.7)*43758.5; q-=Math.floor(q); let q2=Math.sin(i*269.5+j*183.3)*43758.5; q2-=Math.floor(q2); const x=(i+q)*st,y=(j+q2)*st; const S=M3.soil(x,y); const wet=S[1]-.5*(S[0]+S[2]); const cl=.5+.5*Math.sin(x*1.9+2*Math.sin(y*1.4))*Math.sin(y*2.3+1.7*Math.sin(x*1.1)); if(q*q2>(wet*4.4-.13)*cl*cl) continue; const h=M3.heightAt(x,y); const al=Math.abs(143.24*Math.atan(Math.exp(.8*(Y0-y/RR)))-112.5); if(!M3.isLand(x,y)||h>5000-al*52||M3.slopeAt(x,y)>.42) continue; if(near.some(s=>Math.hypot(s.x+s.tx-x,s.y+s.ty-y)<sc)) continue; const hill=M3.slopeAt(x,y)>.10; n++; CT.A.push([hill||al>38?'tree':'bush',x,h*HSCALE-.004,y,(.055+q*.05)*(z>90?1:1.25),q*6,q2,[.86+.3*q2,.90,.72]]); } } }
  const f=sstep(26,36,z); for(const a of CT.A){ if(a[0]==='glow') continue; if(!seen(a[1],a[3],.2)) continue; const c=a[7]; batch('c'+a[0],()=>MD.city(a[0]).ok,{cap:256,uw:'4.,3.6'}).add(a[1],a[2],a[3],a[4]*f,a[5],0,0,a[6],0,0,1,0,c[0],c[1],c[2],a[2]+.004); }
}
/* ───── یگان‌ها ───── */
const UN=new Map(); const AIR=new Set(['sq','bomb','dr','heli','sf','fighter','drone']),SEA=new Set(['nv','boat','sub','cargo','tanker','ship']);
const dom=k=>AIR.has(k)?'air':SEA.has(k)?'sea':'land'; M3.unitMinZ=3; M3.domain=dom;
const COLS=new Map(); const hexc=h=>{ let c=COLS.get(h); if(!c){ const q=new T.Color(h||'#d6a72c'); c=[q.r,q.g,q.b]; COLS.set(h,c); } return c; };
const angD=(a,b)=>{ let d=(b-a)%(Math.PI*2); if(d>Math.PI) d-=Math.PI*2; if(d<-Math.PI) d+=Math.PI*2; return d; };
const yawOf=(dx,dy)=>Math.atan2(-dy,dx);
M3.unit=function(id,o){ let u=UN.get(id); const nw=!u; if(nw){ u={id,k:'inf',n:1,side:'#d6a72c',yaw:Math.random()*6.28,vis:0,vt:1,ox:0,oy:0,tx:0,ty:0,tr:[],mem:[],sp:1,spd:0,aim:0,rec:0,ph:Math.random(),born:NOW,moving:0,fn:1,at:0}; UN.set(id,u); layoutT=0; }
  const ox=u.x,oy=u.y; for(const k in o) if(k!=='x'&&k!=='y') u[k]=o[k]; u.d=dom(u.k);
  if(o.x!=null&&(o.x!==ox||o.y!==oy)){ if(nw||ox==null||Math.hypot(o.x-ox,o.y-oy)>120){ u.x=o.x; u.y=o.y; u.lx=u.x; u.ly=u.y; u.tr=[]; layoutT=0; } else if(!u.path){ u.gx=o.x; u.gy=o.y; u.moving=1; u.lastG=NOW; if(!u.wasM) layoutT=0; u.wasM=1; } } return u; };
M3.units=UN;
M3.removeUnit=id=>{ const u=UN.get(id); if(!u) return; UN.delete(id); if(u.el) u.el.remove(); layoutT=0; };
/* مسیر نرم از نقطه‌ها */
function curve(P){ const g={pt:[],cum:[0],L:0}; let a=P.map(p=>[p[0],p[1]]); for(let k=0;k<2&&a.length>2;k++){ const c=[a[0]]; for(let i=0;i<a.length-1;i++){ const p=a[i],q=a[i+1]; if(i>0) c.push([lerp(p[0],q[0],.25),lerp(p[1],q[1],.25)]); if(i<a.length-2) c.push([lerp(p[0],q[0],.75),lerp(p[1],q[1],.75)]); } c.push(a[a.length-1]); a=c; } for(let i=0;i<a.length;i++){ if(i){ const d=Math.hypot(a[i][0]-a[i-1][0],a[i][1]-a[i-1][1]); if(d<1e-5) continue; g.L+=d; g.cum.push(g.L); } g.pt.push(a[i]); } if(g.pt.length<2){ g.pt.push([g.pt[0][0]+1e-3,g.pt[0][1]]); g.cum=[0,1e-3]; g.L=1e-3; } return g; }
M3.move=function(id,to,o){ const u=UN.get(id); if(!u) return; o=o||{}; let P=Array.isArray(to[0])?to.slice():M3.route([u.x,u.y],to,u.d); P=P.filter((p,i)=>i===0||Math.hypot(p[0]-u.x,p[1]-u.y)>.05); if(!P.length) return; if(Math.hypot(P[0][0]-u.x-u.ox,P[0][1]-u.y-u.oy)>.02) P.unshift([u.x+u.ox,u.y+u.oy]); u.path=curve(P); u.x+=u.ox; u.y+=u.oy; u.ox=u.oy=u.tx=u.ty=0; u.pt=0; u.dur=o.dur||clamp(u.path.L*(u.d==='air'?.10:.55),2.5,14); u.onArrive=o.onArrive; u.moving=1; u.atk=null; layoutT=0; burstDust(u); return u; };
function burstDust(u){ if(u.d!=='land'||view.z<8) return; const c=unitScale(),h=gy(u.x,u.y); for(let i=0;i<9;i++) emit(u.x+rand(-.1,.1)*c,h+.02*c,u.y+rand(-.1,.1)*c,rand(-.2,.2)*c,.08*c,rand(-.2,.2)*c,1.2,.07*c,.30*c,7,rand(0,.2)); }
M3.attack=function(id,to,o){ const u=UN.get(id); if(!u) return; o=o||{}; u.atk={x:to[0],y:to[1],n:o.salvos||5,t:.55,onHit:o.onHit,onEnd:o.onEnd,i:0}; decal(to[0],gy(to[0],to[1]),to[1],0,1.0*unitScale(),.62*unitScale(),1.6,5); };
/* نشانهٔ تعداد */
function badge(u,x,h,y,n,show){ if(!show){ if(u.el&&u.on){ u.el.style.display='none'; u.on=0; } return; } const p=projW(x,h,y); if(!p[2]||p[0]<-40||p[1]<-30||p[0]>W+40||p[1]>H+30){ if(u.el&&u.on){ u.el.style.display='none'; u.on=0; } return; } if(!u.el){ u.el=document.createElement('div'); u.el.className='m3u'; labLayer.appendChild(u.el); }
  const tx=(u.name&&view.z>30?u.name+' ':'')+(n>1?'×'+Math.round(n).toLocaleString('fa-IR'):''); if(u.txt!==tx){ u.txt=tx; u.el.textContent=tx; } if(u.cs!==u.side){ u.cs=u.side; u.el.style.setProperty('--c',u.side); } if(!u.on){ u.el.style.display=''; u.on=1; } u.el.style.transform='translate('+p[0].toFixed(1)+'px,'+(p[1]-Math.max(9,unitScale()*view.z*.13)).toFixed(1)+'px) translate(-50%,-100%)'; u.el.style.opacity=u.vis.toFixed(2); }
/* خوشه‌بندی در زوم کم: یگان‌های هم‌رنگ نزدیک، یکی می‌شوند */
function cluster(){ const A=[...UN.values()].filter(u=>!u.hidden&&seen(u.x,u.y,30/view.z*3)); for(const u of A){ u.vt=1; u.cn=u.n; } const px=view.z<20?40:30; if(view.z<60){ A.sort((a,b)=>(b.moving-a.moving)||(b.n-a.n)); for(let i=0;i<A.length;i++){ const a=A[i]; if(!a.vt) continue; for(let j=i+1;j<A.length;j++){ const b=A[j]; if(!b.vt||b.moving||b.atk||a.side!==b.side||a.d!==b.d) continue; if(Math.hypot(a.x-b.x,a.y-b.y)*view.z<px){ b.vt=0; a.cn+=b.n; } } } } }
const FORM=[[0,0],[-1,-.8],[-1,.8],[-2,-1.6],[-2,1.6],[-2,0]];
function stepUnits(dt){ const c=unitScale(),z=view.z; for(const u of UN.values()){ const px=u.x,py=u.y;
    if(u.path){ u.pt=Math.min(1,u.pt+dt/u.dur); const r=.16,t=u.pt; const vv=x=>sstep(0,r,x)*sstep(0,r*1.25,1-x); u.pi=(u.pi==null||t<=dt/u.dur*1.01)?0:u.pi; u.pi+=vv(t)*dt/u.dur; if(!u.pn){ let q=0; for(let i=0;i<200;i++) q+=vv((i+.5)/200)/200; u.pn=q; } const f=Math.min(1,u.pi/u.pn); const p=along(u.path,f*u.path.L); u.x=p[0]; u.y=p[1]; if(t>=1||f>=1){ const e=u.path.pt[u.path.pt.length-1]; u.x=e[0]; u.y=e[1]; u.path=null; u.moving=0; u.pi=null; layoutT=0; const cb=u.onArrive; u.onArrive=null; if(u.d==='land') burstDust(u); cb&&cb(u); } }
    else if(u.gx!=null){ const k=damp(dt,6); u.x+=(u.gx-u.x)*k; u.y+=(u.gy-u.y)*k; if(NOW-u.lastG>.35){ if(Math.hypot(u.gx-u.x,u.gy-u.y)<.004/ (z/60+.3)){ u.x=u.gx; u.y=u.gy; u.gx=null; u.moving=0; u.wasM=0; layoutT=0; } } }
    const kk=damp(dt,3.5); if(u.moving){ u.tx=u.ty=0; } u.ox+=(u.tx-u.ox)*kk; u.oy+=(u.ty-u.oy)*kk;
    const X=u.x+u.ox,Y=u.y+u.oy; if(u.lx==null){ u.lx=X; u.ly=Y; } const mx=X-u.lx,my=Y-u.ly,md=Math.hypot(mx,my); const sp=md/Math.max(dt,1e-3); const os=u.spd; u.spd+=(sp-u.spd)*damp(dt,8); u.acc=(u.acc||0)+(((u.spd-os)/Math.max(dt,1e-3))/c-(u.acc||0))*damp(dt,6);
    if(md>.004*c){ u.tr.push([X,Y]); if(u.tr.length>90) u.tr.shift(); const ty=yawOf(mx,my); const dy=angD(u.yaw,ty); u.turn=(u.turn||0)+((clamp(dy*4,-1.6,1.6))-(u.turn||0))*damp(dt,4); u.yaw+=dy*damp(dt,u.d==='sea'?2.2:5.5); u.lx=X; u.ly=Y; } else u.turn=(u.turn||0)*(1-damp(dt,3));
    const mv=u.spd>.05*c; u.sp+=((mv?0:1)-u.sp)*damp(dt,mv?3:1.8); u.vis+=((u.vt&&!u.hidden&&z>=M3.unitMinZ?1:0)-u.vis)*damp(dt,7); u.rec*=1-damp(dt,7);
    if(u.vis<.02||!seen(X,Y,c)){ badge(u,0,0,0,0,false); continue; }
    if(u.d==='air') airUnit(u,X,Y,c,dt); else surf(u,X,Y,c,dt,mv); } }
function trailAt(u,back){ let i=u.tr.length-1; if(i<0) return null; let x=u.x+u.ox,y=u.y+u.oy,rem=back; while(i>=0){ const p=u.tr[i],d=Math.hypot(p[0]-x,p[1]-y); if(d>=rem){ const t=rem/(d||1); return [lerp(x,p[0],t),lerp(y,p[1],t)]; } rem-=d; x=p[0]; y=p[1]; i--; } return [x-Math.cos(u.yaw)*rem*.0,y,rem]; }
function surf(u,X,Y,c,dt,mv){ const z=view.z,sea=u.d==='sea',big=sea&&u.k!=='boat'; if(sea) c*=1.45; const n=z<11?1:Math.min(z<26?3:5,Math.max(1,u.n>1?Math.ceil(1+Math.log2(u.n)*1.1):1)); u.fn=n; const col=hexc(u.side); const px=c*z; const lo=px*.3<24; const md=MD.unit(u.k); const key='u'+(MD.UKEYS.includes(u.k)||u.k==='cargo'||u.k==='tanker'?u.k:u.k)+(lo?'l':''); const B=batch(key,()=>lo?md.lo:md.ok,{cap:48}); const gap=(big?.52:.35)*c, side=(big?.34:.20)*c;
  let hot=0; if(u.atk){ const a=u.atk,ty=yawOf(a.x-X,a.y-Y); const d=angD(u.yaw,ty); if(sea){ u.aim+=(d-u.aim)*damp(dt,3); } else { if(!u.moving) u.yaw+=d*damp(dt,1.6); u.aim+=(angD(u.yaw,ty)-u.aim)*damp(dt,5); } a.t-=dt; if(a.t<=0){ if(a.i>=a.n){ const cb=a.onEnd; u.atk=null; cb&&cb(); } else { a.t=rand(.34,.6); hot=1; } } } else u.aim+=(Math.sin(NOW*.4+u.ph*9)*.25-u.aim)*damp(dt,1.2);
  const cs=Math.cos(u.yaw),sn=-Math.sin(u.yaw); let topH=0; const shot=hot?(u.atk.i%n):-1; if(u.kPrev!==n){ u.kPrev=n; }
  for(let i=0;i<n;i++){ const f=FORM[i]; let m=u.mem[i]; const wx=X+(f[0]*gap*.95)*cs-(f[1]*side)*sn, wy=Y+(f[0]*gap*.95)*sn+(f[1]*side)*cs; let tx=wx,ty=wy; if(i&&u.sp<.98){ const q=trailAt(u,gap*(sea?1.1:1)*i*(sea?.9:.86)); if(q&&!q[2]){ const lt=(i%2?1:-1)*side*(sea?.9:.0); const e=u.sp*u.sp; tx=lerp(q[0]-sn*lt,wx,e); ty=lerp(q[1]+cs*lt,wy,e); } }
    if(!m||Math.hypot(m.x-tx,m.y-ty)>5*c){ m=u.mem[i]={x:tx,y:ty,yaw:u.yaw,p:0,r:0,h:0,rc:0,v:0,av:0,ap:0}; } const k=i?damp(dt,mv?7:3.2):1; const nx=lerp(m.x,tx,k),ny=lerp(m.y,ty,k); const dx=nx-m.x,dy=ny-m.y,dd=Math.hypot(dx,dy); m.x=nx; m.y=ny; m.v+=(dd/Math.max(dt,1e-3)-m.v)*damp(dt,8); if(i){ const w=dd>.0025*c?yawOf(dx,dy):u.yaw; m.yaw+=angD(m.yaw,w)*damp(dt,sea?2:5); } else m.yaw=u.yaw;
    /* فنر شیب: عقب‌نشینی هنگام شتاب، سر پایین هنگام ترمز */
    const cy=Math.cos(m.yaw),sy=-Math.sin(m.yaw),e=.13*c; let h,p=0,r=0; if(sea){ h=.004*c+Math.sin(NOW*1.7+i+u.ph*9)*.006*c; p=Math.sin(NOW*1.3+i*2+u.ph*5)*.03+clamp(m.v/c,0,1.2)*.07; r=Math.sin(NOW*1.1+i)*.045-(u.turn||0)*.16; if(M3.isLand(m.x,m.y)) h=gy(m.x,m.y)+.01*c; } else { const hf=gy(m.x+cy*e,m.y+sy*e),hb=gy(m.x-cy*e,m.y-sy*e),hl=gy(m.x-sy*e*.6,m.y+cy*e*.6),hr=gy(m.x+sy*e*.6,m.y-cy*e*.6); h=Math.max((hf+hb)/2,gy(m.x,m.y))+.006*c; p=Math.atan2(hf-hb,2*e)*.9; r=Math.atan2(hr-hl,1.2*e)*-.8; const tg=clamp((u.acc||0)*.055,-.16,.16); m.av+=((tg-m.ap)*70-m.av*9)*dt; m.ap+=m.av*dt; p+=m.ap+m.rc*.10; h+=Math.abs(Math.sin(NOW*17+i*2))*m.v/c*.006*c; }
    m.rc*=1-damp(dt,9); const V=u.vis; const S=c*V*(NOW-u.born<.5?outBack(clamp((NOW-u.born)/.5,.02,1)):1);
    if(shot===i){ fire(u,m,h,c,cy,sy); m.rc=1; }
    B.add(m.x,h,m.y,S,m.yaw,p,r,(u.ph+i*.17)%1,u.aim,m.rc,1,(u.dmg||0)/100,col[0],col[1],col[2],sea?-.004*c:h+.002*c); if(i===0) topH=h;
    /* گرد و خاک، کف، رد */
    if(m.v>.10*c&&V>.5&&z>9){ m.e=(m.e||0)+dt*clamp(m.v/c,0.2,1.5); if(m.e>(sea?.09:.11)){ m.e=0; if(sea){ decal(m.x-cy*.16*c,.004*c,m.y-sy*.16*c,m.yaw,(big?.10:.07)*c,(big?.42:.30)*c,big?2.6:1.8,0); if(Math.random()<.6) for(const q of [1,-1]) emit(m.x+cy*.18*c,.015*c,m.y+sy*.18*c,-sy*q*.12*c,.06*c,cy*q*.12*c,.6,.03*c,.10*c,8); } else { const wet=u.wet; emit(m.x-cy*.13*c+rand(-.03,.03)*c,h+.02*c,m.y-sy*.13*c+rand(-.03,.03)*c,-cy*.10*c,.055*c,-sy*.10*c,1.5,.06*c,.27*c,7); if(z>40&&(m.q=(m.q||0)+1)%2) decal(m.x-cy*.1*c,h,m.y-sy*.1*c,m.yaw,.15*c,.15*c,7,3,1.1); } } } }
  badge(u,X,topH+(big?.30:.24)*c,Y,u.cn||u.n,(u.cn||u.n)>1||(u.name&&z>30)); }
function fire(u,m,h,c,cy,sy){ const a=u.atk; a.i++; const ty=yawOf(a.x-m.x,a.y-m.y),dx=Math.cos(ty),dy=-Math.sin(ty); const L_=u.d==='sea'?.16:.2; const x=m.x+dx*L_*c,y=m.y+dy*L_*c,hh=h+.10*c; emit(x,hh,y,0,0,0,.14,.34*c,.10*c,9); for(let i=0;i<4;i++) emit(x,hh,y,dx*rand(.2,.6)*c,rand(.02,.12)*c,dy*rand(.2,.6)*c,.9,.07*c,.26*c,0); if(u.d==='land') for(let i=0;i<3;i++) emit(m.x+rand(-.12,.12)*c,h,m.y+rand(-.12,.12)*c,rand(-.1,.1)*c,.05*c,rand(-.1,.1)*c,.9,.08*c,.24*c,7);
  const jx=a.x+rand(-.28,.28)*c,jy=a.y+rand(-.28,.28)*c; const last=a.i>=a.n; const R_=(u.k==='msl'||u.k==='nv'&&a.i%2===0); SH.push({k:R_?'rocket':'shell',a:[x,hh,y],b:[jx,gy(jx,jy),jy],t:0,d:clamp(Math.hypot(jx-x,jy-y)*(R_?.10:.055),.35,1.6),arc:Math.hypot(jx-x,jy-y)*(R_?.32:.20),s:R_?.42:1,cb:()=>{ boomAt(jx,jy,last?.62:.36); a.onHit&&a.onHit(a.i,last); }}); }
/* هواگردهای در گشت: دایرهٔ نرم بالای پایگاه */
function airUnit(u,X,Y,c,dt){ const z=view.z,n=z<11?1:Math.min(3,Math.max(1,Math.ceil(u.n/2))); u.fn=n; const col=hexc(u.side),heli=u.k==='heli'||u.k==='sf'; const md=MD.unit(u.k),lo=c*z*.3<22; const B=batch('u'+u.k+(lo?'l':''),()=>lo?md.lo:md.ok,{cap:32}); const mv=u.moving; u.al=(u.al==null?0:u.al)+((mv?1:.8)-(u.al||0))*damp(dt,1.2); const ho=heli?.34:.62; u.an=(u.an||u.ph*6.28)+dt*(heli?.5:.9)*(1-(u.mvb||0)); u.mvb=(u.mvb||0)+((mv?1:0)-(u.mvb||0))*damp(dt,1.6); const rad=(heli?.42:.62)*c*(1-u.mvb);
  let th=0; for(let i=0;i<n;i++){ const a=u.an-i*.5; const ix=X+Math.cos(a)*rad,iy=Y+Math.sin(a)*rad*.9; const cs=Math.cos(u.yaw),sn=-Math.sin(u.yaw); const f=FORM[i]; const x=ix+(f[0]*.26*cs-f[1]*.24*sn)*c*u.mvb,y=iy+(f[0]*.26*sn+f[1]*.24*cs)*c*u.mvb; const cy=yawOf(-Math.sin(a),Math.cos(a)*.9); const yaw=cy+angD(cy,u.yaw)*u.mvb; const g=gy(x,y),h=Math.max(g,gy(X,Y))+ho*u.al*c+Math.sin(NOW*1.6+i)*.014*c; const roll=lerp(-.55,clamp(-(u.turn||0)*.55,-1,1),u.mvb)*(heli?.35:1); const p=heli?-.10-.12*u.mvb:.03; B.add(x,h,y,c*u.vis,yaw,p,roll,u.ph+i*.2,0,0,1,0,col[0],col[1],col[2],g); if(i===0) th=h; if(mv&&!heli&&z>9){ u.e=(u.e||0)+dt; if(u.e>.05){ u.e=0; emit(x-Math.cos(yaw)*.18*c,h,y+Math.sin(yaw)*.18*c,0,0,0,1.5,.025*c,.10*c,5); } } }
  badge(u,X,th+.12*c,Y,u.cn||u.n,(u.cn||u.n)>1||(u.name&&z>30)); }
/* ───── گلوله، موشک، پرواز رزمی ───── */
const SH=[]; const FL=[]; const SO=[];
const bz=(a,b,c,t)=>{ const u=1-t; return a*u*u+2*b*u*t+c*t*t; };
function drawRocket(x,h,y,vx,vh,vy,s,k){ const d=Math.hypot(vx,vy); batch('u'+(k||'rocket'),()=>MD.unit(k||'rocket').ok,{cap:24}).add(x,h,y,s,yawOf(vx,vy),Math.atan2(vh,d),0,0,0,0,1,0,1,1,1,gy(x,y)); }
function stepShells(dt){ const c=unitScale(); for(let i=SH.length-1;i>=0;i--){ const s=SH[i]; s.t+=dt/s.d; if(s.t<0) continue; const t=Math.min(1,s.t),e=s.k==='rocket'?t*t*(1.6-.6*t):t; const P=e=>[lerp(s.a[0],s.b[0],e),lerp(s.a[1],s.b[1],e)+4*e*(1-e)*s.arc,lerp(s.a[2],s.b[2],e)]; const p=P(e),q=P(Math.min(1.02,e+.02)); drawRocket(p[0],p[1],p[2],q[0]-p[0],q[1]-p[1],q[2]-p[2],c*s.s,s.k); if(s.k==='rocket'){ emit(p[0],p[1],p[2],0,0,0,1.3,.05*c,.20*c,5); emit(p[0],p[1],p[2],0,0,0,.12,.12*c,.03*c,1); } if(s.t>=1){ SH.splice(i,1); s.cb&&s.cb(); } } }
/* موشک بالستیک: لرزش و دود پیش از پرتاب، خیز آهستهٔ عمودی، قوس، شیرجهٔ تند */
M3.strike=function(from,to,kind,onHit,icpt){ if(kind==='air') return M3.sortie(from,to,{onHit}); const a=shown(from[0],from[1]),b=shown(to[0],to[1]); const c=siteScale(); const dist=Math.hypot(b[0]-a[0],b[1]-a[1]); FL.push({a,b,h0:gy(a[0],a[1])+.10*c,h1:gy(b[0],b[1]),t:-.55,dur:clamp(1.9+dist*.04,1.9,4.4),arc:Math.max(1.1*c,dist*.40),kind,onHit,icpt,e:0}); if(M3.siteMinZ<=view.z||1){ const h=gy(b[0],b[1]); decal(b[0],h,b[1],0,1.7*c,1.05*c,clamp(2.3+dist*.04,2.3,4.8),5); } };
function flightPos(f,u){ /* خیز عمودی در آغاز، شیرجه در پایان */ const e=u<.5?Math.pow(u*2,1.9)/2:1-Math.pow(2-2*u,1.55)/2; const g=clamp((e-.0),0,1); const y=lerp(f.h0,f.h1,e)+f.arc*(1-Math.pow(Math.abs(2*Math.pow(u,.86)-1),2.3)); return [lerp(f.a[0],f.b[0],g*g*(3-2*g)*.35+g*.65),y,lerp(f.a[1],f.b[1],g*g*(3-2*g)*.35+g*.65)]; }
function stepFlights(dt){ const c=siteScale(); for(let i=FL.length-1;i>=0;i--){ const f=FL[i]; if(f.t<0){ f.t+=dt; f.e+=dt; const h=f.h0; if(f.e>.03){ f.e=0; const q=Math.random()*6.28; emit(f.a[0],h,f.a[1],Math.cos(q)*.55*c,.05*c,Math.sin(q)*.55*c,1.9,.12*c,.55*c,5); emit(f.a[0],h,f.a[1],0,0,0,.2,.30*c,.12*c,1); } drawRocket(f.a[0]+Math.sin(NOW*70)*.004*c,h+.05*c,f.a[1],.02,1,0,c); if(f.t>=0){ f.t=0; shake=Math.max(shake,.25); } continue; }
    const v=.35+.65*Math.min(1,f.t*4); f.t+=dt/f.dur*v; const u=Math.min(1,f.t),p=flightPos(f,u),q=flightPos(f,Math.min(1,u+.006)),q0=flightPos(f,Math.max(0,Math.min(1,u+.006)-.012)); drawRocket(p[0],p[1],p[2],q[0]-q0[0],q[1]-q0[1],q[2]-q0[2],c*1.05); const n=clamp(Math.hypot(p[0]-(f.px||p[0]),p[1]-(f.py||p[1]),p[2]-(f.pz||p[2]))/(.12*c)|0,1,quality>0?6:3); for(let k=0;k<n;k++){ const w=k/n,x=lerp(f.px||p[0],p[0],w),y=lerp(f.py||p[1],p[1],w),z=lerp(f.pz||p[2],p[2],w); emit(x,y,z,rand(-.02,.02)*c,-.01*c,rand(-.02,.02)*c,2.3,.075*c,.34*c,5); } emit(p[0],p[1],p[2],0,0,0,.14,.26*c,.05*c,1); f.px=p[0];f.py=p[1];f.pz=p[2];
    if(f.icpt&&!f.ic&&u>.50){ f.ic=1; let bs=null,bd=30; for(const s of siteList) if(s.k==='ad'&&s.st==='ok'&&s.dmg<60){ const d=Math.hypot(s.x-f.b[0],s.y-f.b[1]); if(d<bd){ bd=d; bs=s; } } const o=bs?[bs.x+bs.ox,bs.y+bs.oy]:[f.b[0]+.8*c,f.b[1]+.5*c]; const tg=flightPos(f,.83); f.io={a:[o[0],gy(o[0],o[1])+.15*c,o[1]],b:tg}; for(let k=0;k<7;k++) emit(o[0],f.io.a[1],o[1],rand(-.3,.3)*c,.04*c,rand(-.3,.3)*c,1.3,.10*c,.4*c,5); }
    if(f.io){ const w=clamp((u-.50)/.33,0,1),e=w*w*(1.7-.7*w),I=f.io,mx=I.a[0],mz=I.a[2],my=I.b[1]*.9; const x=bz(I.a[0],mx,I.b[0],e),y=bz(I.a[1],my,I.b[1],e),z=bz(I.a[2],mz,I.b[2],e),e2=Math.min(1,e+.02); drawRocket(x,y,z,bz(I.a[0],mx,I.b[0],e2)-x,bz(I.a[1],my,I.b[1],e2)-y+1e-4,bz(I.a[2],mz,I.b[2],e2)-z,c*.55); emit(x,y,z,0,0,0,1.2,.045*c,.18*c,5); emit(x,y,z,0,0,0,.1,.14*c,.03*c,1); }
    if(f.icpt&&u>=.83){ FL.splice(i,1); airBurst(p[0],p[1],p[2],c); f.icpt(); continue; } if(u>=1){ FL.splice(i,1); boomAt(f.b[0],f.b[1],1); f.onHit&&f.onHit(); } } }
function airBurst(x,y,z,c){ emit(x,y,z,0,0,0,.22,1.5*c,.5*c,9); for(let i=0;i<34;i++){ const a=Math.random()*6.28,b=Math.random()*3.14,v=rand(.5,1.4)*c; emit(x,y,z,Math.cos(a)*Math.sin(b)*v,Math.cos(b)*v,Math.sin(a)*Math.sin(b)*v,rand(.5,1),.06*c,.02*c,4); } for(let i=0;i<10;i++) emit(x,y,z,rand(-.25,.25)*c,rand(-.1,.2)*c,rand(-.25,.25)*c,1.8,.2*c,.7*c,i%3?2:3); setFlash(x,y,z,c*1.5,.8); shake=Math.min(1,shake+.18); }
function setFlash(x,y,z,r,i){ U.flash.value.set(x,y,z,i); U.camP.value.z=1/(r*r); }
/* انفجار: برق، گوی آتش، ستون دود، ترکش، موج، سوختگی */
function boomAt(x,y,k){ const c=siteScale()*k; const wtr=!M3.isLand(x,y); const h=wtr?0:gy(x,y); if(!seen(x,y,3*c)) return; const q=quality>0?1:.5; setFlash(x,h+.3*c,y,.95*c,1.0); emit(x,h+.18*c,y,0,0,0,.24,2.6*c,.9*c,9); decal(x,h,y,0,.2*c,2.5*c,.75,2); if(!wtr) decal(x,h,y,Math.random()*6,.5*c,.95*c,16,1);
  for(let i=0;i<16*q;i++){ const a=Math.random()*6.28,v=rand(.08,.62); emit(x,h+.08*c,y,Math.cos(a)*v*c,rand(.15,.62)*c,Math.sin(a)*v*c,rand(.85,1.45),.34*c,.92*c,wtr?8:2,rand(0,.06)); } for(let i=0;i<9*q;i++) emit(x,h+.1*c,y,rand(-.10,.10)*c,rand(.3,.85)*c,rand(-.1,.1)*c,rand(2.6,4),.22*c,.95*c,wtr?6:3,rand(.05,.3)); for(let i=0;i<9*q;i++){ const a=i/9*6.28; emit(x,h+.03*c,y,Math.cos(a)*1.25*c,.05*c,Math.sin(a)*1.25*c,1.2,.14*c,.42*c,wtr?8:7); } for(let i=0;i<24*q;i++){ const a=Math.random()*6.28,v=rand(.4,1.5); emit(x,h+.08*c,y,Math.cos(a)*v*c,rand(.6,1.7)*c,Math.sin(a)*v*c,rand(.5,1.1),.055*c,.02*c,4); } shake=Math.min(1,shake+.5*k); }
M3.boom=function(x,y,big){ const p=shown(x,y); boomAt(p[0],p[1],big?1:.55); };
/* پرواز رزمی: دویدن روی باند، اوج، قوس، شیرجه، رها کردن، گردش و بازگشت */
M3.sortie=function(from,to,o){ o=o||{}; const a=shown(from[0],from[1]),b=shown(to[0],to[1]),c=siteScale(); const dx=b[0]-a[0],dy=b[1]-a[1],D=Math.max(.5,Math.hypot(dx,dy)),ux=dx/D,uy=dy/D,sd=Math.random()<.5?1:-1,nx=-uy*sd,ny=ux*sd; const al=(q)=>Math.min(2.2*c,D*.35+.9*c)*q; const off=Math.max(2.2*c,D*.22); const h0=gy(a[0],a[1]),h1=gy(b[0],b[1]); const at=(p,q,h)=>[a[0]+ux*p+nx*q,h,a[1]+uy*p+ny*q];
  const P=[at(-.5*c,0,h0+.06*c),at(.1*c,0,h0+.06*c),at(.9*c,.05*c,h0+.35*c),at(Math.min(D*.35,D-2.2*c>0?D*.35:D*.4)+.2*c,off*.55,h0+al(1)),at(D*.72,off*.5,h1+al(1)),at(D-.5*c,.0,h1+al(.42)),at(D+1.1*c,-.1*c,h1+al(.65)),at(D+2.0*c,-1.1*c,h1+al(1.05)),at(D+.9*c,-2.3*c,h1+al(1.1)),at(D*.5,-off*.8,h0+al(1)),at(.9*c,-.4*c,h0+al(.5)),at(-.6*c,0,h0+.06*c)].map(p=>new T.Vector3(...p)); const cv_=new T.CatmullRomCurve3(P,false,'centripetal'); cv_.arcLengthDivisions=120; const L_=cv_.getLength(); let ta=5/11; { let best=1e9; for(let i=30;i<90;i++){ const u=i/120,p=cv_.getPointAt(u); const d=Math.hypot(p.x-b[0],p.z-b[1])+Math.max(0,.5-u)*0; if(d<best){ best=d; ta=u; } } }
  SO.push({cv:cv_,L:L_,k:o.k||'sq',n:clamp(o.n||2,1,4),c,s:0,v:0,vm:Math.max(2.4*c,L_/ (o.dur||9.5)),col:hexc(o.side||'#d6a72c'),ta:Math.max(.05,ta-.7*c/L_),b,h1,hit:0,o,rl:[]}); };
const _a=new T.Vector3(),_b=new T.Vector3(),_c=new T.Vector3();
function stepSorties(dt){ for(let i=SO.length-1;i>=0;i--){ const s=SO[i],c=s.c; const u0=s.s/s.L; const tv=s.vm*(u0<.06?.25+u0*12:u0>.9?Math.max(.22,(1-u0)*10):1); s.v+=(tv-s.v)*damp(dt,1.8); s.s+=s.v*dt; const lead=s.s; if(lead-(s.n-1)*.5*c>s.L){ SO.splice(i,1); s.o.onEnd&&s.o.onEnd(); continue; } const md=MD.unit(s.k); const B=batch('u'+s.k,()=>md.ok,{cap:32});
    for(let j=0;j<s.n;j++){ const d=lead-j*.42*c; if(d<0||d>s.L) continue; const u=clamp(d/s.L,0,.999); s.cv.getPointAt(u,_a); s.cv.getPointAt(Math.min(1,u+.008),_b); s.cv.getPointAt(Math.min(1,u+.03),_c); const vx=_b.x-_a.x,vy=_b.y-_a.y,vz=_b.z-_a.z,hl=Math.hypot(vx,vz)||1e-6; const yaw=yawOf(vx,vz),y2=yawOf(_c.x-_b.x,_c.z-_b.z); const bk=clamp(angD(yaw,y2)*3.2*(s.k==='bomb'?.6:1),-1.25,1.25); s.rl[j]=(s.rl[j]||0)+(bk-(s.rl[j]||0))*damp(dt,5); const lt=(j%2?1:-1)*(j?1:0)*.30*c*Math.min(1,u*9)*Math.min(1,(1-u)*9); const x=_a.x-vz/hl*lt,z=_a.z+vx/hl*lt; const g=gy(x,z); const y=Math.max(_a.y,g+.05*c); const sc=Math.min(1,(1-u)*30,u*60+.4)*c*1.05; B.add(x,y,z,sc,yaw,Math.atan2(vy,hl)+(u<.09&&u>.03?.10:0),-s.rl[j],j*.3,0,0,1,0,...s.col,g);
      s.e=(s.e||0)+dt; if(u>.05&&u<.95){ const cx=Math.cos(yaw),cz=-Math.sin(yaw); emit(x-cx*.17*c,y,z-cz*.17*c,0,0,0,.10,.10*c,.03*c,1); if(view.z>6){ const o=s.tp&&s.tp[j]||[x,y,z],n=Math.min(5,1+Math.hypot(x-o[0],y-o[1],z-o[2])/(.09*c)|0); for(let q=1;q<=n;q++) emit(lerp(o[0],x,q/n)-cx*.2*c,lerp(o[1],y,q/n),lerp(o[2],z,q/n)-cz*.2*c,0,0,0,1.5,.035*c,.10*c,5); (s.tp||(s.tp=[]))[j]=[x,y,z]; } } else if(u<.05) emit(x,g+.02*c,z,rand(-.1,.1)*c,.03*c,rand(-.1,.1)*c,.9,.06*c,.24*c,7);
      if(!(s.hit&(1<<j))&&u>=s.ta){ s.hit|=1<<j; for(let q=0;q<(s.k==='bomb'?4:2);q++){ const bx=s.b[0]+rand(-.22,.22)*c,by=s.b[1]+rand(-.22,.22)*c,last=j===s.n-1&&q===(s.k==='bomb'?3:1); SH.push({k:'rocket',a:[x,y-.05*c,z],b:[bx,s.h1,by],t:-q*.22,d:.75,arc:0,s:.34,cb:()=>{ boomAt(bx,by,last?.8:.45); if(last) s.o.onHit&&s.o.onHit(); }}); } for(let q=0;q<6;q++) emit(x,y,z,rand(-.6,.6)*c,rand(-.5,.0)*c,rand(-.6,.6)*c,1.1,.09*c,.03*c,4,q*.07); } } } }
/* ───── مسیر‌یابی: دریا روی نقشهٔ خشکی، زمین روی راه‌ها ───── */
let GR=null;
M3.route=function(a,b,d){ if(d==='air') return [a,[lerp(a[0],b[0],.5)-(b[1]-a[1])*.12,lerp(a[1],b[1],.5)+(b[0]-a[0])*.12],b];
  if(d==='land'){ if(ROAD.E){ if(!GR){ GR={P:new Map(),N:new Map()}; const add=(i,x,y)=>{ if(!GR.P.has(i)){ GR.P.set(i,[x,y]); GR.N.set(i,[]); } }; ROAD.E.forEach((e,k)=>{ const p=e.p,n=p.length; add(e.a,p[0],p[1]); add(e.b,p[n-2],p[n-1]); let L_=0; for(let i=2;i<n;i+=2) L_+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]); GR.N.get(e.a).push([e.b,L_,k]); GR.N.get(e.b).push([e.a,L_,k]); }); } const nr=q=>{ let b_=-1,m=1e9; for(const [i,p] of GR.P){ const d_=Math.hypot(p[0]-q[0],p[1]-q[1]); if(d_<m){ m=d_; b_=i; } } return [b_,m]; }; const [s,ds]=nr(a),[t,dt_]=nr(b); const dir=Math.hypot(a[0]-b[0],a[1]-b[1]); if(s!==t&&s>=0&&ds+dt_<dir*.9+2){ const D=new Map([[s,0]]),pv=new Map(),Q=new Set([s]); let g=0; while(Q.size&&g++<900){ let u=-1,m=1e9; for(const q of Q) if(D.get(q)<m){ m=D.get(q); u=q; } Q.delete(u); if(u===t) break; if(m>dir*4+60) break; for(const [v,w,k] of GR.N.get(u)){ const c=m+w; if(c<(D.get(v)??1e9)){ D.set(v,c); pv.set(v,[u,k]); Q.add(v); } } } if(pv.has(t)){ const out=[]; let v=t; while(v!==s){ const [u,k]=pv.get(v),e=ROAD.E[k]; let pt=edgeGeo(e).pt.map(q=>q.slice()); if(e.a===u) pt.reverse(); out.push(...pt); v=u; } out.reverse(); if(ds>.4) out.unshift(a); if(dt_>.4) out.push(b); return out; } } } return [a,b]; }
  /* دریا: A* روی شبکهٔ درشت */ const l=L.w0,st=Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1])/140); const x0=Math.max(0,Math.min(a[0],b[0])-60*st),y0=Math.max(0,Math.min(a[1],b[1])-60*st),nx=Math.min(260,Math.ceil((Math.max(a[0],b[0])+60*st-x0)/st)),ny=Math.min(260,Math.ceil((Math.max(a[1],b[1])+60*st-y0)/st)); const wet=(i,j)=>{ const x=clamp(x0+i*st,0,3999)|0,y=clamp(y0+j*st,0,1986)|0; return l.D[(y*4000+x)*2+1]<60; }; const sn=q=>{ let bi=null,m=1e9; const ci=Math.round((q[0]-x0)/st),cj=Math.round((q[1]-y0)/st); for(let r=0;r<14;r++){ for(let j=-r;j<=r;j++) for(let i=-r;i<=r;i++){ if(Math.max(Math.abs(i),Math.abs(j))!==r) continue; const I=ci+i,J=cj+j; if(I<0||J<0||I>=nx||J>=ny||!wet(I,J)) continue; const d_=i*i+j*j; if(d_<m){ m=d_; bi=[I,J]; } } if(bi) return bi; } return null; }; const s=sn(a),t=sn(b); if(!s||!t) return [a,b]; const G=new Float32Array(nx*ny).fill(1e9),F=new Int32Array(nx*ny).fill(-1); const hp=[]; const push=(f,k)=>{ hp.push([f,k]); let i=hp.length-1; while(i){ const p=(i-1)>>1; if(hp[p][0]<=hp[i][0]) break; [hp[p],hp[i]]=[hp[i],hp[p]]; i=p; } }; const pop=()=>{ const r=hp[0],e=hp.pop(); if(hp.length){ hp[0]=e; let i=0; for(;;){ let c=i*2+1; if(c>=hp.length) break; if(c+1<hp.length&&hp[c+1][0]<hp[c][0]) c++; if(hp[c][0]>=hp[i][0]) break; [hp[c],hp[i]]=[hp[i],hp[c]]; i=c; } } return r; }; const tk=t[1]*nx+t[0]; G[s[1]*nx+s[0]]=0; push(0,s[1]*nx+s[0]); while(hp.length){ const [,k]=pop(); if(k===tk) break; const i=k%nx,j=k/nx|0; for(let q=0;q<8;q++){ const di=[1,-1,0,0,1,1,-1,-1][q],dj=[0,0,1,-1,1,-1,1,-1][q],I=i+di,J=j+dj; if(I<0||J<0||I>=nx||J>=ny||!wet(I,J)) continue; let c=G[k]+(q<4?1:1.414); if(!wet(I+1,J)||!wet(I-1,J)||!wet(I,J+1)||!wet(I,J-1)) c+=1.6; const K_=J*nx+I; if(c<G[K_]){ G[K_]=c; F[K_]=k; push(c+Math.hypot(I-t[0],J-t[1]),K_); } } } if(F[tk]<0&&tk!==s[1]*nx+s[0]) return [a,b]; const out=[]; let k=tk; while(k>=0){ out.push([x0+(k%nx)*st,y0+(k/nx|0)*st]); k=F[k]; } out.reverse(); const o2=[out[0]]; for(let i=3;i<out.length-1;i+=3) o2.push(out[i]); o2.push(out[out.length-1]); return o2; };
/* ───── برچسب‌ها و نوشتهٔ شناور ───── */
const LABS=new Map(),FLOATS=[];
M3.label=function(id,x,y,text,cls,minZ,maxZ){ let l=LABS.get(id); if(!l){ const d=document.createElement('div'); d.className='m3lab '+(cls||''); d.style.display='none'; labLayer.appendChild(d); l={d,on:0}; LABS.set(id,l); } if(l.text!==text){ l.d.textContent=text; l.text=text; } return Object.assign(l,{x,y,minZ:minZ||0,maxZ:maxZ||1e9}); };
M3.unlabel=id=>{ const l=LABS.get(id); if(l){ l.d.remove(); LABS.delete(id); } };
M3.float=function(x,y,text,cls){ const p=shown(x,y); const d=document.createElement('div'); d.className='m3float '+(cls||''); d.textContent=text; labLayer.appendChild(d); FLOATS.push({d,x:p[0],y:p[1],t:0}); };
function updateLabels(dt){ for(const l of LABS.values()){ const v=view.z>=l.minZ&&view.z<l.maxZ&&seen(l.x,l.y,60/view.z); let p; if(v){ p=M3.project(l.x,l.y); } if(!v||!p[2]||p[0]<-80||p[1]<-40||p[0]>W+80||p[1]>H+40){ if(l.on){ l.d.style.display='none'; l.on=0; } continue; } if(!l.on){ l.d.style.display=''; l.on=1; } l.d.style.transform=`translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`; }
  for(let i=FLOATS.length-1;i>=0;i--){ const f=FLOATS[i]; f.t+=dt; const p=M3.project(f.x,f.y),k=f.t/2.6,e=out3(Math.min(1,k*1.6)); f.d.style.transform=`translate(${p[0]}px,${p[1]-30-60*e}px) translate(-50%,-50%) scale(${.6+.4*outBack(Math.min(1,k*5))})`; f.d.style.opacity=k<.7?1:Math.max(0,(1-k)/.3); if(k>=1){ f.d.remove(); FLOATS.splice(i,1); } } }
/* ───── راه‌اندازی ───── */
let nightT=0, idle=0;
M3.night=v=>{ nightT=clamp(v,0,1); };
M3.setQuality=function(q){ quality=clamp(q,0,2); DPR=DPR0*[.62,.8,1][quality]; if(R){ R.setPixelRatio(DPR); M3.resize(); } };
M3.init=async function(o){ el=o.el; M3.drawOverlay=o.drawOverlay; DPR=DPR0=Math.min(window.devicePixelRatio||1,mobile?1.75:2); gridN=mobile?128:170;
  if(!document.getElementById('m3css')){ const s=document.createElement('style'); s.id='m3css'; s.textContent='.m3u{position:absolute;left:0;top:0;white-space:nowrap;font:700 11px/1.5 Vazirmatn,Tahoma,sans-serif;color:#fff;background:rgba(14,20,28,.82);border-radius:9px;padding:0 7px;border-bottom:2px solid var(--c,#d6a72c);direction:rtl;pointer-events:none}'; document.head.appendChild(s); }
  R=M3.R=new T.WebGLRenderer({antialias:!mobile,stencil:true,powerPreference:'high-performance'}); R.outputColorSpace=T.LinearSRGBColorSpace; R.info.autoReset=false; R.setPixelRatio(DPR); cv=R.domElement; cv.className='m3cv'; el.appendChild(cv); labLayer=document.createElement('div'); labLayer.className='m3labs'; el.appendChild(labLayer);
  scene=new T.Scene(); scene.background=new T.Color('#c3d3df'); cam=new T.PerspectiveCamera(FOV,1,.01,1000); const base=BASE=o.base||'map3d/data/';
  const [ih,meta,wh,tix,b1,b2,se]=await Promise.all([loadImg(base+'iran-height.webp'),getJ(base+'iran.json'),loadImg(base+'world-height.webp'),getJ(base+'tiles.json'),loadImg(base+'biome.webp'),loadImg(base+'iran-biome.webp'),loadImg(base+'sea.webp')]);
  PACK=tix; WIN.idx=new Set(Object.keys(tix.t)); WF.idx=new Set(Object.keys(tix.f)); L.ir=fromImg(ih,meta.box,LUTI); L.w0=fromImg(wh,[0,0,4000,1987],LUT); L.w0.img=wh; mkBio(b1,b2);
  for(const Q of [WIN,WF]){ const n=WN*Q.TU*Q.HP; Q.c=document.createElement('canvas'); Q.c.width=Q.c.height=n; Q.g=Q.c.getContext('2d',{willReadFrequently:true}); Q.l=layer([-9,-9,-8,-8],n,n,LUT); Q.l.D=new Uint8Array(n*n*2); Q.l.tex=rgTex(Q.l.D,n,n); Q.l.rt=new T.WebGLRenderTarget(n,n,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter}); }
  normalPass(L.w0); normalPass(L.ir); OV.cv=document.createElement('canvas'); OV.cv.width=OV.cv.height=16; OV.g=OV.cv.getContext('2d'); OV.tex=new T.CanvasTexture(OV.cv); const v4=(...a)=>({value:new T.Vector4(...a)});
  mat=new T.ShaderMaterial({vertexShader:TVS,fragmentShader:TFS,uniforms:{...U,gRect:v4(),gF:{value:new T.Vector2()},org:{value:new T.Vector2()},warp:{value:.5},hW:{value:L.w0.tex},hWin:{value:WIN.l.tex},hWf:{value:WF.l.tex},hIr:{value:L.ir.tex},nW:{value:L.w0.rt.texture},nWin:{value:WIN.l.rt.texture},nWf:{value:WF.l.rt.texture},nIr:{value:L.ir.rt.texture},bio:{value:texImg(b1)},bioI:{value:texImg(b2)},sea:{value:texImg(se)},ov:{value:OV.tex},bWin:v4(-9,-9,-8,-8),bWf:v4(-9,-9,-8,-8),bIr:v4(...meta.box),ovRect:v4(0,0,1,1),onWin:{value:0},onWf:{value:0},zoom:{value:1},tilt:{value:0},ovOn:{value:0},nPad:{value:0},pads:{value:Array.from({length:24},()=>new T.Vector4())},cty:{value:Array.from({length:6},()=>new T.Vector4(0,0,-1,0))}}});
  const g=new T.PlaneGeometry(1,1,gridN,gridN); g.rotateX(-Math.PI/2); g.translate(.5,0,.5); terr=new T.Mesh(g,mat); terr.frustumCulled=false; scene.add(terr);
  PG=new T.BufferGeometry(); PG.setAttribute('position',new T.BufferAttribute(new Float32Array(NP*3),3)); for(const k of ['aP','aV','aS']){ const a=new T.BufferAttribute(new Float32Array(NP*4),4); a.setUsage(T.DynamicDrawUsage); if(k==='aP') a.array.fill(-1e6); if(k==='aV') a.array.fill(1); PG.setAttribute(k,a); PA[k]=a.array; } PM=new T.ShaderMaterial({vertexShader:PVS,fragmentShader:PFS,uniforms:{...U,ps:{value:1}},transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor}); const PP=new T.Points(PG,PM); PP.frustumCulled=false; PP.renderOrder=6; scene.add(PP);
  DG=new T.InstancedBufferGeometry(); { const q=new T.PlaneGeometry(1,1); q.rotateX(-Math.PI/2); DG.setAttribute('position',q.attributes.position); DG.setIndex(q.index); for(const [k,n] of [['dP',4],['dS',4],['dK',2]]){ const a=new T.InstancedBufferAttribute(new Float32Array(ND*n),n); if(k==='dS') for(let i=0;i<ND;i++){ a.array[i*4+2]=-1e6; a.array[i*4+3]=1; } DG.setAttribute(k,a); DA[k]=a.array; } DG.instanceCount=ND; } const DM=new T.Mesh(DG,new T.ShaderMaterial({vertexShader:DVS,fragmentShader:DFS,uniforms:U,...NOBLD,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})); DM.frustumCulled=false; DM.renderOrder=2; scene.add(DM);
  M3.resize(); if(o.quality!=null) M3.setQuality(o.quality); requestAnimationFrame(loop); return M3; };
M3.resize=function(){ W=el.clientWidth||innerWidth; H=el.clientHeight||innerHeight; R.setSize(W,H); cam.aspect=W/H; cam.updateProjectionMatrix(); PM.uniforms.ps.value=H*DPR/(2*Math.tan(FOV*Math.PI/360)); ovDirty=true; gridRect=[0,0,0,0]; };
M3.isBusy=()=>FL.length>0||SO.length>0||SH.length>0;
let FT=16, ftN=0; const ST={}; M3.stats=()=>({...ST,ms:+FT.toFixed(1),quality,sites:SITES.size,units:UN.size,cars:CARS.length}); M3._dbg=()=>({sites:SITES.size,z:view.z,win:[!!WIN.want,WIN.tx,WIN.ty],wf:[!!WF.want,WF.tx,WF.ty],grid:gridRect});
let skip=0;
function loop(now){ requestAnimationFrame(loop); if(!mat) return; idle+=now-(lastT||now)>0?1:0;
  /* وقتی کاربر کاری نمی‌کند و جنگی نیست، روی گوشی نیمی از فریم‌ها کافی است */
  if(mobile&&idle>240&&!M3.isBusy()&&(skip^=1)) return;
  const raw=now-(lastT||now), dt=M3.fixedDt||Math.min(.05,raw/1000); lastT=now; NOW+=dt; U.time.value=NOW;
  if(raw>0&&raw<500){ FT+=(raw-FT)*.04; if(M3.autoQuality!==false&&++ftN>150){ if(FT>36&&quality>0&&!document.hidden){ M3.setQuality(quality-1); ftN=0; } else ftN=100; } }
  U.night.value+=(nightT-U.night.value)*damp(dt,1.1); U.flash.value.w*=1-damp(dt,7); if(U.flash.value.w<.002) U.flash.value.w=0;
  placeCamera(dt); FP=footprint(.02); const fp=footprint(.12); const i8=(a,b)=>[a[0]+(a[2]-a[0])*b,a[1]+(a[3]-a[1])*b,a[2]-(a[2]-a[0])*b,a[3]-(a[3]-a[1])*b];
  if(!contains(gridRect,i8(fp,.08))||(gridRect[2]-gridRect[0])>(fp[2]-fp[0])*1.9){ const cx=(fp[0]+fp[2])/2,cy=(fp[1]+fp[3])/2,hw=(fp[2]-fp[0])*.6,hh=(fp[3]-fp[1])*.6; gridRect=[cx-hw,cy-hh,cx+hw,cy+hh]; const u=mat.uniforms; u.gRect.value.set(...gridRect); u.gF.value.set(view.x,view.y); u.org.value.set(Math.floor(view.x/16)*16,Math.floor(view.y/16)*16); u.warp.value=lerp(1,.42,M3.tiltFor(view.z)/MAXTILT); ovDirty=true; }
  updateWin(WIN,fp,'Win'); updateWin(WF,fp,'Wf'); for(const [Q,k] of [[WIN,'onWin'],[WF,'onWf']]){ const u=mat.uniforms[k]; if(Q.want&&u.value<1) u.value=Math.min(1,u.value+dt*2.5); }
  if(ovDirty){ ovDirty=false; updateOverlay(gridRect); }
  if(NOW>layoutT||Math.abs(Math.log(view.z/(lastLZ||1)))>.06){ layoutT=NOW+.5; lastLZ=view.z; cluster(); layout(); }
  if(Batch.upx) Batch.upx.value=view.z; for(const b of BT.values()) b.n=0;
  if(M3.onFrame) M3.onFrame(dt); roadLevels(dt); buildRoads(); drawSites(dt); drawCities(); traffic(dt); stepUnits(dt); stepShells(dt); stepFlights(dt); stepSorties(dt); siteEmit(dt);
  for(const [k,b] of BT) b.flush(k[0]!=='c'||view.z>70); if(pNew){ flushRing(['aP','aV','aS'].map(k=>[PG.attributes[k],4]),pHead,pNew,NP); pNew=0; } if(dNew){ flushRing([[DG.attributes.dP,4],[DG.attributes.dS,4],[DG.attributes.dK,2]],dHead,dNew,ND); dNew=0; }
  updateLabels(dt); R.info.reset(); R.render(scene,cam); ST.calls=R.info.render.calls; ST.tris=R.info.render.triangles; ST.tex=R.info.memory.textures; }
window.MAP3D=M3;
})();
