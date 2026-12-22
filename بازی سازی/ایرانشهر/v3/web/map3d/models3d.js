/* مدل‌های سه‌بعدی سبک (رنگ رأسی، بی‌بافت) برای ساختمان‌های بازی ایرانشهر
   هر مدل: ردپای حدود ۱×۱، پایه روی y=0. نسخهٔ سالم، ویرانه و قطعه‌های متحرک. */
(function(){
const T = window.THREE;
const C = (h)=>new T.Color(h);
function rnd(seed){ let s=seed>>>0||1; return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296); }

/* هر قطعه: {g:Geometry, c:color, m:Matrix4} → ادغام در یک هندسهٔ غیرشاخص با رنگ رأسی */
function P(){ this.parts=[]; this.em=[]; this.anim=[]; }
P.prototype.add=function(geo,col,x,y,z,ry,rx,rz,sx,sy,sz){
  const m=new T.Matrix4().compose(new T.Vector3(x||0,y||0,z||0), new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0)), new T.Vector3(sx||1,sy||1,sz||1));
  this.parts.push({g:geo,c:C(col),m}); return this; };
P.prototype.box=function(w,h,d,col,x,y,z,ry){ return this.add(BOX,col,x,(y||0)+h/2,z,ry,0,0,w,h,d); };
P.prototype.cyl=function(r,h,col,x,y,z,seg){ return this.add(seg===6?CY6:CY12,col,x,(y||0)+h/2,z,0,0,0,r,h,r); };
P.prototype.cone=function(r,h,col,x,y,z){ return this.add(CONE,col,x,(y||0)+h/2,z,0,0,0,r,h,r); };
P.prototype.sph=function(r,col,x,y,z,sy){ return this.add(SPH,col,x,y,z,0,0,0,r,r*(sy||1),r); };
P.prototype.wedge=function(w,h,d,col,x,y,z,ry){ return this.add(WEDGE,col,x,(y||0)+h/2,z,ry,0,0,w,h,d); };
P.prototype.qhut=function(w,h,l,col,x,y,z,ry){ return this.add(QHUT,col,x,y||0,z,ry,0,0,w,h,l); };
const BOX=new T.BoxGeometry(1,1,1);
const CY6=new T.CylinderGeometry(1,1,1,6), CY12=new T.CylinderGeometry(1,1,1,12);
const CONE=new T.ConeGeometry(1,1,8);
const SPH=new T.SphereGeometry(1,10,6);
const WEDGE=(()=>{ const s=new T.Shape(); s.moveTo(-0.5,-0.5); s.lineTo(0.5,-0.5); s.lineTo(0.5,0.5); s.lineTo(-0.5,-0.5);
  const g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false}); g.translate(0,0,-0.5); return g; })();
const QHUT=(()=>{ const g=new T.CylinderGeometry(0.5,0.5,1,10,1,false,-Math.PI/2,Math.PI); g.rotateX(Math.PI/2); g.scale(1,2,1); return g; })();

function merge(parts, tint){
  let n=0; const geos=parts.map(p=>{ const g=p.g.index? p.g.toNonIndexed():p.g.clone(); g.applyMatrix4(p.m); n+=g.attributes.position.count; return [g,p.c]; });
  const pos=new Float32Array(n*3), col=new Float32Array(n*3); let o=0;
  for(const [g,c] of geos){ const a=g.attributes.position.array; pos.set(a,o*3);
    for(let i=0;i<g.attributes.position.count;i++){ const k=tint?tint(c,i):c; col[(o+i)*3]=k.r; col[(o+i)*3+1]=k.g; col[(o+i)*3+2]=k.b; }
    o+=g.attributes.position.count; g.dispose(); }
  const G=new T.BufferGeometry(); G.setAttribute('position',new T.BufferAttribute(pos,3)); G.setAttribute('color',new T.BufferAttribute(col,3));
  G.computeVertexNormals(); G.computeBoundingSphere(); return G;
}

/* ── رنگ‌ها ── */
const K={ conc:'#b9b4a8', conc2:'#9d988c', yard:'#8d8a80', roofg:'#6f7a6a', roofr:'#a9553e', wall:'#d8cdb4', wall2:'#c9b896',
  brick:'#9b4a35', white:'#ecebe6', steel:'#9aa3a8', dark:'#3b3f42', olive:'#5d6b3c', olive2:'#4b5832', camo:'#7a7a4e', sand:'#c8b27c',
  glass:'#5f8fb0', green:'#239f40', red:'#da0000', yel:'#e0b020', asph:'#3a3c3e', navy:'#4c5a66', rust:'#8a5a3a' };

