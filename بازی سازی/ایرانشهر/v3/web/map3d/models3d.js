/* ایرانشهر — مدل‌های سه‌بعدی نسخهٔ ۲ (ساختمان‌ها، پادگان‌ها، یگان‌ها، شهر). همه با کد ساخته شده‌اند، بی‌بافت و بی‌فایل بیرونی.
   هر رأس: position، normal، color(rgb + کد جنس) و pv (محور چرخش + نوع پویانمایی). پویانمایی‌ها در شیدر map3d.js اجرا می‌شوند.
   جنس (کد): ۰ مات، ۱ دیوار پنجره‌دار، ۲ چراغ چشمک‌زن، ۳ همیشه روشن، ۴ رنگ کشور/یگان، ۵ فلز، ۶ رنگ خاک همان‌جا، ۷ شیشه، ۸ زنجیر تانک
   پویانمایی: ۰ ثابت، ۱ رادار، ۲ پرچم، ۳ ملخ، ۴ برجک، ۵ لوله با لگد، ۶ جرثقیل، ۷ ملخ محور x، ۸ و ۹ پای راست و چپ، ۱۰ دست
   محور جلو: x+ ، بالا: y+ . ردپای ساختمان حدود ۱٫۱ × ۱٫۱ */
(function(){
const T=window.THREE;
const hex=h=>{ const n=parseInt(h.slice(1),16); return [(n>>16)/255,(n>>8&255)/255,(n&255)/255]; };
const rnd=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const K={wall:'#e6dcc5',wall2:'#d2c2a0',white:'#f2efe6',brick:'#b5573c',terra:'#c4724f',teal:'#2f9aa0',tile:'#23a6b5',glass:'#4f8fae',dark:'#33383d',steel:'#a9b4ba',steel2:'#7f8b93',
  conc:'#c4bfb2',conc2:'#a39e92',asph:'#4a4d50',yard:'#b3aa98',olive:'#74823f',olive2:'#5a6833',olive3:'#8d9a55',sand:'#d9c08a',sand2:'#c2a56c',camo:'#97905a',red:'#d8392f',yel:'#f0b429',orange:'#e87a2d',
  green:'#5d8a45',green2:'#7a9f52',trunk:'#7a5636',navy:'#74858f',navy2:'#56666f',hull:'#8f3a34',flagG:'#1f9d4b',flagW:'#ffffff',flagR:'#d8232a',rust:'#a8623a',lamp:'#ffd98a',wood:'#b98b56'};
const V=T.Vector3, M4=T.Matrix4;
class G{
  constructor(lo){ this.p=[];this.n=[];this.c=[];this.v=[]; this.m=new M4(); this.st=[]; this.k=[0,0,0,0]; this.code=0; this.lo=!!lo; this.em=[]; this.h=0; this.ao=1; }
  push(x,y,z,ry,rx,rz,s){ this.st.push(this.m.clone()); this.m.multiply(new M4().compose(new V(x||0,y||0,z||0),new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,rz||0,'YXZ')),new V(s||1,s||1,s||1))); return this; }
  pop(){ this.m=this.st.pop(); return this; }
  anim(kind,x,y,z){ if(!kind){ this.k=[0,0,0,0]; return this; } const p=new V(x||0,y||0,z||0).applyMatrix4(this.m); this.k=[p.x,p.y,p.z,kind]; return this; }
  mat(c){ this.code=c||0; return this; }
  tri(a,b,c,col,na,nb,nc){ const A=new V(...a).applyMatrix4(this.m),B=new V(...b).applyMatrix4(this.m),C=new V(...c).applyMatrix4(this.m); const f=new V().subVectors(B,A).cross(new V().subVectors(C,A)); if(f.lengthSq()<1e-14) return; f.normalize();
    [[A,na],[B,nb],[C,nc]].forEach(([q,n])=>{ let N=f; if(n) N=new V(...n).transformDirection(this.m); this.p.push(q.x,q.y,q.z); this.n.push(N.x,N.y,N.z); const o=this.ao? 0.70+0.30*Math.min(1,Math.max(0,q.y)/0.13) : 1; this.c.push(Math.min(1,col[0]*o),Math.min(1,col[1]*o),Math.min(1,col[2]*o),this.code/8); this.v.push(...this.k); if(q.y>this.h) this.h=q.y; }); }
  quad(a,b,c,d,col,n){ this.tri(a,b,c,col,...(n?[n[0],n[1],n[2]]:[])); this.tri(a,c,d,col,...(n?[n[0],n[2],n[3]]:[])); }
  /* پوسته میان دو حلقهٔ هم‌تعداد؛ حلقه از بالا پادساعت‌گرد */
  loft(A,B,col,top,smooth,topCode){ const n=A.length; const C=typeof col==='string'?hex(col):col; let cx=0,cz=0; A.concat(B).forEach(q=>{cx+=q[0];cz+=q[2];}); cx/=2*n; cz/=2*n;
    const nr=q=>{ const x=q[0]-cx,z=q[2]-cz,l=Math.hypot(x,z)||1; return [x/l,0.05,z/l]; };
    for(let i=0;i<n;i++){ const j=(i+1)%n; this.quad(A[i],A[j],B[j],B[i],C,smooth?[nr(A[i]),nr(A[j]),nr(B[j]),nr(B[i])]:null); }
    if(top!==false){ const tc=top?hex(top):C; const k=this.code; if(topCode!=null) this.code=topCode; else if(k===1) this.code=0; for(let i=1;i<n-1;i++) this.tri(B[0],B[i],B[i+1],tc); this.code=k; } return this; }
  /* جعبهٔ باریک‌شونده */
  tap(w,h,d,tw,td,col,x,y,z,ry,top,ox){ this.push(x,y,z,ry); ox=ox||0; const r=(a,b,yy,o)=>[[-a/2+o,yy,b/2],[a/2+o,yy,b/2],[a/2+o,yy,-b/2],[-a/2+o,yy,-b/2]]; this.loft(r(w,d,0,0),r(tw,td,h,ox),col,top); return this.pop(); }
  box(w,h,d,col,x,y,z,ry,top){ return this.tap(w,h,d,w,d,col,x,y,z,ry,top); }
  /* جعبه با لبهٔ پخ */
  bev(w,h,d,col,x,y,z,ry,top,b){ b=b||Math.min(w,h,d)*0.16; if(this.lo) return this.box(w,h,d,col,x,y,z,ry,top); this.tap(w,h-b,d,w,d,col,x,y,z,ry,false===1); this.st; return this.tap(w,b,d,w-2*b,d-2*b,top||col,x,(y||0)+h-b,z,ry,top); }
  cyl(rb,rt,h,col,x,y,z,n,top){ n=this.lo?Math.min(6,n||8):(n||10); const r=(R,yy)=>Array.from({length:n},(_,i)=>{ const a=-i/n*Math.PI*2+Math.PI/n; return [Math.cos(a)*R,yy,Math.sin(a)*R]; }); this.push(x,y,z); this.loft(r(rb,0),r(rt,h),col,rt<0.002?false:top,n>6); return this.pop(); }
  /* استوانهٔ خوابیده در راستای x */
  rod(r,L,col,x,y,z,ry,rz,n,r2){ this.push(x,y,z,ry,0,(rz||0)-Math.PI/2); this.cyl(r,r2==null?r:r2,L,col,0,0,0,n||6); return this.pop(); }
  dome(r,hh,col,x,y,z,n,k){ n=this.lo?6:(n||10); k=this.lo?2:(k||3); this.push(x,y,z); const C=hex(col); const pt=(i,j)=>{ const a=-i/n*Math.PI*2,b=j/k*Math.PI/2; return [Math.cos(a)*Math.cos(b)*r,Math.sin(b)*hh,Math.sin(a)*Math.cos(b)*r]; }; const nn=q=>[q[0]/r,q[1]/hh,q[2]/r];
    for(let j=0;j<k;j++) for(let i=0;i<n;i++){ const a=pt(i,j),b=pt(i+1,j),c=pt(i+1,j+1),d=pt(i,j+1); this.quad(a,b,c,d,C,[nn(a),nn(b),nn(c),nn(d)]); } return this.pop(); }
  ball(r,col,x,y,z,n,sy){ sy=sy||1; n=n||8; this.dome(r,r*sy,col,x,y,z,n,3); this.push(x,y,z,0,Math.PI); this.dome(r,r*sy,col,0,0,0,n,2); return this.pop(); }
  /* آشیانهٔ نیم‌گرد در راستای z */
  hut(w,h,l,col,x,y,z,ry,end){ const n=this.lo?4:8; const C=hex(col); this.push(x,y,z,ry); const q=i=>{ const a=i/n*Math.PI; return [Math.cos(a)*w/2,Math.sin(a)*h]; };
    for(let i=0;i<n;i++){ const a=q(i),b=q(i+1); const na=[a[0]*2/w,a[1]/h,0],nb=[b[0]*2/w,b[1]/h,0]; this.quad([a[0],a[1],l/2],[a[0],a[1],-l/2],[b[0],b[1],-l/2],[b[0],b[1],l/2],C,[na,na,nb,nb]); }
    const e=hex(end||col); for(const s of [1,-1]) for(let i=1;i<n;i++){ const a=q(0),b=q(i),c=q(i+1); s>0? this.tri([a[0],a[1],l/2],[b[0],b[1],l/2],[c[0],c[1],l/2],e) : this.tri([a[0],a[1],-l/2],[c[0],c[1],-l/2],[b[0],b[1],-l/2],e); } return this.pop(); }
  /* سقف شیب‌دار */
  roof(w,h,d,col,x,y,z,ry){ this.push(x,y,z,ry); const C=hex(col),a=w/2,b=d/2; this.quad([-a,0,b],[a,0,b],[a,h,0],[-a,h,0],C); this.quad([a,0,-b],[-a,0,-b],[-a,h,0],[a,h,0],C); this.tri([a,0,b],[a,0,-b],[a,h,0],C); this.tri([-a,0,-b],[-a,0,b],[-a,h,0],C); return this.pop(); }
  /* صفحهٔ دورو (بال، دیوارهٔ دم) */
  fin(pts,col,t){ const C=hex(col); const n=pts.length; t=t||0.004; for(let i=1;i<n-1;i++){ this.tri(pts[0],pts[i],pts[i+1],C); const f=q=>[q[0],q[1]-t,q[2]]; this.tri(f(pts[0]),f(pts[i+1]),f(pts[i]),C.map(v=>v*0.7)); } return this; }
  tree(x,z,s,t){ if(this.lo&&(x*37+z*91|0)%2) return this; s=s||1; const g=t%2?K.green:K.green2; if(t%3===0){ this.cyl(0.05*s,0.001,0.17*s,g,x,0.045*s,z,5); this.cyl(0.036*s,0.001,0.12*s,K.green2,x,0.12*s,z,5); } else { this.cyl(0.009*s,0.008*s,0.06*s,K.trunk,x,0,z,4,false); this.dome(0.05*s,0.075*s,g,x,0.05*s,z,6,2); } return this; }
  /* زمین مجموعه: رویهٔ کمی گرد + دامن خاکی هم‌رنگ زمین */
  pad(w,d,col,r){ const a=this.ao; this.ao=0; const R=r||0.16, o=0.13; const ring=(W,D,q,y)=>{ const x=W/2,z=D/2; return [[-x+q,y,z],[x-q,y,z],[x,y,z-q],[x,y,-z+q],[x-q,y,-z],[-x+q,y,-z],[-x,y,-z+q],[-x,y,z-q]]; };
    this.mat(6).loft(ring(w+2*o,d+2*o,R+0.10,-0.05),ring(w+0.05,d+0.05,R,0.012),'#ffffff'); this.mat(0).loft(ring(w,d,R,0.010),ring(w-0.02,d-0.02,R,0.020),col); this.ao=a; return this; }
  fence(w,d,col,h){ h=h||0.045; const x=w/2,z=d/2; for(const s of [1,-1]){ this.box(w,h,0.014,col,0,0.02,s*z); this.box(0.014,h,d,col,s*x,0.02,0); } return this; }
  flag(x,z,h,big,one){ const b=big||1; this.cyl(0.006,0.005,h,K.steel,x,0.02,z,4); this.anim(2,x,0,z); const w=0.17*b,s=0.036*b,y0=0.02+h-3*s; const N=this.lo?1:4; if(one) this.mat(4); (one?[[K.white,0],[K.white,1],[K.white,2]]:[[K.flagR,0],[K.flagW,1],[K.flagG,2]]).forEach(([c,i])=>{ for(let k=0;k<N;k++){ const x0=x+w*k/N,x1=x+w*(k+1)/N; const C=hex(c); this.quad([x0,y0+i*s,z],[x1,y0+i*s,z],[x1,y0+i*s+s,z],[x0,y0+i*s+s,z],C); this.quad([x1,y0+i*s,z],[x0,y0+i*s,z],[x0,y0+i*s+s,z],[x1,y0+i*s+s,z],C); } }); this.mat(0); return this.anim(0); }
  dish(x,y,z,r,kind){ this.cyl(r*0.18,r*0.14,r*0.7,K.steel,x,y,z,6); this.anim(kind||1,x,y,z); this.push(x,y+r*0.75,z,0,0,0.5); const n=this.lo?6:10; const C=hex(K.white),D=hex(K.steel); const q=(i,R,X)=>{ const a=i/n*Math.PI*2; return [X,Math.sin(a)*R,Math.cos(a)*R]; };
    for(let i=0;i<n;i++){ this.tri([0,0,0],q(i,r,r*0.38),q(i+1,r,r*0.38),C); this.tri([0,0,0],q(i+1,r,r*0.38),q(i,r,r*0.38),D); } this.rod(r*0.04,r*0.55,K.dark,0,0,0,0,0,4); this.pop(); return this.anim(0); }
  tower(x,z,h,col){ this.tap(0.075,h,0.075,0.055,0.055,col||K.wall2,x,0.02,z); this.bev(0.105,0.05,0.105,K.dark,x,0.02+h,z); this.mat(7).box(0.108,0.022,0.108,K.glass,x,0.034+h,z); return this.mat(0).cyl(0.075,0.004,0.035,col===K.olive?K.olive2:K.terra,x,0.07+h,z,4); }
  stack(x,z,h,r){ const n=this.lo?2:5; for(let i=0;i<n;i++){ const a=r*(1-0.32*i/n),b=r*(1-0.32*(i+1)/n); this.cyl(a,b,h/n,i%2?K.red:K.white,x,0.02+h*i/n,z,10,i===n-1?K.dark:false); } this.mat(2).box(0.018,0.018,0.018,'#ff4030',x+r*0.6,0.02+h,z); return this.mat(0); }
  fin_(){ return this; }
}
/* ─────────── ساختمان‌ها (هر کدام ۳ سطح) ─────────── */
const B={};
B.civ=(g,l)=>{ g.pad(1.14,1.08,K.yard); g.box(1.02,0.004,0.17,K.asph,0,0.02,0.43);
  const hall=(x,z,w,d,n)=>{ g.box(w,0.05,d,K.brick,x,0.02,z); g.mat(1).box(w,0.12,d,K.wall,x,0.07,z,0,K.conc2); g.mat(0); const s=w/n; for(let i=0;i<n;i++){ const X=x-w/2+s*(i+0.5); g.push(X,0.19,z); const a=s/2,b=d/2,h=0.085; const T_=hex(i%2?K.terra:K.brick);
      g.quad([-a,0,b],[-a,0,-b],[a,h,-b],[a,h,b].slice(),T_); g.pop(); g.push(X,0.19,z); g.quad([-a,0,-b],[-a,0,b],[a,h,b],[a,h,-b],T_); g.mat(7).quad([a,0,b],[a,0,-b],[a,h,-b],[a,h,b],hex(K.glass)); g.mat(0); g.tri([-a,0,b],[a,0,b],[a,h,b],hex(K.wall2)); g.tri([a,0,-b],[-a,0,-b],[a,h,-b],hex(K.wall2)); g.pop(); } };
  hall(-0.17,-0.24,0.62,0.34,4); g.box(0.12,0.09,0.012,K.teal,-0.3,0.02,-0.066); g.box(0.12,0.09,0.012,K.teal,-0.08,0.02,-0.066);
  g.stack(0.33,-0.33,0.6,0.052); g.em.push({t:'smoke',x:0.33,y:0.64,z:-0.33,r:1});
  // کامیون‌ها و پالت
  const tr=(x,z,c,r)=>{ g.push(x,0.026,z,r||0); g.box(0.1,0.055,0.05,c,-0.015,0.012,0); g.bev(0.036,0.045,0.048,K.white,0.06,0.012,0); g.box(0.13,0.014,0.042,K.dark,0,0,0); g.pop(); };
  tr(-0.3,0.4,K.orange); tr(0.12,0.46,K.teal,Math.PI);
  if(l<2){ g.box(0.24,0.1,0.18,K.wall2,0.32,0.02,0.12,0,K.conc); for(let i=0;i<4;i++) g.box(0.05,0.035,0.05,i%2?K.wood:K.orange,-0.44+i*0.07,0.02,0.18); g.tree(0.48,0.28,1,1); g.tree(-0.5,0.3,0.9,2); }
  if(l>=2){ hall(-0.27,0.15,0.4,0.24,3); for(let i=0;i<3;i++){ g.cyl(0.062,0.062,0.2,K.steel,0.19+i*0.135,0.02,0.2,10,K.white); g.mat(5).cyl(0.062,0.02,0.03,K.steel,0.19+i*0.135,0.22,0.2,10); g.mat(0); } g.rod(0.012,0.3,K.yel,0.18,0.2,0.12); }
  if(l>=3){ g.stack(0.46,-0.25,0.5,0.045); g.em.push({t:'smoke',x:0.46,y:0.54,z:-0.25,r:0.8}); g.mat(1).bev(0.19,0.46,0.17,K.white,0.36,0.02,-0.02,0,K.teal); g.mat(0).box(0.06,0.05,0.06,K.steel,0.36,0.48,-0.02); for(let i=0;i<3;i++){ g.push(-0.4+i*0.13,0.2,0.15,0,0,0); g.pop(); }
    g.anim(6,0.02,0,0.33); g.box(0.022,0.36,0.022,K.yel,0.02,0.02,0.33); g.box(0.36,0.02,0.02,K.yel,0.09,0.38,0.33); g.box(0.05,0.04,0.04,K.dark,-0.08,0.36,0.33); g.box(0.004,0.16,0.004,K.dark,0.24,0.22,0.33); g.box(0.05,0.035,0.05,K.orange,0.24,0.19,0.33); g.anim(0); } };
B.milf=(g,l)=>{ g.pad(1.14,1.08,'#a59e82'); g.fence(1.1,1.04,K.steel2);
  const hangar=(x,z,w,d,h)=>{ g.hut(w,h,d,K.olive,x,0.02,z,0,K.olive2); g.box(w*0.62,h*0.62,0.012,K.dark,x,0.02,z+d/2); g.box(w*0.62,0.012,0.016,K.yel,x,0.02+h*0.62,z+d/2); if(!g.lo) for(let i=0;i<3;i++) g.hut(w*1.03,h*1.03,0.018,K.olive2,x,0.02,z-d*0.32+i*d*0.32); };
  hangar(-0.3,-0.2,0.32,0.52,0.21); hangar(0.06,-0.2,0.32,0.52,0.21);
  // خط بیرون آمدن تانک‌ها
  for(let i=0;i<2;i++){ const x=-0.3+i*0.36; g.box(0.13,0.004,0.38,K.asph,x,0.02,0.26); g.push(x,0.024,0.26+(i?0.08:-0.02),-Math.PI/2,0,0,0.62); UNIT.arm(g,1); g.pop(); }
  g.tower(0.47,0.44,0.2,K.olive); g.mat(1).box(0.2,0.12,0.26,K.sand,0.4,0.02,0.1,0,K.olive2); g.mat(0);
  g.stack(0.42,-0.36,0.34,0.042); g.em.push({t:'smoke',x:0.42,y:0.38,z:-0.36,r:0.6});
  if(l>=2){ g.anim(6,0.28,0,-0.02); g.box(0.022,0.3,0.022,K.yel,0.28,0.02,-0.02); g.box(0.28,0.02,0.02,K.yel,0.24,0.32,-0.02); g.box(0.004,0.12,0.004,K.dark,0.12,0.2,-0.02); g.box(0.09,0.02,0.05,K.olive3,0.12,0.18,-0.02); g.anim(0);
    for(let i=0;i<4;i++) g.box(0.06,0.04,0.045,i%2?K.olive2:K.olive3,-0.47,0.02+(i>1?0.04:0),0.2+(i%2)*0.07); }
  if(l>=3){ g.box(0.14,0.1,0.14,K.sand2,0.42,0.02,-0.16); g.dome(0.075,0.085,K.white,0.42,0.12,-0.16); g.tower(-0.48,0.44,0.24,K.olive); g.flag(-0.02,0.46,0.34); g.mat(3).box(0.03,0.012,0.03,K.lamp,-0.3,0.17,0.07); g.box(0.03,0.012,0.03,K.lamp,0.06,0.17,0.07); g.mat(0); } };