const B={};
B.civ=()=>{ const p=new P();
  p.box(1.05,0.02,0.95,K.yard,0,0,0);
  for(let h=0;h<2;h++){ const z=-0.2+h*0.42, w=0.62;
    p.box(w,0.16,0.3,K.wall,-0.12,0.02,z);
    for(let k=0;k<5;k++) p.wedge(w/5,0.08,0.3,k%2?K.roofg:K.roofg,-0.12-w/2+w/10+k*w/5,0.18,z,0); }
  p.box(0.28,0.24,0.22,K.wall2,0.34,0.02,-0.22); p.box(0.3,0.02,0.24,K.dark,0.34,0.26,-0.22);
  for(let i=0;i<4;i++) p.cyl(0.05,0.17,i%2?K.white:K.brick,0.36,0.02+i*0.17,0.22,12);
  p.cyl(0.035,0.04,K.dark,0.36,0.70,0.22);
  p.cyl(0.07,0.1,K.steel,0.3,0.28,0.38); p.cyl(0.012,0.28,K.steel,0.3,0.02,0.38);
  [[-0.38,0.43],[-0.25,0.43]].forEach(([x,z])=>{ p.box(0.09,0.05,0.04,K.white,x,0.02,z); p.box(0.04,0.05,0.04,K.red,x+0.06,0.02,z); });
  p.em.push({t:'smoke',x:0.36,y:0.74,z:0.22,r:1});
  return p; };
B.milf=()=>{ const p=new P();
  p.box(1.08,0.02,1.0,'#8a8770',0,0,0);
  for(let i=0;i<3;i++) p.qhut(0.26,0.13,0.55,i===1?K.olive2:K.olive,-0.3+i*0.3,0.02,-0.12);
  p.box(0.5,0.18,0.22,K.camo,0.15,0.02,0.32); p.box(0.52,0.02,0.24,K.olive2,0.15,0.2,0.32);
  for(const s of [-1,1]){ p.box(1.04,0.05,0.012,K.steel,0,0.02,s*0.48); p.box(0.012,0.05,0.96,K.steel,s*0.52,0.02,0); }
  p.box(0.06,0.2,0.06,K.olive2,-0.47,0.02,0.44); p.box(0.1,0.02,0.1,K.dark,-0.47,0.22,0.44);
  // تانک نمایشی
  p.box(0.16,0.05,0.09,K.olive2,-0.28,0.02,0.33); p.box(0.08,0.04,0.07,K.olive,-0.29,0.07,0.33); p.box(0.12,0.012,0.012,K.dark,-0.18,0.09,0.33);
  p.cyl(0.05,0.22,K.dark,0.4,0.02,-0.36,6);
  p.em.push({t:'smoke',x:0.4,y:0.26,z:-0.36,r:0.6});
  return p; };
B.ref=()=>{ const p=new P();
  p.box(1.1,0.02,1.05,K.yard,0,0,0);
  [[-0.32,-0.3],[-0.05,-0.3],[-0.32,-0.02],[-0.05,-0.02]].forEach(([x,z],i)=>{ p.cyl(0.11,0.13,K.white,x,0.02,z,12); p.cyl(0.112,0.01,i%2?K.conc2:K.steel,x,0.15,z,12); });
  [[0.25,-0.32,0.5],[0.38,-0.25,0.42],[0.3,-0.1,0.6]].forEach(([x,z,h])=>{ p.cyl(0.035,h,K.steel,x,0.02,z,12);
    for(let k=1;k<4;k++) p.cyl(0.05,0.01,K.dark,x,0.02+h*k/4,z,12); });
  p.box(0.7,0.025,0.025,K.rust,0.05,0.12,0.2); p.box(0.7,0.025,0.025,K.rust,0.05,0.16,0.24);
  for(let k=0;k<4;k++) p.box(0.015,0.16,0.07,K.dark,-0.25+k*0.2,0.02,0.22);
  p.cyl(0.02,0.62,K.steel,0.42,0.02,0.38,6); p.cyl(0.035,0.02,K.dark,0.42,0.64,0.38,6);
  p.sph(0.08,K.white,-0.35,0.12,0.36,0.6);
  p.em.push({t:'flame',x:0.42,y:0.67,z:0.38,r:1});
  return p; };
B.uni=()=>{ const p=new P();
  p.box(1.0,0.02,0.9,'#93a07c',0,0,0);
  p.box(0.55,0.3,0.26,K.white,-0.12,0.02,-0.18); p.box(0.53,0.24,0.27,K.glass,-0.12,0.05,-0.18);
  p.box(0.26,0.18,0.42,K.wall,0.28,0.02,0.05); p.cyl(0.1,0.08,K.white,0.28,0.2,0.05,12); p.sph(0.1,K.steel,0.28,0.28,0.05,0.9);
  p.cyl(0.015,0.16,K.steel,-0.3,0.02,0.3,6); p.add(SPH,K.white,-0.3,0.2,0.3,0.6,0.6,0,0.1,0.03,0.1);
  for(let i=0;i<5;i++) p.sph(0.05,'#4f7a3a',-0.42+i*0.12,0.06,0.42,1.1);
  return p; };