B.ref=(g,l)=>{ g.pad(1.14,1.08,'#b8b2a4');
  const tank=(x,z,r,h)=>{ g.cyl(r+0.018,r+0.018,0.02,K.conc2,x,0.02,z,12); g.cyl(r,r,h,K.white,x,0.03,z,12,K.conc); g.cyl(r*1.02,r*1.02,0.014,K.teal,x,0.03+h*0.72,z,12,false); g.mat(5).cyl(r*0.9,0.004,0.025,K.steel,x,0.03+h,z,12); g.mat(0); };
  const col=(x,z,r,h)=>{ g.mat(5).cyl(r,r*0.9,h,K.steel,x,0.02,z,10,K.dark); g.dome(r*0.9,r*0.8,K.steel,x,0.02+h,z); g.mat(0); const n=g.lo?1:3; for(let i=1;i<=n;i++) g.cyl(r*1.55,r*1.55,0.01,K.yel,x,0.02+h*i/(n+1),z,8,K.dark); g.box(0.008,h,0.02,K.yel,x+r*1.25,0.02,z); g.mat(2).box(0.014,0.014,0.014,'#ff4030',x,0.03+h+r*0.8,z); g.mat(0); };
  tank(-0.4,-0.36,0.105,0.14); tank(-0.15,-0.36,0.105,0.14);
  col(0.18,-0.3,0.045,0.5); col(0.32,-0.36,0.036,0.38); col(0.42,-0.24,0.04,0.62);
  // پل لوله
  for(let i=0;i<3;i++) g.rod(0.013,0.86,[K.rust,K.yel,K.steel][i],-0.42,0.13,-0.02+i*0.035); for(let i=0;i<5;i++) g.box(0.012,0.12,0.1,K.steel2,-0.4+i*0.2,0.02,0.015);
  // مشعل
  g.cyl(0.02,0.013,0.62,K.steel2,0.47,0.02,0.44,6); for(let i=0;i<3;i++) g.box(0.006,0.4,0.006,K.steel,0.47+Math.cos(i*2.1)*0.05,0.02,0.44+Math.sin(i*2.1)*0.05); g.em.push({t:'flame',x:0.47,y:0.67,z:0.44,r:1.2});
  if(l<2){ g.mat(1).box(0.2,0.09,0.14,K.wall,-0.36,0.02,0.36,0,K.terra); g.mat(0); g.box(0.12,0.05,0.045,K.steel,0.0,0.03,0.38); }
  if(l>=2){ for(let i=0;i<2;i++){ g.mat(5).ball(0.095,K.white,-0.36+i*0.25,0.15,0.3,10); g.mat(0); for(let k=0;k<4;k++) g.box(0.01,0.1,0.01,K.steel2,-0.36+i*0.25+Math.cos(k*1.57+0.78)*0.075,0.02,0.3+Math.sin(k*1.57+0.78)*0.075); } }
  if(l>=3){ g.mat(5).cyl(0.13,0.075,0.17,K.conc,0.2,0.02,0.32,12,K.dark); g.cyl(0.075,0.095,0.13,K.conc,0.2,0.19,0.32,12,K.dark); g.mat(0); g.em.push({t:'steam',x:0.2,y:0.33,z:0.32,r:1}); col(0.06,-0.16,0.034,0.44); tank(-0.28,-0.15,0.07,0.1); g.stack(-0.5,0.02,0.44,0.034); } };
B.uni=(g,l)=>{ g.pad(1.12,1.06,'#8fae62'); g.box(0.16,0.004,1.0,'#d9cfb8',0.02,0.02,0); g.box(1.0,0.004,0.12,'#d9cfb8',0,0.02,0.2);
  g.mat(1).bev(0.38,0.2,0.26,K.white,-0.27,0.02,-0.24,0,K.teal); g.mat(0);
  g.cyl(0.17,0.17,0.12,K.wall,0.28,0.02,-0.22,12,K.conc); g.mat(5).dome(0.15,0.15,K.steel,0.28,0.14,-0.22,12,4); g.mat(0); g.anim(1,0.28,0.14,-0.22); g.box(0.16,0.035,0.045,K.dark,0.34,0.24,-0.22,0.0); g.anim(0);
  g.dish(-0.38,0.02,0.36,0.1); g.cyl(0.075,0.075,0.012,K.conc,0.02,0.02,0.2,12,'#66b7d6');
  [[-0.5,-0.02,1],[0.48,0.02,2],[0.46,0.42,3],[-0.15,0.44,1],[0.2,0.46,2],[-0.5,-0.44,3],[0.5,-0.44,4]].forEach((t,i)=>g.tree(t[0],t[1],1.1,t[2]));
  if(l>=2){ g.mat(1).box(0.15,0.36,0.15,K.white,-0.12,0.02,-0.3,0,K.teal); g.mat(7).box(0.155,0.05,0.155,K.glass,-0.12,0.3,-0.3); g.mat(1).box(0.24,0.12,0.16,K.wall,0.32,0.02,0.34,0,K.terra); g.mat(0); }
  if(l>=3){ // برج پژوهش با حلقه‌های چرخان
    g.mat(7).cyl(0.075,0.06,0.52,K.glass,-0.33,0.2,-0.24,10,K.white); g.mat(0); g.anim(1,-0.33,0,-0.24); for(let k=0;k<2;k++){ g.push(-0.33,0.8,-0.24,k*1.2,0.9-k*1.8,0); const n=g.lo?8:16; for(let i=0;i<n;i++){ const a=i/n*6.2832; g.box(0.05,0.012,0.012,k?K.orange:K.tile,Math.cos(a)*0.12,-0.006,Math.sin(a)*0.12,-a+Math.PI/2); } g.pop(); } g.mat(3).ball(0.032,K.lamp,-0.33,0.8,-0.24,6); g.mat(0).anim(0); g.dish(0.12,0.02,0.36,0.075); } };
B.bar=(g,l)=>{ g.pad(1.14,1.08,K.sand2); const W=1.08,D=1.02; for(const s of [1,-1]){ g.box(W,0.07,0.03,K.sand,0,0.02,s*D/2); g.box(0.03,0.07,D,K.sand,s*W/2,0.02,0); }
  for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) g.tower(x*W*.478,z*D*.475,0.15,K.conc2);
  g.box(0.2,0.004,D,K.asph,0.14,0.02,0); g.box(0.46,0.004,0.42,'#b39a68',-0.28,0.02,0.22);
  const n=l>=2?4:3; for(let i=0;i<n;i++){ g.mat(1).box(0.5,0.075,0.105,K.wall2,-0.25,0.02,-0.42+i*0.145); g.mat(0).roof(0.53,0.05,0.13,K.olive2,-0.25,0.095,-0.42+i*0.145); }
  g.flag(-0.28,0.22,0.4,1.25);
  // چادرها و خودروها
  for(let i=0;i<(l>=2?4:2);i++) g.roof(0.11,0.075,0.12,i%2?K.olive:K.olive3,0.4,0.02,-0.38+i*0.15,Math.PI/2);
  for(let i=0;i<(l>=2?4:2);i++){ g.push(0.36+(i%2)*0.1-0.02,0.022,0.24+(i>>1)*0.14,Math.PI/2,0,0,0.42); UNIT[i%2?'mech':'arm'](g,1); g.pop(); }
  for(let i=0;i<8&&!g.lo;i++) g.box(0.014,0.034,0.014,K.olive2,-0.44+(i%4)*0.05,0.024,0.34+(i>>2)*0.05);
  if(l>=3){ g.mat(1).bev(0.24,0.18,0.15,K.wall,-0.36,0.02,0.03,0,K.olive2); g.mat(0); g.dish(-0.36,0.2,0.03,0.055); g.cyl(0.085,0.085,0.006,K.conc,-0.06,0.024,0.38,12,K.conc); g.push(-0.06,0.034,0.38,0.6,0,0,0.5); UNIT.heli(g,1); g.pop(); } };
B.air=(g,l)=>{ g.pad(1.2,1.1,'#aeb07e'); g.box(1.16,0.005,0.17,K.asph,0,0.02,-0.3); if(!g.lo){ for(let i=0;i<9;i++) g.box(0.06,0.002,0.012,K.white,-0.48+i*0.12,0.025,-0.3); for(let i=0;i<4;i++){ g.box(0.05,0.002,0.014,K.white,-0.54,0.025,-0.355+i*0.036); } }
  g.box(0.9,0.004,0.07,'#5c5f60',0,0.02,-0.12); g.box(0.86,0.004,0.24,K.conc2,-0.04,0.02,0.05);
  g.mat(3); for(let i=0;i<(g.lo?0:8);i++) for(const s of [-1,1]) g.box(0.01,0.01,0.01,K.lamp,-0.52+i*0.15,0.022,-0.3+s*0.1); g.mat(0);
  const n=l>=2?4:3; for(let i=0;i<n;i++){ g.hut(0.19,0.12,0.2,K.conc,-0.42+i*0.215,0.02,0.3,0,K.conc2); g.box(0.13,0.08,0.01,K.dark,-0.42+i*0.215,0.02,0.2); }
  for(let i=0;i<(l>=2?3:2);i++){ g.push(-0.36+i*0.24,0.034,0.07,Math.PI/2,0,0,0.62); UNIT.sq(g,1); g.pop(); }
  g.push(0.3,0.034,-0.3,Math.PI,0,0,0.62); UNIT.sq(g,1); g.pop();
  g.tap(0.075,0.27,0.075,0.06,0.06,K.white,0.47,0.02,0.32); g.mat(7).tap(0.1,0.055,0.1,0.13,0.13,K.glass,0.47,0.29,0.32,0,K.white); g.mat(2).box(0.014,0.02,0.014,'#ff4030',0.47,0.36,0.32); g.mat(0);
  g.dish(0.47,0.02,0.08,0.08);
  if(l>=2){ g.mat(1).box(0.22,0.08,0.12,K.wall,0.1,0.02,0.47,0,K.teal); g.mat(0); }
  if(l>=3){ g.box(0.12,0.08,0.12,K.conc,-0.46,0.02,0.48); g.dome(0.075,0.09,K.white,-0.46,0.1,0.48); g.box(1.16,0.005,0.1,K.asph,0,0.02,-0.47); g.cyl(0.05,0.05,0.1,K.white,0.33,0.02,0.44,10,K.red); } };
B.nav=(g,l)=>{ // خشکی در z منفی، دریا در z مثبت
  g.push(0,0,-0.24); g.pad(1.14,0.56,'#b4b0a4',0.1); g.pop();
  const q=(x,w,L)=>{ g.box(w,0.05,L,K.conc,x,-0.02,L/2-0.02); g.box(w*0.55,0.004,L,K.asph,x,0.03,L/2-0.02); for(let i=0;i<4&&!g.lo;i++) g.cyl(0.012,0.012,0.06,K.wood,x+w/2,-0.03,0.08+i*L/4.6,5); };
  q(-0.3,0.11,0.6); q(0.22,0.11,0.6);
  for(let i=0;i<3;i++){ g.mat(1).box(0.24,0.12,0.17,i%2?K.wall2:K.wall,-0.4+i*0.3,0.02,-0.38); g.mat(0).roof(0.26,0.06,0.19,i%2?K.terra:K.teal,-0.4+i*0.3,0.14,-0.38); }
  g.push(-0.04,0.0,0.34,-Math.PI/2,0,0,1.0); UNIT.nv(g,1); g.pop();
  g.anim(6,0.36,0,-0.08); g.box(0.03,0.32,0.03,K.yel,0.36,0.02,-0.08); g.box(0.4,0.026,0.026,K.yel,0.28,0.34,-0.08); g.box(0.06,0.05,0.05,K.dark,0.44,0.32,-0.08); g.box(0.005,0.18,0.005,K.dark,0.12,0.16,-0.08); g.box(0.07,0.04,0.045,K.orange,0.12,0.13,-0.08); g.anim(0);
  g.cyl(0.03,0.02,0.22,K.white,0.22,0.03,0.56,8,K.red); g.mat(3).box(0.026,0.026,0.026,K.lamp,0.22,0.25,0.56); g.mat(0);
  for(let i=0;i<5;i++) g.box(0.08,0.04,0.045,[K.orange,K.teal,K.red,K.yel,K.steel][i],-0.12+(i%3)*0.09,0.02+(i>2?0.04:0),-0.16);
  if(l>=2){ g.push(0.4,-0.02,0.28,-Math.PI/2,0,0,0.9); UNIT.sub(g,1); g.pop(); g.cyl(0.08,0.08,0.12,K.white,-0.47,0.02,-0.12,10,K.steel); }
  if(l>=3){ q(-0.52,0.08,0.5); g.push(-0.42,0,0.3,-Math.PI/2,0,0,0.75); UNIT.boat(g,1); g.pop(); g.mat(1).bev(0.12,0.34,0.12,K.white,0.46,0.02,-0.36,0,K.teal); g.mat(0); g.dish(0.46,0.36,-0.36,0.07); g.flag(0.0,-0.1,0.34); } };
B.msl=(g,l)=>{ g.pad(1.14,1.08,'#b0a274'); g.fence(1.1,1.04,K.steel2);
  const silo=(x,z)=>{ g.cyl(0.13,0.115,0.035,K.conc2,x,0.02,z,12,K.conc); g.cyl(0.078,0.078,0.006,K.dark,x,0.055,z,12,'#22262a'); if(!g.lo) for(let i=0;i<8;i++){ const a=i*0.785; g.box(0.024,0.004,0.024,i%2?K.yel:K.dark,x+Math.cos(a)*0.095,0.055,z+Math.sin(a)*0.095,-a); }
    g.push(x-0.1,0.06,z,0,0,0.9); g.box(0.15,0.016,0.13,K.steel2,0.06,0,0); g.pop(); g.cyl(0.026,0.026,0.05,K.white,x,0.03,z,8,false); g.cyl(0.026,0.002,0.055,K.red,x,0.08,z,8); };
  silo(-0.32,-0.3); silo(0.02,-0.3); if(l>=2) silo(0.36,-0.3);
  for(let i=0;i<2;i++){ g.push(-0.26+i*0.4,0.022,0.2,Math.PI/2,0,0,1.0); UNIT.msl(g,1,i?0.95:0.12); g.pop(); }
  // سوله‌های خاک‌پوش
  for(let i=0;i<2;i++){ g.mat(6).hut(0.26,0.12,0.2,'#e8e0d0',-0.42+i*0.3,0.02,0.45); g.mat(0).box(0.1,0.07,0.012,K.dark,-0.42+i*0.3,0.02,0.348); }
  g.mat(1).box(0.18,0.09,0.13,K.sand,0.42,0.02,0.36,0,K.olive2); g.mat(0); g.dish(0.42,0.11,0.36,0.06);
  if(l>=3){ g.cyl(0.1,0.1,0.02,K.conc,0.4,0.02,0.04,12); g.box(0.03,0.52,0.03,K.red,0.49,0.02,0.04); for(let i=0;i<4;i++) g.box(0.07,0.01,0.012,K.red,0.455,0.12+i*0.12,0.04); g.push(0.4,0.04,0.04); MSL(g,0.45,0.042); g.pop(); g.mat(2).box(0.018,0.018,0.018,'#ff4030',0.49,0.54,0.04); g.mat(0); } };
B.ad=(g,l)=>{ g.pad(1.04,1.0,'#a8a276'); const pit=(x,z)=>{ const n=g.lo?6:9; for(let i=0;i<n;i++){ const a=i/n*6.2832+0.35; if(i===n-1) continue; g.mat(6).tap(0.13,0.055,0.055,0.1,0.02,'#d9cfb4',x+Math.cos(a)*0.17,0.015,z+Math.sin(a)*0.17,-a+Math.PI/2); } g.mat(0);
    g.cyl(0.07,0.06,0.03,K.olive2,x,0.02,z,8); g.anim(1.5,x,0,z); g.box(0.1,0.04,0.09,K.olive,x,0.05,z); g.push(x-0.01,0.1,z,0,0,0.75); for(let i=0;i<4;i++){ g.box(0.2,0.04,0.04,K.olive3,0.03,-0.02+(i>>1)*0.046,-0.024+(i%2)*0.048); g.box(0.006,0.026,0.026,K.white,0.133,-0.013+(i>>1)*0.046,-0.024+(i%2)*0.048); } g.pop(); g.anim(0); };
  pit(-0.26,-0.24); pit(0.26,0.26); if(l>=2) pit(-0.28,0.28); if(l>=3) pit(0.3,-0.3);
  // رادار آرایه‌ای چرخان
  const x=l>=3?0.0:0.26,z=l>=3?0.0:-0.24; g.box(0.17,0.045,0.11,K.olive2,x,0.02,z); g.cyl(0.022,0.02,0.14,K.steel2,x,0.065,z,6); g.anim(1,x,0,z); g.push(x,0.2,z,0,0,0.18); g.box(0.022,0.17,0.24,K.olive3,0,0,0); g.box(0.008,0.14,0.21,K.white,0.013,0.014,0); g.pop(); g.anim(0);
  g.box(0.11,0.05,0.06,K.olive,0,0.02,0.44); g.box(0.11,0.05,0.06,K.olive2,-0.44,0.02,0.02); g.mat(2).box(0.014,0.014,0.014,'#ff4030',x,0.38,z); g.mat(0); if(l>=2) g.dish(0.44,0.02,0.0,0.065); };
/* ─────────── پایگاه‌های آمریکا: فرودگاه، بندر، اردوگاه، رادار و آتشبار پاتریوت ─────────── */
const US={sand:'#cdbb93',tan:'#c9b48a',tan2:'#a8946c',gray:'#8f9aa3',gray2:'#6d7982',blue:'#2b4a7d'};
const usflag=(g,x,z,h,b)=>{ b=b||1; g.cyl(0.007,0.005,h,K.steel,x,0.02,z,4); g.anim(2,x,0,z); const w=0.2*b,s=0.0165*b,y0=0.02+h-7*s,N=g.lo?1:4; for(let i=0;i<7;i++) for(let k=0;k<N;k++){ const x0=x+w*k/N,x1=x+w*(k+1)/N,C=hex(i%2?K.white:K.flagR); g.quad([x0,y0+i*s,z],[x1,y0+i*s,z],[x1,y0+i*s+s,z],[x0,y0+i*s+s,z],C); g.quad([x1,y0+i*s,z],[x0,y0+i*s,z],[x0,y0+i*s+s,z],[x1,y0+i*s+s,z],C); }
  const C=hex(US.blue),a=x+w*0.42,y=y0+3*s,t=y0+7*s; for(const q of [0.0015,-0.0015]) q>0?g.quad([x,y,z+q],[a,y,z+q],[a,t,z+q],[x,t,z+q],C):g.quad([a,y,z+q],[x,y,z+q],[x,t,z+q],[a,t,z+q],C); g.anim(0); };
/* دیوار بتنی پیرامون با دروازه */
const twall=(g,W,D,gate)=>{ const n=g.lo?1:9; for(const s of [1,-1]){ for(let i=0;i<n;i++) g.box(W/n*0.94,0.05,0.016,i%2?K.conc:K.conc2,-W/2+W/n*(i+.5),0.02,s*D/2); if(!(gate&&s>0)) for(let i=0;i<n;i++) g.box(0.016,0.05,D/n*0.94,i%2?K.conc2:K.conc,s*W/2,0.02,-D/2+D/n*(i+.5)); } };
const jet=(g,x,z,r,s)=>{ g.push(x,0.034,z,r,0,0,s||0.6); UNIT.sq(g,1); g.pop(); };
const lifter=(g,x,z,r,s)=>{ g.push(x,0.05,z,r,0,0,s||1); g.rod(0.03,0.26,US.gray,-0.14,0.012,0,0,0,8,0.027); g.rod(0.027,0.05,US.gray,0.12,0.012,0,0,-0.12,8,0.006); g.rod(0.027,0.09,US.gray,-0.14,0.012,0,Math.PI,-0.16,8,0.006); g.mat(7).box(0.014,0.012,0.03,K.glass,0.145,0.026,0); g.mat(0); for(const q of [1,-1]){ const w=[[0.05,0.04,q*0.02],[-0.03,0.035,q*0.2],[-0.06,0.035,q*0.2],[-0.04,0.04,q*0.02]]; g.fin(q>0?w:w.slice().reverse(),US.gray2,0.006); for(const e of [0.075,0.135]) g.rod(0.012,0.05,K.dark,-0.02,0.024,q*e,0,0,6); const t=[[-0.2,0.115,0],[-0.235,0.115,q*0.075],[-0.255,0.115,q*0.075],[-0.245,0.115,0]]; g.fin(q>0?t:t.slice().reverse(),US.gray2,0.004); } const v=[[-0.17,0.04,0],[-0.215,0.12,0],[-0.255,0.12,0],[-0.23,0.03,0]]; g.fin(v,US.gray,0); g.fin(v.slice().reverse(),US.gray,0); g.pop(); };
const radome=(g,x,z,r,h)=>{ g.mat(0).cyl(r*0.72,r*0.66,h,K.conc,x,0.02,z,10); g.ball(r,K.white,x,0.02+h+r*0.72,z,g.lo?6:12); };
const barrack=(g,x,z,w,d,c)=>{ g.mat(1).box(w,0.06,d,c||US.tan,x,0.02,z); g.mat(0).roof(w+0.02,0.03,d+0.02,US.tan2,x,0.08,z); };
B.usair=(g,l)=>{ g.pad(1.7,1.3,US.sand,0.12); twall(g,1.64,1.24,1);
  g.box(1.58,0.006,0.17,K.asph,0,0.02,-0.44); if(!g.lo){ for(let i=0;i<13;i++) g.box(0.07,0.002,0.012,K.white,-0.7+i*0.117,0.026,-0.44); for(const s of [1,-1]) for(let i=0;i<5;i++) g.box(0.06,0.002,0.012,K.white,s*0.74,0.026,-0.5+i*0.03); } g.box(1.3,0.005,0.06,'#5c5f60',0,0.02,-0.25); for(const s of [-0.62,0,0.62]) g.box(0.06,0.005,0.2,'#5c5f60',s,0.02,-0.34); g.box(1.24,0.005,0.3,K.conc2,-0.08,0.02,-0.05);
  g.mat(3); for(let i=0;i<(g.lo?0:11);i++) for(const s of [-1,1]) g.box(0.01,0.01,0.01,K.lamp,-0.75+i*0.15,0.022,-0.44+s*0.1); g.mat(0);
  const n=l>=2?4:3; for(let i=0;i<n;i++){ g.hut(0.21,0.13,0.2,US.tan,-0.6+i*0.24,0.02,0.24,0,US.tan2); g.box(0.15,0.09,0.01,K.dark,-0.6+i*0.24,0.02,0.139); }
  for(let i=0;i<(l>=2?5:3);i++) jet(g,-0.62+i*0.17,-0.06,Math.PI/2,0.58); lifter(g,0.36,-0.06,Math.PI/2+0.25,0.98); if(l>=3) lifter(g,-0.35,-0.44,0,1.05);
  g.tap(0.08,0.32,0.08,0.06,0.06,K.white,0.56,0.02,0.2); g.mat(7).tap(0.11,0.06,0.11,0.14,0.14,K.glass,0.56,0.34,0.2,0,K.white); g.mat(2).box(0.014,0.02,0.014,'#ff4030',0.56,0.42,0.2); g.mat(0);
  for(let i=0;i<(l>=2?4:2);i++) barrack(g,-0.6+i*0.23,0.48,0.19,0.1); usflag(g,0.4,0.5,0.42,1.3); radome(g,0.72,0.02,0.08,0.06); g.dish(0.7,0.02,0.42,0.075);
  for(let i=0;i<(l>=2?3:2);i++) g.cyl(0.045,0.045,0.07,K.white,0.36+i*0.1,0.02,0.32,10,K.steel); if(l>=2){ g.push(0.2,0.03,0.24,0.5,0,0,0.62); UNIT.heli(g,1); g.pop(); } };