B.bar=()=>{ const p=new P();
  p.box(1.1,0.02,1.05,'#a89a72',0,0,0);
  for(const s of [-1,1]){ p.box(1.08,0.06,0.025,K.sand,0,0.02,s*0.51); p.box(0.025,0.06,1.0,K.sand,s*0.54,0.02,0); }
  for(let i=0;i<3;i++){ p.box(0.62,0.09,0.12,K.wall2,-0.12,0.02,-0.34+i*0.17); p.wedge(0.62,0.04,0.12,K.olive,-0.12,0.11,-0.34+i*0.17,Math.PI/2); }
  p.box(0.4,0.005,0.34,'#7d755c',-0.08,0.02,0.3);
  p.cyl(0.006,0.32,K.steel,0.3,0.02,0.2,6);
  p.box(0.004,0.03,0.12,K.green,0.3,0.31,0.26); p.box(0.004,0.03,0.12,K.white,0.3,0.28,0.26); p.box(0.004,0.03,0.12,K.red,0.3,0.25,0.26);
  [[-0.52,-0.49],[0.52,-0.49],[-0.52,0.49],[0.52,0.49]].forEach(([x,z])=>{ p.box(0.05,0.16,0.05,K.wall2,x,0.02,z); p.box(0.08,0.02,0.08,K.olive2,x,0.18,z); });
  for(let i=0;i<4;i++){ const x=0.3+(i%2)*0.14, z=-0.3+Math.floor(i/2)*0.14; p.box(0.1,0.035,0.06,K.olive2,x,0.02,z); p.box(0.05,0.025,0.045,K.olive,x,0.055,z); }
  return p; };
B.air=()=>{ const p=new P();
  p.box(1.15,0.015,1.0,'#9c9776',0,0,0);
  p.box(1.12,0.006,0.16,K.asph,0,0.015,-0.25);
  for(let i=0;i<7;i++) p.box(0.06,0.002,0.012,K.white,-0.48+i*0.16,0.022,-0.25);
  p.box(0.9,0.004,0.06,K.asph,0,0.015,-0.06);
  for(let i=0;i<3;i++) p.qhut(0.2,0.1,0.18,K.conc2,-0.32+i*0.26,0.015,0.2);
  p.box(0.06,0.25,0.06,K.wall,0.45,0.015,0.32); p.box(0.1,0.05,0.1,K.glass,0.45,0.26,0.32);
  // جنگنده
  const jx=0.1, jz=-0.25; p.box(0.18,0.02,0.03,K.navy,jx,0.03,jz); p.wedge(0.12,0.012,0.16,K.navy,jx,0.03,jz,Math.PI/2); p.box(0.03,0.05,0.006,K.navy,jx-0.08,0.04,jz);
  return p; };
B.nav=()=>{ const p=new P();
  p.box(1.1,0.02,0.6,K.conc,0,0,-0.2);
  p.box(0.12,0.02,0.6,K.conc2,-0.2,0,0.28); p.box(0.12,0.02,0.6,K.conc2,0.25,0,0.28);
  for(let i=0;i<3;i++) p.box(0.24,0.12,0.16,i%2?K.wall2:K.wall,-0.36+i*0.3,0.02,-0.35);
  // ناو
  p.box(0.08,0.04,0.42,K.navy,0.02,0.0,0.3); p.wedge(0.08,0.04,0.08,K.navy,0.02,0.0,0.55,Math.PI);
  p.box(0.05,0.06,0.12,K.steel,0.02,0.04,0.26); p.cyl(0.008,0.08,K.steel,0.02,0.1,0.26,6);
  // جرثقیل
  p.box(0.025,0.3,0.025,K.yel,0.4,0.02,-0.05); p.box(0.3,0.025,0.025,K.yel,0.3,0.32,-0.05);
  p.cyl(0.07,0.12,K.rust,-0.42,0.02,-0.05,12);
  return p; };
B.msl=()=>{ const p=new P();
  p.box(1.05,0.015,1.0,'#9a8f6b',0,0,0);
  for(let i=0;i<3;i++) p.sph(0.16,'#7f7552',-0.3+i*0.3,0.0,-0.32,0.45);
  for(let i=0;i<3;i++){ const x=-0.3+i*0.3, z=0.15; p.box(0.1,0.045,0.26,K.olive2,x,0.015,z);
    p.add(CY12,K.white,x,0.14,z-0.02,0,-0.95,0,0.022,0.3,0.022); p.add(CONE,K.red,x,0.26,z-0.13,0,-0.95,0,0.022,0.05,0.022); }
  for(let i=0;i<4;i++) p.cyl(0.05,0.012,K.dark,0.38,0.015,-0.4+i*0.22,12);
  return p; };