B.usnav=(g,l)=>{ // خشکی در z منفی، دریا در z مثبت
  g.push(0,0,-0.34); g.pad(1.5,0.66,US.sand,0.1); g.pop(); const q=(x,w,L)=>{ g.box(w,0.05,L,K.conc,x,-0.02,L/2-0.02); g.box(w*0.55,0.004,L,K.asph,x,0.03,L/2-0.02); if(!g.lo) for(let i=0;i<4;i++) g.box(0.03,0.02,0.02,K.yel,x+w/2-0.02,0.03,0.08+i*L/4.6); };
  q(-0.42,0.12,0.86); q(0.3,0.12,0.7);
  // ناو هواپیمابر
  g.push(-0.12,0,0.5,-Math.PI/2,0,0,1.0); { const r=(w,L,y,b)=>[[-L/2,y,w/2],[L/2-b,y,w/2],[L/2,y,w*0.12],[L/2,y,-w*0.12],[L/2-b,y,-w/2],[-L/2,y,-w/2]]; g.loft(r(0.09,0.8,-0.03,0.2),r(0.13,0.86,0.06,0.16),US.gray2,false); g.loft(r(0.24,0.9,0.06,0.2),r(0.25,0.92,0.075,0.2),US.gray2,'#4b5157'); if(!g.lo){ g.push(0,0.0765,0,0.12); for(let i=0;i<8;i++) g.box(0.06,0.001,0.006,K.white,-0.34+i*0.09,0,0.0); g.pop(); } g.mat(1).box(0.12,0.08,0.04,US.gray,-0.06,0.075,0.098); g.mat(7).box(0.1,0.016,0.044,K.glass,-0.05,0.135,0.098); g.mat(0).box(0.012,0.09,0.012,US.gray,-0.06,0.155,0.098); g.anim(1,-0.06,0,0.098); g.box(0.008,0.026,0.06,K.white,-0.06,0.235,0.098); g.anim(0); for(let i=0;i<(l>=2?6:4);i++){ g.push(-0.36+i*0.075,0.088,i%2?0.075:-0.078,i%2?-0.7:0.7,0,0,0.34); UNIT.sq(g,1); g.pop(); } } g.pop();
  g.push(0.47,0,0.3,-Math.PI/2,0,0,1.1); UNIT.nv(g,1); g.pop(); if(l>=2){ g.push(0.62,0,0.38,-Math.PI/2,0,0,0.95); UNIT.nv(g,1); g.pop(); }
  for(let i=0;i<3;i++) barrack(g,-0.5+i*0.3,-0.5,0.24,0.14); g.mat(1).box(0.3,0.13,0.15,K.white,-0.45,0.02,-0.22,0,US.blue); g.mat(0); g.box(0.24,0.1,0.18,US.tan2,0.06,0.02,-0.22); g.roof(0.26,0.05,0.2,US.gray2,0.06,0.12,-0.22);
  usflag(g,-0.18,-0.16,0.44,1.3); radome(g,0.56,-0.46,0.09,0.09); g.anim(6,0.5,0,-0.1); g.box(0.03,0.32,0.03,K.yel,0.5,0.02,-0.1); g.box(0.4,0.026,0.026,K.yel,0.42,0.34,-0.1); g.box(0.06,0.05,0.05,K.dark,0.58,0.32,-0.1); g.anim(0); };
B.uscamp=(g,l)=>{ g.pad(1.4,1.16,US.sand,0.12); twall(g,1.34,1.1,1); g.box(0.16,0.005,1.1,'#a89a78',0.1,0.02,0); g.box(1.34,0.005,0.1,'#a89a78',0,0.02,0.1);
  for(let r=0;r<(l>=2?3:2);r++) for(let i=0;i<4;i++) g.push(-0.56+i*0.14,0.02,-0.42+r*0.16,Math.PI/2).hut(0.11,0.07,0.115,i%2?US.tan:'#d9c9a2',0,0,0,0,US.tan2).pop();
  for(let i=0;i<(l>=2?6:4);i++){ g.push(0.32+(i%2)*0.2,0.022,-0.42+(i>>1)*0.15,0,0,0,0.5); UNIT[i%2?'mech':'arm'](g,1); g.pop(); }
  g.cyl(0.12,0.12,0.006,K.conc,-0.4,0.02,0.34,14,K.conc); g.push(-0.4,0.03,0.34,0.5,0,0,0.72); UNIT.heli(g,1); g.pop(); if(l>=2){ g.cyl(0.1,0.1,0.006,K.conc,-0.12,0.02,0.38,14,K.conc); g.push(-0.12,0.03,0.38,-0.4,0,0,0.66); UNIT.heli(g,1); g.pop(); }
  barrack(g,0.44,0.4,0.28,0.13); usflag(g,0.24,0.26,0.44,1.35); g.dish(0.56,0.02,0.24,0.06); for(const [x,z] of [[-1,-1],[1,-1],[-1,1],[1,1]]) g.tower(x*0.62,z*0.5,0.16,US.tan2); for(let i=0;i<3;i++) g.cyl(0.035,0.035,0.06,K.white,0.34+i*0.08,0.02,0.2-0.02,8,K.steel); };
B.usrad=(g,l)=>{ g.pad(1.16,1.04,US.sand,0.12); twall(g,1.1,0.98,1); radome(g,-0.22,-0.14,0.23,0.1); radome(g,0.3,-0.28,0.11,0.07);
  g.push(0.26,0,0.12); g.box(0.26,0.05,0.12,US.tan2,0,0.02,0); g.anim(1.5,0,0,0); g.push(0.02,0.07,0,0,0,0.35); g.box(0.03,0.2,0.28,US.gray2,0,0,0); g.box(0.008,0.17,0.25,'#dfe6ea',0.018,0.015,0); g.pop(); g.anim(0); g.pop();
  barrack(g,-0.3,0.34,0.3,0.12); barrack(g,0.12,0.38,0.2,0.1); usflag(g,0.4,0.36,0.42,1.25); g.dish(-0.46,0.02,0.16,0.075); g.mat(2).box(0.016,0.016,0.016,'#ff4030',-0.22,0.52,-0.14); g.mat(0); };
/* آتشبار پاتریوت: پرتابگر چهارخانه، رادار تخت، خاکریز */
B.usad=(g,l)=>{ g.pad(0.92,0.84,US.sand,0.12); const L=(x,z,r)=>{ if(!g.lo) for(let i=0;i<8;i++){ if(i===0) continue; const a=i/8*6.2832-r; g.mat(6).tap(0.13,0.05,0.05,0.1,0.02,'#e6d8b4',x+Math.cos(a)*0.17,0.015,z+Math.sin(a)*0.17,-a+Math.PI/2); } g.mat(0); g.push(x,0.02,z,r,0,0,1.15); g.box(0.24,0.03,0.09,US.tan2,-0.02,0.012,0); g.box(0.05,0.06,0.08,US.tan,-0.12,0.03,0); g.push(-0.02,0.07,0,0,0,0.66); for(let i=0;i<4;i++){ g.box(0.2,0.044,0.044,(i&1)^(i>>1)?US.tan:'#d8c79e',0.02,-0.02+(i>>1)*0.048,-0.025+(i%2)*0.05); g.box(0.006,0.03,0.03,K.dark,0.122,-0.013+(i>>1)*0.048,-0.025+(i%2)*0.05); } g.pop(); g.pop(); };
  L(-0.24,-0.2,0.3); L(0.24,-0.2,-0.2); if(l>=2) L(-0.24,0.22,0.6);
  g.push(0.24,0,0.2); g.box(0.2,0.04,0.1,US.tan2,0,0.02,0); g.push(0.03,0.06,0,0,0,0.4); g.box(0.03,0.17,0.17,US.tan,0,0,0); g.mat(5).cyl(0.001,0.001,0.001,K.dark,0,0,0,3); g.mat(0).box(0.008,0.13,0.13,'#e9e4d2',0.018,0.02,0); g.pop(); g.pop(); g.box(0.11,0.06,0.06,US.tan2,0,0.02,0.32); g.mat(2).box(0.014,0.014,0.014,'#ff4030',0,0.085,0.32); g.mat(0); };
/* موشک ایستاده */
function MSL(g,h,r,c){ g.cyl(r,r,h*0.72,c||K.white,0,0,0,8,false); g.cyl(r*1.02,r*1.02,h*0.05,K.dark,0,h*0.5,0,8,false); g.cyl(r,0.002,h*0.28,K.red,0,h*0.72,0,8); for(let i=0;i<4;i++){ g.push(0,0,0,i*Math.PI/2); g.fin([[r,0,0],[r*2.4,0,0],[r,h*0.16,0]],K.dark,0); g.fin([[r,h*0.16,0],[r*2.4,0,0],[r,0,0]],K.dark,0); g.pop(); } }
/* ─────────── یگان‌ها: طول حدود ۰٫۳ ─────────── */
const UNIT={};
const wheels=(g,xs,w,r)=>{ if(g.lo){ g.box(0.24,0.03,w*1.9,K.dark,0,0,0); return; } xs.forEach(x=>{ for(const s of [1,-1]){ g.push(x,r,s*w,0,s*Math.PI/2); g.cyl(r,r,0.022,K.dark,0,-0.011,0,8,'#5b6166'); g.pop(); } }); };
UNIT.arm=(g,st)=>{ const o=K.olive,o2=K.olive2; for(const s of [1,-1]){ g.push(0,0,s*0.058); const T_=hex(K.dark); const r=(z)=>[[-0.145,0.018,z],[-0.118,0,z],[0.112,0,z],[0.148,0.026,z],[0.14,0.05,z],[-0.14,0.05,z]]; const a=r(0.021),b=r(-0.021); g.mat(8); for(let i=0;i<6;i++){ const j=(i+1)%6; g.quad(a[i],b[i],b[j],a[j],T_); } for(let i=1;i<5;i++){ g.tri(a[0],a[i],a[i+1],T_); g.tri(b[0],b[i+1],b[i],T_); } g.mat(0); if(!g.lo) g.box(0.26,0.022,0.006,o2,0,0.034,s*0.022); g.pop(); }
  g.tap(0.27,0.03,0.1,0.22,0.094,o,0.0,0.028,0,0,o,-0.012); g.mat(5); g.mat(0); if(!g.lo){ g.box(0.05,0.006,0.07,o2,-0.095,0.058,0); }
  g.anim(st?0:4,-0.012,0,0); g.tap(0.14,0.036,0.105,0.1,0.074,o,-0.012,0.06,0,0,K.olive3); if(!g.lo){ g.tap(0.05,0.026,0.09,0.03,0.07,o2,0.05,0.062,0); g.cyl(0.018,0.016,0.012,o2,-0.03,0.096,0.018,6); g.cyl(0.0025,0.002,0.09,K.dark,-0.055,0.09,-0.03,3); }
  g.mat(4).box(0.05,0.004,0.05,K.white,-0.03,0.0965,-0.012); g.mat(0); g.anim(st?0:5,-0.012,0,0); g.rod(0.0085,0.15,o2,0.05,0.078,0,0,0.03,6,0.007); g.rod(0.012,0.022,o2,0.19,0.0822,0,0,0.03,6); g.anim(0); };
UNIT.mech=(g,st)=>{ wheels(g,[-0.095,-0.035,0.03,0.09],0.056,0.024); g.tap(0.27,0.03,0.098,0.29,0.108,K.olive2,0,0.026,0); g.tap(0.29,0.045,0.108,0.2,0.08,K.olive,0,0.056,0,0,K.olive3,-0.02); g.mat(7).box(0.012,0.014,0.05,K.glass,0.098,0.075,0); g.mat(4).box(0.06,0.004,0.05,K.white,-0.075,0.101,0); g.mat(0);
  g.anim(st?0:4,0.01,0,0); g.tap(0.07,0.026,0.06,0.05,0.044,K.olive2,0.01,0.1,0); g.anim(st?0:5,0.01,0,0); g.rod(0.005,0.09,K.dark,0.04,0.116,0,0,0.05,5); g.anim(0); };
UNIT.trk=(g)=>{ wheels(g,[-0.09,-0.045,0.085],0.045,0.024); g.box(0.25,0.018,0.07,K.dark,0,0.026,0); g.bev(0.07,0.075,0.088,K.olive,0.09,0.036,0,0,K.olive3); g.mat(7).box(0.004,0.028,0.074,K.glass,0.126,0.075,0); g.mat(0); g.push(-0.045,0.044,0,Math.PI/2); g.hut(0.096,0.085,0.17,K.sand2,0,0,0,0,K.olive2); g.pop(); g.box(0.172,0.03,0.098,K.olive2,-0.045,0.034,0); g.mat(4).box(0.045,0.004,0.05,K.white,0.085,0.1115,0); g.mat(0); };
/* سرباز: گام با محور ران، تنه، کوله، کلاه، تفنگ؛ جلیقه به رنگ کشور. بلندی اغراق‌شده تا در نقشه دیده شود */
const SOL=(g,b)=>{ const o=K.olive2,o2='#4a5530',sk='#d9a67c'; for(const s of [1,-1]){ g.anim(s>0?8:9,0,0.052,s*0.012); g.tap(0.017,0.044,0.016,0.021,0.019,o,0,0.009,s*0.012); g.box(0.028,0.010,0.016,K.dark,0.004,0,s*0.012); } g.anim(0);
  g.tap(0.028,0.016,0.042,0.030,0.046,o,0,0.050,0); g.mat(4).tap(0.032,0.034,0.048,0.028,0.054,K.white,0,0.064,0); g.mat(0); g.box(0.020,0.034,0.036,o2,-0.024,0.062,0); g.cyl(0.0065,0.006,0.008,sk,0,0.097,0,5,false); if(g.lo) g.box(0.024,0.024,0.024,K.olive,0,0.104,0); else { g.box(0.019,0.014,0.019,sk,0.001,0.103,0); g.cyl(0.0175,0.016,0.006,K.olive,0,0.114,0,7,false); g.dome(0.016,0.013,K.olive3,0,0.120,0,7,2); }
  g.anim(10,0,0.090,0); if(b){ g.box(0.034,0.011,0.012,o,0.018,0.078,0.020); g.box(0.012,0.030,0.012,o,0,0.066,-0.029); } else { for(const s of [1,-1]) g.box(0.036,0.011,0.011,o,0.016,0.076,s*0.024); g.box(0.078,0.009,0.007,K.dark,0.036,0.081,0.006); g.box(0.018,0.014,0.007,K.dark,-0.004,0.076,0.006); g.box(0.008,0.018,0.006,K.dark,0.030,0.066,0.006); } g.anim(0); if(b) { g.push(0.034,0.055,0.020); g.flag(0,0,0.16,0.78,1); g.pop(); } };
UNIT.inf=g=>SOL(g,0); UNIT.infb=g=>SOL(g,1);
UNIT.garr=(g)=>{ wheels(g,[-0.06,0.062],0.043,0.024); g.box(0.19,0.034,0.084,K.sand2,0,0.026,0); g.tap(0.1,0.04,0.08,0.07,0.07,K.sand,-0.02,0.06,0,0,K.sand2); g.mat(7).box(0.003,0.026,0.062,K.glass,0.028,0.066,0); g.mat(4).box(0.045,0.004,0.045,K.white,-0.02,0.1,0); g.mat(0); g.cyl(0.004,0.004,0.03,K.dark,-0.05,0.1,0,4); g.rod(0.0045,0.07,K.dark,-0.06,0.132,0,0,0,4); };
UNIT.art=(g,st)=>{ UNIT.arm(Object.assign(new Proxy(g,{}),{}),st); };
UNIT.art=(g,st)=>{ g.mat(8); for(const s of [1,-1]) g.box(0.27,0.045,0.038,K.dark,0,0,s*0.058); g.mat(0); g.tap(0.28,0.035,0.115,0.25,0.1,K.camo,0,0.034,0); g.anim(st?0:4,-0.05,0,0); g.tap(0.15,0.065,0.12,0.12,0.095,K.olive,-0.05,0.068,0,0,K.olive3); g.mat(4).box(0.05,0.004,0.05,K.white,-0.06,0.134,0); g.mat(0); g.anim(st?0:5,-0.05,0,0); g.rod(0.01,0.2,K.olive2,0.01,0.1,0,0,0.42,6,0.008); g.rod(0.014,0.025,K.dark,0.18,0.177,0,0,0.42,6); g.anim(0); };
UNIT.msl=(g,st,up)=>{ wheels(g,[-0.12,-0.075,-0.03,0.06,0.11],0.05,0.024); g.box(0.31,0.02,0.08,K.olive2,-0.005,0.03,0); g.bev(0.06,0.07,0.096,K.olive,0.125,0.04,0,0,K.olive3); g.mat(7).box(0.004,0.026,0.08,K.glass,0.156,0.075,0); g.mat(0).box(0.05,0.045,0.09,K.olive3,0.06,0.05,0); g.mat(4).box(0.03,0.004,0.05,K.white,0.06,0.0955,0); g.mat(0);
  g.push(-0.14,0.062,0,0,0,(up==null?0.14:up)); g.box(0.24,0.012,0.04,K.dark,0.12,-0.005,0); g.push(0.0,0.032,0,0,0,-Math.PI/2); MSL(g,0.3,0.025); g.pop(); g.pop(); };
UNIT.ad=(g,st)=>{ wheels(g,[-0.1,-0.055,0.09],0.05,0.024); g.box(0.29,0.02,0.08,K.olive2,0,0.03,0); g.bev(0.06,0.07,0.096,K.olive,0.115,0.04,0,0,K.olive3); g.anim(st?0:4,-0.05,0,0); g.push(-0.07,0.07,0,0,0,0.6); for(let i=0;i<4;i++) g.box(0.17,0.032,0.032,K.olive3,0.03,(i>>1)*0.037,-0.019+(i%2)*0.038); g.pop(); g.anim(0); g.mat(4).box(0.03,0.004,0.05,K.white,0.115,0.1115,0); g.mat(0); };
/* هواگرد: مرکز روی y=0 */
UNIT.sq=(g,st)=>{ const c='#8a99a5',c2='#6c7c89'; const sec=(x,w,h,y)=>[[x,y-h*0.6,0],[x,y,w],[x,y+h,w*0.5],[x,y+h,-w*0.5],[x,y,-w]]; const S=[[-0.15,0.02,0.018,0.004],[-0.06,0.03,0.024,0.004],[0.05,0.022,0.024,0.004],[0.12,0.012,0.014,0.0],[0.175,0.001,0.001,-0.004]].map(a=>sec(...a)); const C=hex(c);
  for(let i=0;i<S.length-1;i++) for(let k=0;k<5;k++){ const j=(k+1)%5; g.quad(S[i][k],S[i][j],S[i+1][j],S[i+1][k],C); }
  g.mat(7).push(0.055,0.026,0); g.dome(0.03,0.018,K.glass,0,0,0,6,2); g.pop().mat(0);
  for(const s of [1,-1]){ const w=[[0.06,0.006,s*0.022],[-0.085,0.006,s*0.145],[-0.12,0.006,s*0.145],[-0.1,0.006,s*0.022]]; g.fin(s>0?w:w.slice().reverse(),c2); const t=[[-0.11,0.006,s*0.02],[-0.165,0.006,s*0.075],[-0.18,0.006,s*0.07],[-0.155,0.006,s*0.018]]; g.fin(s>0?t:t.slice().reverse(),c2);
    const v=[[-0.09,0.018,s*0.022],[-0.15,0.085,s*0.042],[-0.172,0.085,s*0.042],[-0.155,0.018,s*0.022]]; g.fin(v,c,0); g.fin(v.slice().reverse(),c,0);
    g.mat(4); const b=[[-0.045,0.009,s*0.09],[-0.075,0.009,s*0.12],[-0.105,0.009,s*0.12],[-0.095,0.009,s*0.09]]; g.fin(s>0?b:b.slice().reverse(),K.white,0); g.mat(0); if(!g.lo) g.rod(0.006,0.07,K.white,-0.07,-0.006,s*0.1,0,0,4,0.002);
    g.mat(3).rod(0.0135,0.006,'#ffb45a',-0.158,0.008,s*0.012,0,0,6); g.mat(0); } };