B.ad=()=>{ const p=new P();
  p.box(0.9,0.015,0.9,'#9a9370',0,0,0);
  p.cyl(0.32,0.05,'#8a835f',0,0.0,0,12); p.cyl(0.26,0.06,'#a09a78',0,0.0,0,12);
  p.box(0.14,0.06,0.2,K.olive2,0.12,0.03,0.05);
  for(let i=0;i<4;i++) p.add(CY6,K.olive,0.08+(i%2)*0.07,0.15,0.0+Math.floor(i/2)*0.07,0,-0.7,0,0.025,0.2,0.025);
  p.box(0.08,0.12,0.08,K.olive2,-0.18,0.03,-0.15); p.cyl(0.012,0.05,K.steel,-0.18,0.15,-0.15,6);
  p.anim.push({t:'radar',x:-0.18,y:0.21,z:-0.15});
  return p; };
const NAMES={civ:'کارخانهٔ اقتصادی',milf:'کارخانهٔ نظامی',ref:'پالایشگاه',uni:'مرکز پژوهش',bar:'پادگان زمینی',air:'پایگاه هوایی',nav:'پایگاه دریایی',msl:'پایگاه موشکی',ad:'پدافند هوایی'};

/* ویرانه: هر قطعه کوتاه، کج و سوخته؛ به‌علاوهٔ آوار */
function ruinParts(p, seed){ const r=rnd(seed); const out=[];
  p.parts.forEach((q,i)=>{ const m=q.m.clone(); const pos=new T.Vector3(), qu=new T.Quaternion(), sc=new T.Vector3(); m.decompose(pos,qu,sc);
    if(sc.y<0.03 && pos.y<0.03){ out.push({g:q.g,c:q.c.clone().multiplyScalar(0.55),m}); return; }
    if(r()<0.25) return;
    const f=0.18+r()*0.45; sc.y*=f; pos.y=pos.y*f*0.8;
    qu.multiply(new T.Quaternion().setFromEuler(new T.Euler((r()-0.5)*0.6,(r()-0.5)*0.4,(r()-0.5)*0.6)));
    pos.x+=(r()-0.5)*0.05; pos.z+=(r()-0.5)*0.05;
    const c=q.c.clone().lerp(C('#2a2522'),0.55+r()*0.25);
    out.push({g:q.g,c,m:new T.Matrix4().compose(pos,qu,sc)}); });
  for(let k=0;k<14;k++){ const s=0.03+r()*0.07; out.push({g:BOX,c:C(r()<0.5?'#4a4038':'#6b6155'),m:new T.Matrix4().compose(new T.Vector3((r()-0.5)*0.9,s*0.3,(r()-0.5)*0.85),new T.Quaternion().setFromEuler(new T.Euler(r(),r()*3,r())),new T.Vector3(s,s*0.6,s*1.2))}); }
  out.push({g:CY12,c:C('#1d1a18'),m:new T.Matrix4().compose(new T.Vector3(0,0.012,0),new T.Quaternion(),new T.Vector3(0.45,0.004,0.42))});
  return out; }

const cache={};
function get(k){ if(cache[k]) return cache[k]; const p=B[k]();
  const ok=merge(p.parts), ruin=merge(ruinParts(p, k.charCodeAt(0)*97+k.length));
  return cache[k]={ok, ruin, em:p.em, anim:p.anim, name:NAMES[k]}; }

/* داربست و جرثقیل برای ساخت */
let SCAF=null;
function scaffold(){ if(SCAF) return SCAF; const p=new P();
  for(let i=0;i<5;i++) for(const s of [-1,1]){ p.box(0.012,0.4,0.012,K.yel,-0.4+i*0.2,0,s*0.38); }
  for(let k=1;k<4;k++){ p.box(0.82,0.01,0.012,K.yel,0,k*0.1,0.38); p.box(0.82,0.01,0.012,K.yel,0,k*0.1,-0.38); }
  p.box(0.03,0.7,0.03,'#e8a91c',0.45,0,0.45); p.box(0.55,0.03,0.03,'#e8a91c',0.25,0.7,0.45); p.box(0.08,0.05,0.06,'#444',0.5,0.66,0.45);
  p.cyl(0.004,0.3,'#222',0.05,0.4,0.45,6);
  SCAF=merge(p.parts); return SCAF; }

window.MODELS3D={get, scaffold, NAMES, KEYS:Object.keys(B)};
})();