UNIT.bomb=(g)=>{ const c='#75838e'; g.rod(0.026,0.3,c,-0.16,0,0,0,0,8,0.022); g.rod(0.022,0.05,c,0.14,0,0,0,0,8,0.004); g.mat(7).box(0.02,0.014,0.026,K.glass,0.13,0.014,0); g.mat(0); for(const s of [1,-1]){ const w=[[0.06,0.008,s*0.02],[-0.06,0.008,s*0.21],[-0.09,0.008,s*0.21],[-0.03,0.008,s*0.02]]; g.fin(s>0?w:w.slice().reverse(),'#5f6d78',0.006); const t=[[-0.12,0.01,s*0.01],[-0.17,0.01,s*0.075],[-0.19,0.01,s*0.075],[-0.16,0.01,s*0.01]]; g.fin(s>0?t:t.slice().reverse(),'#5f6d78'); for(const q of [0.07,0.12]) g.rod(0.012,0.055,K.dark,-0.03-q*0.35,-0.012,s*q,0,0,6); g.mat(4); const b=[[-0.02,0.011,s*0.12],[-0.045,0.011,s*0.16],[-0.075,0.011,s*0.16],[-0.055,0.011,s*0.12]]; g.fin(s>0?b:b.slice().reverse(),K.white,0); g.mat(0); } const v=[[-0.1,0.02,0],[-0.17,0.1,0],[-0.195,0.1,0],[-0.165,0.02,0]]; g.fin(v,c,0); g.fin(v.slice().reverse(),c,0); };
UNIT.dr=(g,st)=>{ g.rod(0.014,0.16,K.sand,-0.08,0,0,0,0,6,0.01); g.rod(0.01,0.03,K.sand2,0.08,0,0,0,0,6,0.002); for(const s of [1,-1]){ const w=[[0.05,0.002,s*0.01],[-0.07,0.002,s*0.12],[-0.095,0.002,s*0.12],[-0.075,0.002,s*0.01]]; g.fin(s>0?w:w.slice().reverse(),K.sand2); g.fin([[-0.07,0.002,s*0.118],[-0.1,0.04,s*0.12],[-0.115,0.002,s*0.12]],K.sand,0); g.fin([[-0.115,0.002,s*0.12],[-0.1,0.04,s*0.12],[-0.07,0.002,s*0.118]],K.sand,0); } g.anim(st?0:7,-0.09,0,0); g.box(0.004,0.09,0.01,K.dark,-0.09,-0.045,0); g.anim(0); };
UNIT.heli=(g,st)=>{ const o=K.olive; g.push(0.02,0.055,0); g.ball(0.05,o,0,0,0,8,0.85); g.pop(); g.mat(7).push(0.05,0.058,0).dome(0.034,0.03,K.glass,0,0,0,8,2); g.pop().mat(0); g.rod(0.018,0.16,o,-0.02,0.062,0,Math.PI,-0.05,6,0.006); g.fin([[-0.16,0.05,0],[-0.2,0.12,0],[-0.185,0.05,0]],K.olive2,0); g.fin([[-0.185,0.05,0],[-0.2,0.12,0],[-0.16,0.05,0]],K.olive2,0); for(const s of [1,-1]){ g.rod(0.005,0.12,K.dark,-0.04,0.005,s*0.038,0,0,4); g.box(0.004,0.03,0.004,K.dark,0.03,0.008,s*0.034); g.box(0.05,0.008,0.05,K.olive2,-0.005,0.05,s*0.065); g.rod(0.009,0.05,K.dark,-0.03,0.042,s*0.082,0,0,5); }
  g.mat(4).box(0.04,0.004,0.03,K.white,-0.01,0.0985,0); g.mat(0); g.cyl(0.008,0.008,0.03,K.dark,0.01,0.095,0,5); g.anim(st?0:3,0.01,0,0); for(let i=0;i<2;i++) g.box(0.36,0.004,0.016,K.dark,0.01,0.124+i*0.001,0,i*Math.PI/2+0.4); g.anim(0); };
/* شناور: خط آب y=0 */
const hull=(g,L,W,H,col,deck,bow)=>{ bow=bow||0.3; const r=(w,l,y,b)=>[[-l/2,y,w/2],[l/2-b,y,w/2],[l/2-b*0.4,y,w*0.3],[l/2,y,0],[l/2-b*0.4,y,-w*0.3],[l/2-b,y,-w/2],[-l/2,y,-w/2]]; g.loft(r(W*0.72,L*0.93,-0.03,L*bow*1.1),r(W*0.9,L*0.97,0.008,L*bow),K.hull,false); g.loft(r(W*0.9,L*0.97,0.008,L*bow),r(W,L,H,L*bow),col,deck||col); };
UNIT.nv=(g,st)=>{ const c=K.navy; hull(g,0.46,0.078,0.036,c,K.navy2,0.32); g.tap(0.15,0.04,0.062,0.13,0.05,c,0.0,0.036,0); g.tap(0.06,0.034,0.05,0.045,0.04,K.steel,0.03,0.076,0); g.mat(7).box(0.004,0.012,0.04,K.glass,0.056,0.09,0); g.mat(0); g.tap(0.036,0.05,0.036,0.022,0.024,K.navy2,-0.045,0.076,0,0,K.dark); g.cyl(0.006,0.003,0.085,K.steel,0.025,0.11,0,4); g.anim(st?0:1,0.025,0,0); g.box(0.008,0.02,0.05,K.white,0.025,0.165,0); g.anim(0);
  g.anim(st?0:4,0.125,0,0); g.tap(0.034,0.02,0.03,0.022,0.022,K.steel,0.125,0.036,0); g.anim(st?0:5,0.125,0,0); g.rod(0.004,0.06,K.dark,0.135,0.05,0,0,0.1,4); g.anim(0); for(const s of [1,-1]) g.push(-0.09,0.05,s*0.018,s*0.5,0,0.3).box(0.05,0.014,0.014,K.steel,0,0,0).pop(); g.cyl(0.026,0.026,0.002,K.conc,-0.175,0.0365,0,8,K.dark); g.mat(4).box(0.05,0.003,0.03,K.white,-0.175,0.038,0); g.mat(0); g.mat(2).box(0.006,0.006,0.006,'#ff4030',0.025,0.195,0); g.mat(0); };
UNIT.boat=(g)=>{ hull(g,0.21,0.058,0.026,K.navy,K.steel,0.42); g.tap(0.06,0.03,0.04,0.04,0.034,K.white,-0.01,0.026,0,0,K.navy2); g.mat(7).box(0.003,0.012,0.032,K.glass,0.017,0.038,0); g.mat(4).box(0.03,0.003,0.03,K.white,-0.015,0.0565,0); g.mat(0); g.cyl(0.003,0.002,0.05,K.dark,-0.03,0.05,0,3); g.box(0.03,0.02,0.036,K.dark,-0.085,0.022,0); g.rod(0.004,0.04,K.dark,0.045,0.04,0,0,0.1,4); };
UNIT.sub=(g)=>{ g.push(-0.18,0.0,0,0,0,-Math.PI/2); g.cyl(0.03,0.03,0.3,K.dark,0,0,0,8,false); g.cyl(0.03,0.006,0.06,K.dark,0,0.3,0,8); g.pop(); g.rod(0.03,0.07,K.dark,-0.18,0,0,Math.PI,0,8,0.004); g.tap(0.075,0.05,0.022,0.06,0.016,'#454d54',0.02,0.022,0); g.cyl(0.003,0.003,0.04,K.steel,0.02,0.07,0,3); g.mat(4).box(0.03,0.002,0.012,K.white,0.02,0.0725,0); g.mat(0); g.box(0.03,0.004,0.12,K.dark,-0.2,0,0); };
UNIT.cargo=(g)=>{ hull(g,0.52,0.09,0.04,'#2f5570','#7a4a3c',0.2); const R=rnd(9); for(let i=0;i<7;i++) for(let k=0;k<2;k++){ const h=1+(R()*2.4|0); for(let q=0;q<h;q++) g.box(0.046,0.02,0.036,[K.red,K.teal,K.orange,K.yel,K.steel,K.navy][R()*6|0],-0.11+i*0.05,0.04+q*0.0205,-0.019+k*0.038); } g.mat(1).box(0.05,0.085,0.075,K.white,-0.19,0.04,0); g.mat(0).tap(0.024,0.04,0.024,0.02,0.02,K.orange,-0.222,0.125,0); };
UNIT.tanker=(g)=>{ hull(g,0.56,0.1,0.034,'#8a3a30','#9a5a44',0.18); for(let i=0;i<3;i++) g.rod(0.004,0.34,K.yel,-0.13,0.044,-0.015+i*0.015,0,0,4); for(let i=0;i<4;i++) g.box(0.012,0.03,0.05,K.steel,-0.08+i*0.08,0.034,0); g.mat(1).box(0.05,0.08,0.08,K.white,-0.22,0.034,0); g.mat(0).cyl(0.012,0.01,0.05,K.dark,-0.245,0.114,0,6); };
/* رفت‌وآمد راه: ریز */
UNIT.car=(g)=>{ g.mat(4).box(0.06,0.016,0.028,K.white,0,0.004,0); g.tap(0.036,0.013,0.026,0.024,0.022,K.white,-0.004,0.02,0); g.mat(3).box(0.002,0.006,0.022,'#fff2c0',0.031,0.009,0); g.mat(0); };
UNIT.lorry=(g)=>{ g.mat(4).box(0.085,0.034,0.034,K.white,-0.016,0.01,0); g.mat(0).box(0.024,0.028,0.032,K.white,0.042,0.008,0); g.box(0.115,0.008,0.03,K.dark,-0.002,0,0); g.mat(3).box(0.002,0.006,0.024,'#fff2c0',0.055,0.012,0); g.mat(0); };
UNIT.train=(g)=>{ g.mat(4).bev(0.13,0.042,0.04,K.white,0,0.01,0); g.mat(7).box(0.1,0.012,0.0405,K.glass,0,0.03,0); g.mat(0).box(0.12,0.012,0.034,K.dark,0,0,0); };
UNIT.wagon=(g)=>{ g.box(0.12,0.012,0.034,K.dark,0,0,0); g.mat(4).box(0.055,0.032,0.036,K.white,-0.03,0.012,0); g.mat(0).box(0.055,0.032,0.036,K.orange,0.03,0.012,0); };
UNIT.rocket=(g)=>{ g.push(-0.15,0,0,0,0,-Math.PI/2); MSL(g,0.34,0.026); g.pop(); g.mat(3).rod(0.022,0.03,'#ffb45a',-0.16,0,0,Math.PI,0,6,0.006); g.mat(0); };
UNIT.shell=(g)=>{ g.mat(3).rod(0.006,0.05,'#ffd070',-0.025,0,0,0,0,4,0.002); g.mat(0); };
/* ─────────── شهر ─────────── */
const CITY={};
CITY.house=g=>{ g.mat(1).box(1,0.55,0.8,K.white,0,0,0); g.mat(0).roof(1.08,0.34,0.9,K.terra,0,0.55,0); };
CITY.block=g=>{ g.mat(1).box(1,1,0.9,K.white,0,0,0,0,'#cfc6b4'); g.mat(0).box(0.3,0.14,0.24,K.conc2,0.18,1,0.1); };
CITY.towr=g=>{ g.mat(1).box(0.9,2.0,0.9,K.white,0,0,0,0,K.conc); g.box(0.62,0.6,0.62,K.white,0,2.0,0,0,K.teal); g.mat(0).box(0.05,0.5,0.05,K.steel,0,2.6,0); g.mat(2).box(0.08,0.08,0.08,'#ff4030',0,3.1,0); g.mat(0); };
CITY.masjid=g=>{ g.box(3.2,0.12,2.6,'#dccba6',0,0,0); g.mat(0).box(2.0,0.9,1.5,'#e4cf9f',0,0.1,-0.3,0,'#d8c394'); g.box(0.8,1.35,0.26,K.tile,0,0.1,0.5); g.box(0.5,0.95,0.28,'#1c5f74',0,0.1,0.51); g.cyl(0.56,0.56,0.32,'#e4cf9f',0,1.0,-0.4,12); g.mat(5).dome(0.62,0.5,K.tile,0,1.32,-0.4,12,4); g.cyl(0.42,0.01,0.62,K.tile,0,1.6,-0.4,12,false); g.mat(0).cyl(0.02,0.02,0.3,K.yel,0,2.15,-0.4,4); for(const s of [1,-1]){ g.cyl(0.13,0.1,2.0,'#e4cf9f',s*0.62,0.1,0.56,8); g.cyl(0.17,0.17,0.14,K.tile,s*0.62,1.9,0.56,8); g.mat(5).dome(0.11,0.24,K.tile,s*0.62,2.1,0.56,8); g.mat(0); } };
CITY.tree=g=>{ g.cyl(0.10,0.08,0.4,K.trunk,0,0,0,4,false); g.cyl(0.55,0.02,1.1,K.green,0,0.3,0,5); g.cyl(0.4,0.01,0.8,K.green2,0,0.85,0,5); };
CITY.bush=g=>{ g.dome(0.55,0.8,K.green,0,0.1,0,6,2); };
/* ─────────── ساخت هندسه ─────────── */
function geo(g){ const n=g.p.length/3; const G_=new T.BufferGeometry(); G_.setAttribute('position',new T.BufferAttribute(new Float32Array(g.p),3)); const nn=new Int8Array(n*3); for(let i=0;i<n*3;i++) nn[i]=Math.round(Math.max(-1,Math.min(1,g.n[i]))*127); G_.setAttribute('normal',new T.BufferAttribute(nn,3,true));
  const c=new Uint8Array(n*4); for(let i=0;i<n*4;i++) c[i]=Math.round(g.c[i]*255); G_.setAttribute('color',new T.BufferAttribute(c,4,true)); G_.setAttribute('pv',new T.BufferAttribute(new Float32Array(g.v),4)); G_.userData={h:g.h,tris:n/3}; return G_; }
/* ویرانه: هر رأس کوتاه، کج و سوخته + آوار */
function ruin(g,seed){ const R=rnd(seed); const h=new Map(); const n=g.p.length/3; for(let i=0;i<n;i++){ const x=g.p[i*3],y=g.p[i*3+1],z=g.p[i*3+2]; g.v[i*4+3]=0; if(y<0.022){ if(g.c[i*4+3]*8!==6) for(let k=0;k<3;k++) g.c[i*4+k]*=0.5; continue; }
    const key=Math.round(x*7)+','+Math.round(z*7); if(!h.has(key)) h.set(key,[0.12+R()*0.5,(R()-0.5)*0.09,(R()-0.5)*0.09]); const q=h.get(key); g.p[i*3+1]=0.02+(y-0.02)*q[0]; g.p[i*3]+=q[1]*Math.min(1,y*4); g.p[i*3+2]+=q[2]*Math.min(1,y*4); const f=0.62; const b=[0.16,0.14,0.13]; for(let k=0;k<3;k++) g.c[i*4+k]=g.c[i*4+k]*(1-f)+b[k]*f; g.c[i*4+3]=0; }
  for(let i=0;i<n;i+=3){ const a=new V(g.p[i*3],g.p[i*3+1],g.p[i*3+2]),b=new V(g.p[i*3+3],g.p[i*3+4],g.p[i*3+5]),c=new V(g.p[i*3+6],g.p[i*3+7],g.p[i*3+8]); b.sub(a); c.sub(a); b.cross(c).normalize(); for(let k=0;k<3;k++){ g.n[(i+k)*3]=b.x; g.n[(i+k)*3+1]=b.y; g.n[(i+k)*3+2]=b.z; } }
  if(!g.lo){ g.mat(0); for(let k=0;k<22;k++){ const s=0.03+R()*0.06; g.push((R()-0.5)*0.95,0.015,(R()-0.5)*0.9,R()*3,R()*0.5,R()*0.5); g.tap(s*1.4,s*0.7,s,s,s*0.7,['#5a4e44','#7a6d5f','#3a332e','#8a6a55'][k%4],0,0,0); g.pop(); } g.cyl(0.2,0.16,0.006,'#1f1b19',0.05,0.02,0,10); }
  return g; }
const cache={};
const mk=(key,f)=>cache[key]||(cache[key]=f());
const NAMES={civ:'کارخانهٔ اقتصادی',milf:'کارخانهٔ نظامی',ref:'پالایشگاه',uni:'مرکز پژوهش',bar:'پادگان زمینی',air:'پایگاه هوایی',nav:'پایگاه دریایی',msl:'پایگاه موشکی',ad:'پدافند هوایی',usair:'پایگاه هوایی آمریکا',usnav:'بندر ناوگان آمریکا',uscamp:'اردوگاه آمریکا',usrad:'ایستگاه رادار آمریکا',usad:'آتشبار پاتریوت'};
const UNAMES={inf:'لشکر پیاده',mech:'لشکر مکانیزه',arm:'لشکر زرهی',sf:'تیپ هوابرد',garr:'لشکر مرزی',art:'توپخانه',msl:'یگان موشکی',ad:'پدافند سیار',sq:'جنگنده',bomb:'بمب‌افکن',dr:'پهپاد',heli:'بالگرد',nv:'ناوگروه',boat:'قایق تندرو',sub:'زیردریایی'};
/* get(k,lv): سازگار با نسخهٔ ۱ (ok، ruin، em، anim، name) به‌علاوهٔ lo و h */
function get(k,lv){ lv=Math.max(1,Math.min(3,lv||1)); return mk('b'+k+lv,()=>{ const a=new G(); B[k](a,lv); const b=new G(true); B[k](b,lv); const r=new G(); B[k](r,lv); ruin(r,k.charCodeAt(0)*97+k.length+lv+(k[2]?k.charCodeAt(2):0)); return {ok:geo(a),lo:geo(b),ruin:geo(r),em:a.em,anim:[],h:a.h,name:NAMES[k]}; }); }
const ALIAS={sf:'heli',div:'arm',fighter:'sq',ship:'nv',drone:'dr',tank:'arm',apc:'mech',truck:'trk'};
function unit(k){ k=ALIAS[k]||k; if(!UNIT[k]) k='inf'; return mk('u'+k,()=>{ const a=new G(); UNIT[k](a,0); const b=new G(true); UNIT[k](b,0); return {ok:geo(a),lo:geo(b),h:a.h}; }); }
function city(k){ return mk('c'+k,()=>{ const a=new G(k!=='masjid'); a.ao=0; CITY[k](a); return {ok:geo(a)}; }); }
/* داربست ساخت با جرثقیل برجی */
function scaffold(){ return mk('scaf',()=>{ const g=new G(); const Y=K.yel; for(let i=0;i<5;i++) for(const s of [-1,1]){ g.box(0.014,0.34,0.014,K.steel,-0.44+i*0.22,0.02,s*0.43); } for(let k=1;k<4;k++) for(const s of [-1,1]){ g.box(0.9,0.012,0.012,K.steel,0,0.02+k*0.1,s*0.43); g.box(0.9,0.006,0.05,K.wood,0,0.012+k*0.1,s*0.445); }
  g.box(0.034,0.78,0.034,Y,0.5,0.02,0.0); g.anim(6,0.5,0,0.0); g.box(0.05,0.05,0.05,K.dark,0.5,0.78,0); g.box(0.62,0.026,0.026,Y,0.28,0.83,0.0); g.box(0.2,0.026,0.026,Y,0.62,0.83,0); g.box(0.07,0.06,0.05,K.conc2,0.7,0.79,0); g.box(0.005,0.32,0.005,K.dark,0.1,0.51,0); g.box(0.09,0.03,0.05,K.orange,0.1,0.48,0); g.anim(0); g.mat(2).box(0.02,0.02,0.02,'#ff4030',0.5,0.86,0); g.mat(0); return geo(g); }); }
window.MODELS3D={get, unit, city, scaffold, NAMES, UNAMES, KEYS:Object.keys(B), UKEYS:Object.keys(UNAMES), ver:2};
})();
