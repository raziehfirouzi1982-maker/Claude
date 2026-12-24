/* ایرانشهر — رابط کاربری و نقشه */
(function(){
const E=window.ENG, D=window.GD, M=window.MAPDATA;
const $=s=>document.querySelector(s);
const fa=E.fa, NR=M.r.length, REG=E.REG;
let S=null;
const UI = window.UI = {sheets:{}, acts:{}, drawHooks:[], anim:()=>false, redraw:()=>{ try{ dirty=true; }catch(e){} }};

/* ───── هندسهٔ نقشه ───── */
const ARC = M.arcs.map(a=>{ const out=new Float32Array(a.length); let x=0,y=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; y+=a[i+1]; out[i]=x/2; out[i+1]=y/2; } return out; });
/* مرزها از دادهٔ دقیق Natural Earth، بدون منحنی‌سازی */
function smoothTo(p, xs, ys){ const n=xs.length; for(let k=1;k<n;k++) p.lineTo(xs[k],ys[k]); }
const ARCP = ARC.map(a=>{ const p=new Path2D(); p.moveTo(a[0],a[1]); const xs=[],ys=[]; for(let i=0;i<a.length;i+=2){ xs.push(a[i]); ys.push(a[i+1]); } smoothTo(p,xs,ys); return p; });
const RP = M.r.map(r=>{ const p=new Path2D();
  for(const ring of r[3]){ let first=true;
    for(const ai of ring){ const a=ARC[ai<0?~ai:ai]; const n=a.length/2;
      const xs=[],ys=[]; for(let k=0;k<n;k++){ const idx = ai<0 ? (n-1-k) : k; xs.push(a[idx*2]); ys.push(a[idx*2+1]); }
      if(first){ p.moveTo(xs[0],ys[0]); first=false; } smoothTo(p,xs,ys); }
    p.closePath(); }
  return p; });
// مرز استان‌ها؛ میان بخش‌های یک استانِ ادغام‌شده خطی کشیده نمی‌شود
const landB=()=>{ if(!UI.ALLL){ UI.ALLL=new Path2D(); ARCP.forEach((p,a)=>{ const u=M.au[a]; if(!u||u.length!==2||(REG[u[0]].grp&&REG[u[0]].grp===REG[u[1]].grp)) return; UI.ALLL.addPath(p); }); } return UI.ALLL; };
UI.rebuildProvBorders=function(){ UI.ALLL=null; try{ dirty=true; }catch(e){} };
function grpSat(g){ let a=0,n=0; for(let i=0;i<NR;i++){ if(REG[i].grp===g){ a+=S.R[i].sat*S.R[i].pop; n+=S.R[i].pop; } } return n?a/n:0; }
// مرز کشورها (بر اساس کنترل)
function buildCountryBorders(){ UI.CTRYL=new Path2D(); M.au.forEach((u,a)=>{ if(!u.length) return; if(u.length===2 && S.R[u[0]].c!==S.R[u[1]].c) UI.CTRYL.addPath(ARCP[a]); }); }

/* ───── رنگ‌ها ───── */
const IRC='#d6a72c';
const hex=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const mix=(a,b,t)=>{ const A=hex(a),B=hex(b); return 'rgb('+A.map((v,i)=>Math.round(v+(B[i]-v)*t)).join(',')+')'; };
const satColor=v=> v<50? mix('#c0392b','#e2c12b',v/50) : mix('#e2c12b','#2e9e57',(v-50)/50);
const ST_COL={me:IRC, ally:'#2f7fe0', aligned:'#86bdf2', neutral:'#59606b', hostile:'#d9822b', war:'#c62f2f'};
const ST_NAME={me:'ایران', ally:'متحد', aligned:'دولت همسو', neutral:'بی‌طرف', hostile:'متخاصم', war:'در جنگ'};
const tagColor = t => t==='IRN'? IRC : E.color(t);
const patCache={};
function hatch(ctx,col){ if(patCache[col]) return patCache[col]; const c=document.createElement('canvas'); c.width=c.height=8; const g=c.getContext('2d');
  g.strokeStyle=col; g.lineWidth=2.2; g.beginPath(); g.moveTo(-2,10); g.lineTo(10,-2); g.moveTo(6,10); g.lineTo(10,6); g.moveTo(-2,2); g.lineTo(2,-2); g.stroke();
  return patCache[col]=ctx.createPattern(c,'repeat'); }

/* ───── بوم و دوربین ───── */
const cv=$('#map'), ctx=cv.getContext('2d');
let VW=0,VH=0,DPR=1; const cam={x:2650,y:640,z:1};
let mode=1, dirty=true, sel=null, target=null, flash=null, hoverR=-1;
function resize(){ DPR=Math.min(2,window.devicePixelRatio||1); VW=cv.clientWidth; VH=cv.clientHeight; cv.width=VW*DPR; cv.height=VH*DPR; dirty=true; }
const minZ=()=>Math.max(VW/M.w, VH/M.h)*0.98;
function clampCam(){ cam.z=Math.max(minZ(),Math.min(UI.maxZ||40,cam.z)); const hw=VW/2/cam.z, hh=VH/2/cam.z;
  cam.x=Math.max(hw,Math.min(M.w-hw,cam.x)); cam.y=Math.max(hh,Math.min(M.h-hh,cam.y)); }
const toW0=(sx,sy)=>[(sx-VW/2)/cam.z+cam.x,(sy-VH/2)/cam.z+cam.y];
const toS0=(wx,wy)=>[(wx-cam.x)*cam.z+VW/2,(wy-cam.y)*cam.z+VH/2];
// نقشهٔ سه‌بعدی تبدیل صفحه↔نقشه را با دوربین کج خودش عوض می‌کند
let toW=toW0, toS=toS0; UI.setProj=(s,w)=>{ toS=s||toS0; toW=w||toW0; dirty=true; };
function focusIran(){ let bb=[1e9,1e9,-1e9,-1e9]; REG.forEach(r=>{ if(r.o0==='IRN'){ bb[0]=Math.min(bb[0],r.bb[0]); bb[1]=Math.min(bb[1],r.bb[1]); bb[2]=Math.max(bb[2],r.bb[2]); bb[3]=Math.max(bb[3],r.bb[3]); } });
  const side=VW<820?78:0; cam.z=Math.min((VW-side)*0.92/(bb[2]-bb[0]), (VH-260)/(bb[3]-bb[1])); cam.x=(bb[0]+bb[2])/2 + side/2/cam.z; cam.y=(bb[1]+bb[3])/2 + (VH>VW? 8:0); clampCam(); dirty=true; }
E.focusIran=focusIran;
/* پرواز نرم دوربین (چرخ ماوس، لمس خوشه)؛ لمس تازه آن را قطع می‌کند */
const ss=(a,b,x)=>{ const t=Math.max(0,Math.min(1,(x-a)/(b-a))); return t*t*(3-2*t); };
let fly=null, zoomTo=null, lastFr=0;
const M3=()=>UI.m3&&UI.m3.ready?window.MAP3D:null;
/* نقطهٔ زیر انگشت هنگام کشیدن و زوم سر جایش می‌ماند، حتی با دوربین کج */
const grab=(sx,sy)=>{ const p=toW(sx,sy), m=M3(); return [p[0],p[1],m?m.gy(p[0],p[1]):0]; };
function hold(g,sx,sy){ clampCam(); const m=M3(); if(!m){ cam.x=g[0]-(sx-VW/2)/cam.z; cam.y=g[1]-(sy-VH/2)/cam.z; clampCam(); dirty=true; return; }
  for(let i=0;i<4;i++){ m.setView(cam.x,cam.y,cam.z); const p=m.under(sx,sy,g[2]); if(!p) break; const ex=g[0]-p[0], ey=g[1]-p[1]; cam.x+=ex; cam.y+=ey; clampCam(); if(Math.abs(ex)+Math.abs(ey)<.3/cam.z) break; } m.setView(cam.x,cam.y,cam.z); dirty=true; }
function glide(t){ const dt=Math.min(.05,(t-lastFr)/1000||.016); lastFr=t; if(zoomTo){ const q=zoomTo, k=1-Math.exp(-dt*13); cam.z*=Math.pow(q.z/cam.z,k); if(Math.abs(Math.log(q.z/cam.z))<.004){ cam.z=q.z; zoomTo=null; } hold(q.g,q.sx,q.sy); }
  if(fly){ const f=fly; f.t=Math.min(1,f.t+dt/f.d); const e=ss(0,1,f.t); cam.z=f.a[2]*Math.pow(f.b[2]/f.a[2],e); const w=f.a[2]===f.b[2]?e:(1/f.a[2]-1/cam.z)/(1/f.a[2]-1/f.b[2]); cam.x=f.a[0]+(f.b[0]-f.a[0])*w; cam.y=f.a[1]+(f.b[1]-f.a[1])*w; clampCam(); dirty=true; if(f.t>=1) fly=null; } }
function flyTo(x,y,z,d){ zoomTo=null; fly={a:[cam.x,cam.y,cam.z],b:[x,y,z],t:0,d:d||.45}; }
function centerOn(i){ fly=zoomTo=null; cam.x=REG[i].lx; cam.y=REG[i].ly; cam.z=Math.max(cam.z,6); clampCam(); dirty=true; }

/* ───── رنگ هر منطقه در هر حالت ───── */
function fillOf(i){ const x=S.R[i], c=x.c;
  if(mode===1){ return tagColor(c); }
  if(mode===2){ const col=satColor(REG[i].grp? grpSat(REG[i].grp) : x.sat); return col; }
  if(mode===3){ if(UI.airV&&UI.airFill) return UI.airFill(i,c); if(c==='IRN'){ const v=(x.dev+x.inf)/10; return mix('#20384f','#3aa0e0',v); }
    if(E.enemy(c)) return '#5a2626'; const st=E.status(c); if(st==='ally') return '#24466e'; return '#2b3038'; }
  if(mode===4){ const st=E.status(c); if(st!=='neutral'&&st!=='hostile') return ST_COL[st]; return relColor(S.C[c]?S.C[c].rel:0); }
}
function relColor(r){ const v=Math.max(-100,Math.min(100,r||0))/100, a=Math.abs(v);
  if(a<0.08) return '#59606b'; return v>0? mix('#4d6b55','#1fa05a',Math.min(1,(a-0.08)/0.8)) : mix('#6e4a4a','#d0302a',Math.min(1,(a-0.08)/0.8)); }
UI.relColor=relColor;
function alphaOf(i){ if(mode===2){ const x=S.R[i]; return (x.o==='IRN'||x.c==='IRN')?1:0.42; } return 1; }

/* ───── برچسب‌ها ───── */
let ctryLab=null;
function buildCountryLabels(){ const by={}; REG.forEach((r,i)=>{ const c=S.R[i].c; const b=by[c]||(by[c]={a:0,best:-1,lr:-1}); b.a+=r.km; if(r.lr>b.lr){ b.lr=r.lr; b.best=i; } });
  ctryLab=Object.entries(by).map(([t,b])=>({t, i:b.best, a:b.a})).sort((p,q)=>q.a-p.a); }
/* هر نوشته با محو نرم می‌آید و می‌رود، تا در زوم چیزی ناگهان نپرد */
const TL=new Map(); let frN=0, lastDr=0, dtDr=.016, moreFr=false;
function lab(key,txt,wx,wy,oy,size,col,weight,al,stroke){ let L=TL.get(key); if(!L) TL.set(key,L={a:0}); L.on=frN; L.txt=txt; L.x=wx; L.y=wy; L.oy=oy; L.size=size; L.col=col; L.w=weight; L.al=al==null?1:al; L.st=stroke!==false; }
function flushLabels(){ ctx.textAlign='center'; ctx.textBaseline='middle'; const k=1-Math.exp(-dtDr*11);
  for(const [key,L] of TL){ const t=L.on===frN?L.al:0; L.a+=(t-L.a)*k; if(Math.abs(t-L.a)<.02) L.a=t; else moreFr=true; if(L.a<=.02){ if(t===0) TL.delete(key); continue; } const [sx,sy]=toS(L.x,L.y); if(sx<-160||sx>VW+160||sy<-40||sy>VH+40) continue;
    ctx.globalAlpha=L.a; ctx.font=L.w+' '+L.size+'px Vazirmatn, Tahoma, sans-serif'; if(L.st){ ctx.lineWidth=3; ctx.strokeStyle='rgba(10,14,20,.85)'; ctx.strokeText(L.txt,sx,sy+L.oy); } ctx.fillStyle=L.col; ctx.fillText(L.txt,sx,sy+L.oy); } ctx.globalAlpha=1; }
function drawSeaLabels(){ const SE=D.SEA; if(!SE) return; const f=mode===3||mode===4?1:ss(1.7,2.6,cam.z); const sz=Math.max(9,Math.min(14,6+cam.z*1.6));
  SE.lab.forEach((p,z)=>{ const big=SE.n[z].startsWith('اقیانوس')||SE.n[z].startsWith('اطلس'); const a=f*(big?1:ss(.8,1.3,cam.z)); if(a>.02) lab('s'+z,SE.n[z],p[0],p[1],-14,sz,'rgba(165,212,245,.85)',500,a,false); });
  /* نام بندرهای ایران */ const NT=D.SEANET, a=ss(11,16,cam.z); if(NT&&a>.02) NT.p.forEach(q=>{ if(q[5]&&S.R[q[0]].c==='IRN') lab('p'+q[5],'بندر '+q[5],q[3]/10,q[4]/10,14,11,'#bfe3ff',600,a); }); }
function drawLabels(){
  const boxes=[]; const hit=(x,y,w,h)=>{ for(const b of boxes) if(x<b[2]&&x+w>b[0]&&y<b[3]&&y+h>b[1]) return true; boxes.push([x,y,x+w,y+h]); return false; };
  ctx.textAlign='center'; ctx.textBaseline='middle';
  const z=cam.z;
  const put=(key,txt,wx,wy,oy,size,col,weight,force)=>{ const [sx,sy0]=toS(wx,wy), sy=sy0+oy; ctx.font=(weight||500)+' '+size+'px Vazirmatn, Tahoma, sans-serif'; const w=ctx.measureText(txt).width+6, h=size+4;
    if(sx<-w||sx>VW+w||sy<-h||sy>VH+h) return false; if(hit(sx-w/2,sy-h/2,w,h) && !force) return false; lab(key,txt,wx,wy,oy,size,col,weight||500); return true; };
  const was=k=>{ const L=TL.get(k); return L&&L.a>.3?1:0; };
  // استان‌های ایران و مناطق دیگر در بزرگ‌نمایی
  const showReg = z>1.3;
  const regs=[]; if(showReg){ for(let i=0;i<NR;i++){ const r=REG[i]; const mine=S.R[i].c==='IRN'||S.R[i].o==='IRN'; const on=was('r'+i); if(r.lr*z<(mine?7:(z>2.2?14:1e9))*(on?.94:1)) continue; const [sx,sy]=toS(r.lx,r.ly); if(sx<-60||sx>VW+60||sy<-30||sy>VH+30) continue; regs.push([i,on,r.lr*z]); } regs.sort((a,b)=>(S.R[b[0]].c==='IRN')-(S.R[a[0]].c==='IRN')||b[1]-a[1]||b[2]-a[2]); }
  // نام کشورها
  if(mode!==2 || z<2.2){ for(const L of ctryLab){ const r=REG[L.i]; const size=Math.max(10,Math.min(24, Math.sqrt(L.a)/320*z));
      if(size*0.62*z<4 && L.t!=='IRN') continue; if(Math.sqrt(L.a)*z<250*(was('c'+L.t)?.94:1) && L.t!=='IRN') continue;
      if(showReg && S.R[L.i].c==='IRN') continue;
      let txt=E.name(L.t); if(mode===4 && L.t!=='IRN'){ const st=E.status(L.t); if(st!=='neutral') txt+=' · '+ST_NAME[st]; }
      put('c'+L.t,txt,r.lx,r.ly,0,size,L.t==='IRN'?'#ffe9a8':'#f1f3f6',700,L.t==='IRN'); } }
  for(const [i,on,lr] of regs){ const x=S.R[i], r=REG[i]; const own=x.c==='IRN'||x.o==='IRN'; const size=Math.max(9,Math.min(15,lr/5));
    let t=r.lab!=null? r.lab : r.n; if(!t) continue;
    if(mode===2) t+=' '+fa(r.grp? grpSat(r.grp) : x.sat)+'٪';
    if(!put('r'+i,t,r.lx,r.ly,-(mode===3&&own?7:0),size,own?'#fff4d6':'#d9dde3',own?600:400)) continue;
    if(mode===3 && own && z>3.2){ const eb=x.eb.length, mb=x.mb.length; put('q'+i,UI.airV&&UI.airTxt?UI.airTxt(i):'اقتصادی '+fa(eb)+'/'+fa(E.econSlots(i))+' · نظامی '+fa(mb)+'/'+fa(E.milSlots?E.milSlots(i):D.MIL_SLOTS)+' · راه '+fa(x.inf),r.lx,r.ly,8,Math.max(8,size-3),'#9fd3ff',400,true); }
  }
}

/* ───── یگان‌ها روی نقشه ───── */
let tokens=[];
function stacks(){ const m={}, av=mode===3&&UI.airV; if(av&&UI.adStacks) UI.adStacks().forEach(q=>{ m['ad'+q.r]=q; }); S.U.forEach(u=>{ if(u.k!=='div' && mode!==3 && mode!==4) return; if(av&&u.k!=='sq') return; if(u.sz!=null) return; if(UI.isMoving && UI.isMoving(u)) return; const key=u.r+'|'+u.o+'|'+u.k; (m[key]=m[key]||{r:u.r,o:u.o,k:u.k,u:[]}).u.push(u); }); return Object.values(m); }
/* در زوم دور، نشان‌های نزدیک به هم یک خوشه می‌شوند. هر گروه فقط یک نشان دارد: هنگام خوشه شدن نرم به آن می‌رسد و محو می‌شود، هنگام جدا شدن از همان‌جا بیرون می‌آید */
const CLZ=2.0, TK=new Map(), CK=new Map();
/* هر یگان پلاک خودش را دارد: سپر زمینی، دایرهٔ بال‌دار هوایی، شش‌ضلعی دریایی. رنگ درون پلاک طرف را نشان می‌دهد */
const PLK={div:'land',sq:'air',nv:'sea',ad:'sqon'}, PLI={}, PLT={};
function plImg(n){ let i=PLI[n]; if(!i){ i=PLI[n]=new Image(); i.onload=()=>{ dirty=true; }; if(window.SKIN&&SKIN[n]) i.src=SKIN[n]; } return i.complete&&i.naturalWidth?i:null; }
function plTint(n,t){ const im=plImg(n); if(!im) return im; const k=n+(t||''); if(PLT[k]) return PLT[k]; const c=document.createElement('canvas'); c.width=im.naturalWidth; c.height=im.naturalHeight; const g=c.getContext('2d'); g.drawImage(im,0,0); g.globalCompositeOperation='source-atop'; if(t){ g.fillStyle=t; g.fillRect(0,0,c.width,c.height); }
  /* درون پلاک تیره‌تر می‌شود تا تصویر یگان خوانا بماند */ const w=c.width,h=c.height,q=g.createRadialGradient(w/2,h/2,0,w/2,h/2,h*.42), a=n==='land'?.78:.5; q.addColorStop(0,'rgba(6,10,14,'+a+')'); q.addColorStop(.72,'rgba(6,10,14,'+a*.86+')'); q.addColorStop(1,'rgba(6,10,14,0)'); g.fillStyle=q; g.fillRect(0,0,w,h); return PLT[k]=c; }
/* تصویر یگان روشن‌تر از اصل، یک بار ساخته می‌شود */
const ICB={}; function icB(k){ if(ICB[k]) return ICB[k]; const im=UI.unitImg&&UI.unitImg(k); if(!im||!im.complete||!im.naturalWidth) return null; const c=document.createElement('canvas'); c.width=c.height=96; const g=c.getContext('2d'), z=96/Math.max(im.naturalWidth,im.naturalHeight), w=im.naturalWidth*z, h=im.naturalHeight*z; g.drawImage(im,(96-w)/2,(96-h)/2,w,h); g.globalCompositeOperation='lighter'; g.globalAlpha=.75; g.drawImage(im,(96-w)/2,(96-h)/2,w,h); return ICB[k]=c; }
UI.plateW=(k,h)=>k==='div'?h*.83:k==='nv'?h*.9:h;
UI.plate=function(c,k,ic,x,y,h,o){ o=o||{}; const im=plTint(PLK[k]||'land',o.tint); if(o.on){ c.save(); c.shadowColor='#fff'; c.shadowBlur=9; } if(im){ const w=k==='sq'?h*im.width/im.height:UI.plateW(k,h); c.drawImage(im,x-w/2,y-h/2,w,h); if(o.on) c.drawImage(im,x-w/2,y-h/2,w,h); } else { c.fillStyle='rgba(12,16,22,.9)'; c.beginPath(); c.arc(x,y,h/2,0,7); c.fill(); } if(o.on) c.restore();
  const ib=icB(ic); if(ib){ const z=h*(k==='div'?.84:k==='nv'?.86:.8); c.drawImage(ib,x-z/2,y-z/2-(k==='div'?h*.03:0),z,z); } else if(UI.drawIcon){ const z=h*(k==='div'?.7:.74)/24; c.save(); c.translate(x,y-(k==='div'?h*.03:0)); c.scale(z,z); UI.drawIcon(c,ic,0,0,o.col,true); c.restore(); }
  if(o.n!=null){ const t=String(o.n), bw=Math.max(14,t.length*6+7), bx=x+h*.3, by=y+h*.36; c.fillStyle='#0b1420'; c.strokeStyle=o.col||'#d6a72c'; c.lineWidth=1.4; roundRectOn(c,bx-bw/2,by-7,bw,14,7); c.fill(); c.stroke(); c.font='800 10px Vazirmatn, Tahoma'; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle='#fff'; c.fillText(t,bx,by+.5); } };
function roundRectOn(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
UI.tintOf=col=>col==='#d23b3b'||col==='#e0433a'?'rgba(214,30,24,.42)':col==='#2f7fe0'?'rgba(40,110,235,.36)':col===IRC?null:'rgba(120,125,135,.4)';
const PH=()=>cam.z<CLZ?31:37, stepW=(k,h)=>UI.plateW(k,h)-1, chipW=(k,n)=>{ const h=PH(); return UI.plateW(k,h)+(n-1)*stepW(k,h)+6; };
function chip(k,s,cx,cy,a,o){ const kk=o.k||'div', h=PH(), n=o.kinds.length, pw=UI.plateW(kk,h), st=stepW(kk,h), H=h+(o.str!=null?6:0), y0=cy-H/2, W=pw+(n-1)*st, x0=cx-W/2; ctx.globalAlpha=a;
  for(let j=n-1;j>=0;j--){ const x=cx+W/2-pw/2-j*st, c=o.unk?'؟':o.kn&&n>1?(o.kn[j]>1?fa(o.kn[j]):null):(o.n==='۱'?null:o.n); UI.plate(ctx,kk,o.kinds[j],x,y0+h/2,h,{tint:UI.tintOf(o.col),col:o.col,on:o.on,n:c}); }
  if(o.str!=null){ const bw=Math.min(W-8,26+(n-1)*st), bx=cx-bw/2, by=y0+h+1; ctx.fillStyle='rgba(8,12,18,.85)'; ctx.fillRect(bx-1,by-1,bw+2,6); ctx.fillStyle=o.col; ctx.fillRect(bx,by,bw*o.str/100,2); ctx.fillStyle='#7fd0ff'; ctx.fillRect(bx,by+2.4,bw*o.org/100,1.6); }
  ctx.globalAlpha=1; return {x0,y0,w:W,h:H,k:kk}; }
const uKinds=(L,m)=>{ const c={}; L.forEach(s=>s.u.forEach(u=>{ const k=s.k==='div'?'div:'+(u.tpl||'inf'):s.k; c[k]=(c[k]||0)+1; })); const K=Object.keys(c).sort((a,b)=>c[b]-c[a]).slice(0,m); K.cnt=K.map(k=>c[k]); return K; };
const SK2={};
/* ناوگروه روی نشان دیگر نمی‌نشیند؛ نرم به نزدیک‌ترین جای خالی می‌رود */
UI.busyT=[]; UI.free=function(key,sx,sy,own){ if(own) UI.busyT=UI.busyT.filter(t=>t.key!==key); const busy=UI.busyT, hw=PH()*.45+3, hh=PH()/2+5, hit=(x,y)=>busy.some(t=>x+hw>t.x0&&x-hw<t.x0+t.w&&y+hh>t.y0&&y-hh<t.y0+t.h); let ox=0,oy=0; if(hit(sx,sy)) o: for(let d=8;d<=96;d+=8) for(let q=0;q<12;q++){ const a=q*.5236, X=Math.cos(a)*d, Y=Math.sin(a)*d; if(!hit(sx+X,sy+Y)){ ox=X; oy=Y; break o; } } const o=SK2[key]||(SK2[key]={x:ox,y:oy}); const q=Math.min(1,Math.max(1.2,dtDr*240)/(Math.hypot(ox-o.x,oy-o.y)||1)); o.x+=(ox-o.x)*q; o.y+=(oy-o.y)*q; if(q<1) moreFr=true; if(own){ const h=PH(); busy.push({x0:sx+o.x-h*.45,y0:sy+o.y-h/2,w:h*.9,h:h+2,key}); } return [sx+o.x,sy+o.y]; };
const OFFK={div:[0,26],sq:[0,-34],nv:[56,-8],ad:[-50,-6]}, PRI={nv:0,div:1,ad:2,sq:3};
/* نشان‌های زمینی، هوایی، دریایی و پدافند با فاصلهٔ لمس از هم می‌ایستند */
function spread(L){ L.sort((a,b)=>PRI[a.k]-PRI[b.k]); for(let n=0;n<18;n++){ let mv=0; for(let i=1;i<L.length;i++) for(let j=0;j<i;j++){ const a=L[i], b=L[j], dx=a.x-b.x, dy=a.y-b.y, gx=a.k!==b.k?12:4, gy=a.k!==b.k?10:2, ox=(a.w+b.w)/2+gx-Math.abs(dx), oy=(a.h+b.h)/2+gy-Math.abs(dy); if(ox<=0||oy<=0) continue; mv=1; const s=a.k===b.k?.5:1; if(oy<=ox){ const sh=b.k==='nv'&&a.k!=='nv'&&(a.ay!=null?a.ay:a.g[0].ay)<=b.y+4; /* کنار بندر، نیروی زمینی و هوایی به سوی خشکی می‌روند نه دریا */ const q=(sh||dy<0||(!dy&&a.k==='sq')?-1:1)*((sh?(a.h+b.h)/2+gy+dy:oy)+.5); a.y+=q*s; if(s<1) b.y-=q*s; } else { const q=(dx<0?-1:1)*(ox+.5); a.x+=q*s; if(s<1) b.x-=q*s; } } if(!mv) return; }
  /* اگر هنوز جا تنگ است، نزدیک‌ترین جای خالی */ const hit=(a,x,y,i)=>{ for(let j=0;j<L.length;j++){ if(j===i) continue; const b=L[j]; if(j>i&&PRI[b.k]!==PRI[a.k]) continue; if((a.w+b.w)/2+4>Math.abs(x-b.x)&&(a.h+b.h)/2+3>Math.abs(y-b.y)) return true; } return false; };
  for(let i=1;i<L.length;i++){ const a=L[i]; if(!hit(a,a.x,a.y,i)) continue; o: for(let d=10;d<120;d+=10) for(let q=0;q<16;q++){ const x=a.x+Math.cos(q*.3927-1.5708)*d, y=a.y+Math.sin(q*.3927-1.5708)*d; if(!hit(a,x,y,i)){ a.x=x; a.y=y; break o; } } } }
function drawUnits(){ tokens=[]; const k=1-Math.exp(-dtDr*13), far=cam.z<CLZ, items=[], per={}; if(mode!==2) for(const s of stacks()){ const ally=E.status(s.o)==='ally', mine=s.o==='IRN', en=E.enemy(s.o)||s.o==='REB'||s.o==='ISIS';
    if(!(mine||ally||((en||s.o==='USA'||cam.z>2.5)&&(!E.seeAt||E.seeAt(s.r,s.o))))) continue; const r=REG[s.r], pt=s.k==='nv'&&UI.portPt&&UI.portPt(s.r), [ax,ay]=pt?toS(pt[0],pt[1]):toS(r.lx,r.ly); if(ax<-60||ax>VW+60||ay<-60||ay>VH+60) continue;
    const it={s,key:s.r+'|'+s.o+'|'+s.k,ax,ay,mine,cat:mine?'m':ally?'a':en?'e':'o',known:mine||ally||!E.seeCnt||E.seeCnt(s.r,s.o),col:mine?IRC:en?'#d23b3b':ally?'#2f7fe0':'#8a8f98',al:1};
    it.pt=pt; const of=pt?[0,8]:OFFK[s.k]||OFFK.div, n=(per[s.r+s.k]=(per[s.r+s.k]||0)+1)-1; it.x=ax+of[0]; it.y=ay+of[1]*(far?.6:1)+(s.k==='div'&&mine?18*Math.max(0,Math.min(1,(cam.z-2.7)/.6)):0)+n*28; if(!far){ const q=UI.m3&&UI.m3.plate&&UI.m3.plate(s); if(q){ it.x=q[0]; it.y=q[1]; } } items.push(it); }
  const cl=[]; if(far){ const used=new Array(items.length).fill(false), R=48; for(let i=0;i<items.length;i++){ if(used[i]) continue; const g=[items[i]]; used[i]=true; for(let j=i+1;j<items.length;j++){ if(used[j]||items[j].cat!==items[i].cat||items[j].s.k!==items[i].s.k) continue; if(Math.hypot(items[j].x-items[i].x,items[j].y-items[i].y)<R){ used[j]=true; g.push(items[j]); } }
      let cx=g.reduce((a,q)=>a+q.x,0)/g.length, cy=g.reduce((a,q)=>a+q.y,0)/g.length; cx=Math.max(26,Math.min(VW-92,cx)); cy=Math.max(16,cy); g.forEach(q=>{ q.x=cx; q.y=cy; if(g.length>1) q.al=0; }); if(g.length>1) cl.push({g,cx,cy,x:cx,y:cy,k:g[0].s.k,w:g[0].s.k==='div'?62:g[0].s.k==='sq'?62:40,key:g[0].key}); } }
  /* پلاک‌ها روی هم نمی‌افتند */ items.forEach(it=>{ it.k=it.s.k; it.kd=it.known||it.k!=='div'?uKinds([it.s],far?2:5):['div:inf']; it.w=chipW(it.k,it.kd.length)+(it.k==='sq'?PH()*.8:0); it.h=PH()+6; }); cl.forEach(c=>{ c.h=PH(); }); { const L=items.filter(q=>q.al).concat(cl); spread(L); cl.forEach(c=>{ c.cx=c.x; c.cy=c.y; c.g.forEach(q=>{ q.x=c.x; q.y=c.y; }); }); }
  const settle=(o,x,y,a)=>{ if(o.a==null){ o.a=0; o.dx=x; o.dy=y; } if(o.a<.06&&a>0){ o.dx=x; o.dy=y; } { /* هیچ نشانی نمی‌پرد؛ تندترین جابه‌جایی ۲۴۰ پیکسل در ثانیه */ const mx=(x-o.dx)*k, my=(y-o.dy)*k, q=Math.min(1,Math.max(1.2,dtDr*240)/(Math.hypot(mx,my)||1)); o.dx+=mx*q; o.dy+=my*q; } o.a+=(a-o.a)*k; if(Math.abs(x-o.dx)+Math.abs(y-o.dy)<.3){ o.dx=x; o.dy=y; } else moreFr=true; if(Math.abs(a-o.a)<.02) o.a=a; else moreFr=true; };
  for(const it of items){ let o=TK.get(it.key); if(!o) TK.set(it.key,o={}); o.on=frN; settle(o,it.x-it.ax,it.y-it.ay,it.al); const kinds=it.kd, w=it.w; o.pt=it.pt; o.w=o.w==null?w:o.w+(w-o.w)*k; if(Math.abs(w-o.w)>.4) moreFr=true; o.r=it.s.r;
    const L=it.s.u; o.d={h:26,k:it.k,col:it.col,mine:it.mine,kinds,kn:it.known?kinds.cnt:null,unk:!it.known,n:it.known?fa(L.length):'؟',on:!!(sel&&sel.key===it.key),str:L.reduce((a,u)=>a+u.str,0)/L.length,org:L.reduce((a,u)=>a+u.org,0)/L.length};
    if(o.a>.03){ const b=chip(it.key,it.s,it.ax+o.dx,it.ay+o.dy,o.a,{...o.d,w:o.w}); if(it.al) tokens.push({...b,s:it.s,key:it.key}); } }
  for(const [key,o] of TK) if(o.on!==frN){ o.a+=(0-o.a)*k; if(o.a<.04||!o.d){ TK.delete(key); continue; } moreFr=true; const [x,y]=o.pt?toS(o.pt[0],o.pt[1]):toS(REG[o.r].lx,REG[o.r].ly); chip(key,null,x+o.dx,y+o.dy,o.a,{...o.d,w:o.w}); }
  for(const c of cl){ let o=CK.get(c.key); const l=c.g[0]; if(!o) CK.set(c.key,o={}); o.on=frN; settle(o,c.cx-l.ax,c.cy-l.ay,1); o.r=l.s.r; o.pt=l.pt; const n=c.g.reduce((a,q)=>a+q.s.u.length,0); const ck=l.k==='div'&&!c.g.every(q=>q.known)?['div:inf']:uKinds(c.g.map(q=>q.s),l.k==='div'?2:1); o.d={w:22+ck.length*22+(n>99?8:0),h:24,r:7,k:l.k,col:l.col,mine:l.mine,kinds:ck,kn:ck.cnt,unk:!c.g.every(q=>q.known),n:c.g.every(q=>q.known)?fa(n):'؟'}; const b=chip(c.key,null,l.ax+o.dx,l.ay+o.dy,o.a,o.d); tokens.push({...b,cluster:{x:l.ax+o.dx,y:l.ay+o.dy},s:l.s}); }
  for(const [key,o] of CK) if(o.on!==frN){ o.a+=(0-o.a)*k; if(o.a<.04){ CK.delete(key); continue; } moreFr=true; const [x,y]=o.pt?toS(o.pt[0],o.pt[1]):toS(REG[o.r].lx,REG[o.r].ly); chip(key,null,x+o.dx,y+o.dy,o.a,o.d); }
  if(mode===2||(mode===3&&UI.airV)) return;
  // ناوگروه‌ها روی دریا
  if(D.SEA){ const SE=D.SEA, grp={}; const pos=u=>UI.seaPos(u.sz,u.sp&&u.sp.length?u.sp[0]:null,1-Math.max(0,u.sleg-UI.dayFrac())/Math.max(1,u.slegT));
    S.U.forEach(u=>{ if(u.k!=='nv'||u.sz==null||u.o!=='IRN') return; const mv=u.sp&&u.sp.length; const key=mv?'mv|'+S.U.indexOf(u):'sea|'+u.sz; (grp[key]=grp[key]||{key,o:'IRN',k:'nv',r:null,sz:u.sz,u:[],p:pos(u)}).u.push(u); });
    const list=Object.values(grp); (E.enemyFleets?E.enemyFleets():[]).filter(f=>(!E.seaSee||E.seaSee(f.z)) && !(S.wf||[]).some(w=>w.t===f.t)).forEach(f=>list.push({key:'en|'+f.t,o:f.t,k:'nv',r:null,sz:f.z,u:[{str:Math.min(100,f.n*10),org:60}],n:Math.max(1,Math.round(f.n)),p:UI.seaOff(f.z,18,10),enemy:1}));
    // مسیر
    ctx.setLineDash([4,5]); ctx.lineWidth=1.5; ctx.strokeStyle='rgba(140,210,255,.8)';
    S.U.forEach(u=>{ if(u.k!=='nv'||u.o!=='IRN'||u.sz==null||!(u.sp&&u.sp.length)) return; ctx.beginPath(); let [x,y]=toS(...pos(u)); ctx.moveTo(x,y); let z0=u.sz, e0=1-Math.max(0,u.sleg-UI.dayFrac())/Math.max(1,u.slegT); u.sp.forEach(z=>{ for(let q=0;q<=1;q+=.05) if(q>=e0){ const w=UI.seaPos(z0,z,q,1), [a,b]=toS(w[0],w[1]); ctx.lineTo(a,b); } z0=z; e0=0; }); if(u.dockAt!=null){ const [a,b]=toS(REG[u.dockAt].lx,REG[u.dockAt].ly); ctx.lineTo(a,b); } ctx.stroke(); });
    ctx.setLineDash([]);
    const busy=UI.busyT=tokens.slice(); list.sort((a,b)=>(a.enemy||0)-(b.enemy||0)); list.forEach(s=>{ let [sx,sy]=toS(s.p[0],s.p[1]); sy+=6; { const q=UI.m3&&UI.m3.plate&&UI.m3.plate(s), f=ss(6,7.4,cam.z); if(q){ sx+=(q[0]-sx)*f; sy+=(q[1]-sy)*f; } } if(sx<-30||sx>VW+30||sy<-30||sy>VH+30) return;
      [sx,sy]=UI.free(s.key,sx,sy);
      const col=s.enemy?'#d23b3b':IRC, h=PH(), w=UI.plateW('nv',h), x0=sx-w/2, y0=sy-h/2; const on=sel&&sel.key===s.key;
      const str=s.u.reduce((a,u)=>a+u.str,0)/s.u.length, num=s.n||s.u.length; UI.plate(ctx,'nv','nv',sx,sy,h,{tint:UI.tintOf(col),col,on,n:(s.enemy&&E.seaCnt&&!E.seaCnt(s.sz))?'؟':num>1?fa(num):null}); ctx.fillStyle='rgba(8,12,18,.85)'; ctx.fillRect(sx-14,y0+h,28,4); ctx.fillStyle=col; ctx.fillRect(sx-13,y0+h+1,26*str/100,2);
      if(s.u.some(u=>u._bat>0)){ ctx.font='15px sans-serif'; ctx.fillText('💥',sx+22,sy-10); }
      busy.push({x0,y0,w,h:h+4,s,key:s.key}); if(!s.enemy) tokens.push(busy[busy.length-1]); }); }
  // مسیر لشکرهای من
  ctx.setLineDash([5,4]); ctx.lineWidth=1.6;
  if(!UI.drawPaths) S.U.forEach(u=>{ if(u.o!=='IRN'||!u.path.length) return; ctx.strokeStyle= u.atk>=0?'#ff6b5a':'#ffe08a'; ctx.beginPath(); let [x,y]=toS(REG[u.r].lx,REG[u.r].ly); ctx.moveTo(x,y); u.path.forEach(j=>{ const [a,b]=toS(REG[j].lx,REG[j].ly); ctx.lineTo(a,b); }); ctx.stroke(); });
  ctx.setLineDash([]);
  // نبرد
  if(!UI.drawPaths) S.R.forEach((x,i)=>{ if(x._bat>0){ const [sx,sy]=toS(REG[i].lx,REG[i].ly); ctx.font='16px sans-serif'; ctx.fillText('💥',sx+20,sy-8); } });
}
function roundRect(x,y,w,h,r){ ctx.beginPath(); ctx.moveTo(x+r,y); ctx.arcTo(x+w,y,x+w,y+h,r); ctx.arcTo(x+w,y+h,x,y+h,r); ctx.arcTo(x,y+h,x,y,r); ctx.arcTo(x,y,x+w,y,r); ctx.closePath(); }

/* ───── لایهٔ دریاها ───── */
let seaZ=null;
function buildSea(){ const SE=D.SEA; if(!SE) return; const w=SE.w,h=SE.h; seaZ=new Int8Array(w*h).fill(-1);
  const al='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
  SE.rle.forEach((row,y)=>{ if(!row&&y){ seaZ.copyWithin(y*w,(y-1)*w,y*w); return; } let x=0; row.split(',').forEach(t=>{ const v=t[0]==='_'?-1:al.indexOf(t[0]), n=+t.slice(1); seaZ.fill(v,y*w+x,y*w+x+n); x+=n; }); }); }
/* راه آبی میان دو دریا: از روی شبکه، بدون عبور از خشکی */
const LEG={}; function seaLeg(a,b){ const k=a+'_'+b; if(LEG[k]) return LEG[k]; const N=D.SEANET, L=D.SEA.lab, q=N&&(N.leg[k]||N.leg[b+'_'+a]); let p; if(q){ p=[]; let x=0,y=0; for(let i=0;i<q.length;i+=2){ x+=q[i]; y+=q[i+1]; p.push([x/10,y/10]); } if(!N.leg[k]) p.reverse(); const A=L[a]; const d=Math.round((A[0]-p[0][0])/4000)*4000; if(d) p.forEach(z=>z[0]+=d); } else { let bx=L[b][0]; if(Math.abs(bx-L[a][0])>2000) bx+=bx<L[a][0]?4000:-4000; p=[[L[a][0],L[a][1]],[bx,L[b][1]]]; }
  const c=[0]; for(let i=1;i<p.length;i++) c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return LEG[k]={p,c,L:c[c.length-1]||1}; }
UI.seaPos=function(a,b,t,lin){ const L=D.SEA.lab; if(b==null) return [L[a][0],L[a][1],0]; t=Math.max(0,Math.min(1,t)); const e=lin?t:t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2, g=seaLeg(a,b), s=e*g.L; let i=0; while(i<g.c.length-2&&g.c[i+1]<s) i++; const p=g.p[i], q=g.p[i+1], u=(s-g.c[i])/((g.c[i+1]-g.c[i])||1); return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u,Math.atan2(q[1]-p[1],q[0]-p[0])]; };
/* جای ناوگان کنار مرکز دریا، فقط اگر آنجا هم همان دریاست */
UI.seaOff=(z,dx,dy)=>{ const L=D.SEA.lab[z]; for(const m of [1,.5,.25]) if(seaAt(L[0]+dx*m,L[1]+dy*m)===z) return [L[0]+dx*m,L[1]+dy*m]; return [L[0],L[1]]; };
function seaAt(wx,wy){ const SE=D.SEA; if(!seaZ&&SE) buildSea(); if(!seaZ) return -1; const x=Math.floor(wx/SE.sc), y=Math.floor(wy/SE.sc); if(x<0||y<0||x>=SE.w||y>=SE.h) return -1; return seaZ[y*SE.w+x]; }
UI.seaAt=seaAt;

/* ───── رسم ───── */
// لایهٔ زمین (رنگ مناطق، مرزها، انتخاب) در مختصات نقشه؛ px اندازهٔ یک پیکسل صفحه در واحد نقشه
function drawLand(ctx,rect,px){ const [wx0,wy0,wx1,wy1]=rect; const zz=1/px;
  const tgts = target? target.set : null; const za=1-.4*ss(5,13,zz)-.25*ss(22,46,zz), base=mode===1?0.22:mode===4?0.5:mode===3?0.38:0.62; const sn=sel&&sel.k==='div'&&sel.r!=null?new Set(REG[sel.r].nb):null;
  for(let i=0;i<NR;i++){ const b=REG[i].bb; if(b[2]<wx0||b[0]>wx1||b[3]<wy0||b[1]>wy1) continue;
    ctx.globalAlpha=alphaOf(i)*base*za; ctx.fillStyle=fillOf(i); ctx.fill(RP[i]);
    const x=S.R[i]; if(x.c!==x.o && (mode===1||mode===4||mode===3)){ ctx.globalAlpha=0.55; ctx.fillStyle=hatch(ctx, mode===4? ST_COL[E.status(x.o)] : tagColor(x.o)); ctx.fill(RP[i]); }
    if(sn&&sn.has(i)){ const en=E.enemy(x.c); if(en||E.passable(x.c)||x.c==='IRN'){ ctx.globalAlpha=en?.36:.16; ctx.fillStyle=en?'#ff3b3b':'#5fd38a'; ctx.fill(RP[i]); ctx.globalAlpha=1; ctx.lineWidth=(en?2.4:1.4)/zz; ctx.strokeStyle=en?'#ff6b5a':'#7fe0a0'; ctx.stroke(RP[i]); } }
    if(tgts && tgts.has(i)){ ctx.globalAlpha=0.45; ctx.fillStyle='#ff3b3b'; ctx.fill(RP[i]); }
  }
  ctx.globalAlpha=1;
  if(zz>1.2){ ctx.globalAlpha=ss(1.2,2.2,zz); ctx.lineWidth=0.6/zz*Math.min(2,zz/1.6); ctx.strokeStyle='rgba(0,0,0,.35)'; ctx.stroke(landB()); ctx.globalAlpha=1; }
  ctx.lineWidth=1.3/zz; ctx.strokeStyle='rgba(8,10,14,.9)'; ctx.stroke(UI.CTRYL);
  // مرز ایران
  if(UI.IRL){ const ib=UI.IRL; ctx.lineWidth=5/zz; ctx.strokeStyle='rgba(70,32,0,.6)'; ctx.stroke(ib); ctx.lineWidth=2.6/zz; ctx.strokeStyle='#ffd766'; ctx.stroke(ib); }
  if(sel && sel.r!=null){ ctx.lineWidth=2.5/zz; ctx.strokeStyle='#fff'; ctx.stroke(RP[sel.r]); }
  if(flash!=null){ ctx.lineWidth=3/zz; ctx.strokeStyle='#ff5'; ctx.stroke(RP[flash]); }
}
UI.ss=ss; UI.tokens=()=>tokens; UI.moreFrames=()=>{ dirty=true; };
function draw(){
  if(!S) return; dirty=false;
  { const t=performance.now(); dtDr=Math.max(.004,Math.min(.12,(t-lastDr)/1000)); lastDr=t; frN++; moreFr=false; }
  ctx.setTransform(1,0,0,1,0,0); ctx.clearRect(0,0,cv.width,cv.height); if(!M3()) return; UI.m3.frame();
  ctx.setTransform(DPR,0,0,DPR,0,0);
  drawLabels(); drawSeaLabels(); flushLabels(); drawUnits(); if(moreFr) dirty=true;
  if(UI.anim()){ if(!cache.c) cache.c=document.createElement('canvas'); if(cache.c.width!==cv.width||cache.c.height!==cv.height){ cache.c.width=cv.width; cache.c.height=cv.height; } const g=cache.c.getContext('2d'); g.clearRect(0,0,cv.width,cv.height); g.drawImage(cv,0,0); cache.ok=true; }
  UI.drawHooks.forEach(f=>f(ctx));
}
const cache={c:null, ok:false}; let wasAnim=false;
function drawFx(){ if(!cache.ok){ draw(); return; } ctx.setTransform(1,0,0,1,0,0); ctx.drawImage(cache.c,0,0); ctx.setTransform(DPR,0,0,DPR,0,0); UI.drawHooks.forEach(f=>f(ctx)); }
function buildIranBorder(){ UI.IRL=new Path2D(); M.au.forEach((u,a)=>{ if(!u.length) return; const A=S.R[u[0]].c==='IRN', B=u.length>1&&S.R[u[1]].c==='IRN'; if(A!==B&&u.length>1) UI.IRL.addPath(ARCP[a]); }); }
function mapChanged(){ buildCountryBorders(); buildCountryLabels(); buildIranBorder(); dirty=true; }
E.onMapChange=mapChanged;
let lastOwn='';
function ownSig(){ let s=''; for(let i=0;i<NR;i+=1) s+=S.R[i].c.charCodeAt(0)+S.R[i].c.length; return s; }

/* ───── ورودی لمسی ───── */
const ptr=new Map(); let drag=null, pinch=null, downT=0, downP=null;
cv.addEventListener('pointerdown',e=>{ cv.setPointerCapture(e.pointerId); fly=zoomTo=null; ptr.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(ptr.size===1){ drag={x:e.offsetX,y:e.offsetY,g:grab(e.offsetX,e.offsetY),moved:0}; downT=performance.now(); downP=[e.offsetX,e.offsetY]; }
  if(ptr.size===2){ const [a,b]=[...ptr.values()]; pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]), z:cam.z, g:grab((a[0]+b[0])/2,(a[1]+b[1])/2)}; drag=null; } });
cv.addEventListener('pointermove',e=>{ if(!ptr.has(e.pointerId)) return; ptr.set(e.pointerId,[e.offsetX,e.offsetY]);
  if(pinch && ptr.size===2){ const [a,b]=[...ptr.values()]; const d=Math.hypot(a[0]-b[0],a[1]-b[1]); cam.z=pinch.z*d/pinch.d; hold(pinch.g,(a[0]+b[0])/2,(a[1]+b[1])/2); return; }
  if(drag){ const dx=e.offsetX-drag.x, dy=e.offsetY-drag.y; drag.moved=Math.max(drag.moved,Math.abs(dx)+Math.abs(dy)); if(drag.moved>6) hold(drag.g,e.offsetX,e.offsetY); } });
const endP=e=>{ const wasTap = drag && drag.moved<8 && performance.now()-downT<500 && ptr.size===1; ptr.delete(e.pointerId); if(pinch&&ptr.size===1){ const [q]=[...ptr.values()]; drag={x:q[0],y:q[1],g:grab(q[0],q[1]),moved:9}; } if(ptr.size<2) pinch=null; if(wasTap) tap(downP[0],downP[1]); if(!ptr.size) drag=null; };
cv.addEventListener('pointerup',endP); cv.addEventListener('pointercancel',e=>{ ptr.delete(e.pointerId); drag=null; pinch=null; });
cv.addEventListener('wheel',e=>{ e.preventDefault(); fly=null; const same=zoomTo&&Math.hypot(zoomTo.sx-e.offsetX,zoomTo.sy-e.offsetY)<4; const z=Math.max(minZ(),Math.min(UI.maxZ||40,(zoomTo?zoomTo.z:cam.z)*Math.exp(-e.deltaY*0.0015))); zoomTo={z,sx:e.offsetX,sy:e.offsetY,g:same?zoomTo.g:grab(e.offsetX,e.offsetY)}; },{passive:false});
function regionAt(sx,sy){ const [wx,wy]=toW(sx,sy); for(let i=0;i<NR;i++){ const b=REG[i].bb; if(wx<b[0]||wx>b[2]||wy<b[1]||wy>b[3]) continue; if(ctx.isPointInPath(RP[i],wx,wy)) return i; } return -1; }
function tap(sx,sy){
  /* نزدیک‌ترین نشان به انگشت انتخاب می‌شود، نه اولین نشان */
  const bx=(t,p)=>{ const dx=Math.max(t.x0-sx,0,sx-t.x0-t.w), dy=Math.max(t.y0-sy,0,sy-t.y0-t.h), d=Math.hypot(dx,dy); return d<=p? d+Math.hypot(sx-t.x0-t.w/2,sy-t.y0-t.h/2)*.02 : 1e9; }; let bt=null, bd=1e9; for(const t of (UI.mvTokens||[])){ const d=bx(t,10); if(d<bd){ bd=d; bt=t; } } for(const t of tokens){ if(!t.cluster&&t.s.o!=='IRN') continue; const d=bx(t,10); if(d<bd){ bd=d; bt=t; } }
  for(const t of (UI.extraTaps||[])){ const d=Math.hypot(sx-t.x,sy-t.y); if(d<(t.r||16)&&(!bt||d*.6<bd+1||d<7)){ if(t.fn) t.fn(); else toast(t.msg); return; } }
  // ابتدا ژتون یگان
  if(bt){ const t=bt;    if(t.cluster){ const [wx,wy]=toW(t.cluster.x,t.cluster.y); flyTo(wx,wy,Math.max(CLZ+0.4,cam.z*1.9)); return; } if(t.s.k==='ad'){ openRegion(t.s.r); return; } selectStack(t.s); return; }
  ctx.setTransform(1,0,0,1,0,0);
  const i=regionAt(sx,sy);
  if(i<0){ const [wx,wy]=toW(sx,sy), z=seaAt(wx,wy); if(z<0||target) return;
    if(sel && sel.k==='nv'){ let ok=0, err=null, d=0; sel.units.forEach(u=>{ const e=E.sail(u,z); if(e) err=e; else { ok++; d=Math.max(d,(u.sp||[]).reduce((a,q,k,ar)=>a+E.seaLeg(k?ar[k-1]:u.sz,q),0)); } });
      toast(ok? fa(ok)+' ناوگروه به '+D.SEA.n[z]+' رفت'+(d?' ('+fa(d)+' روز)':'') : err); clearSel(); return; }
    const mine=S.U.filter(u=>u.o==='IRN'&&u.k==='nv'&&u.sz===z).length, en=(E.enemyFleets?E.enemyFleets():[]).filter(f=>f.z===z).map(f=>E.name(f.t));
    toast(D.SEA.n[z]+(mine?' · ناوگروه خودی: '+fa(mine):'')+(en.length?' · ناوگان دشمن: '+en.join('، '):'')); return; }
  if(target){ const tg=target; if(tg.set.has(i)){ tg.fn(i); } else toast(tg.miss||'این منطقه هدف مجاز نیست'); return; }
  if(sel && sel.units){ orderSel(i); return; }
  if(mode===3 && E.enemy(S.R[i].c)){ sel={r:i}; dirty=true; openSheet('strike', ()=>shStrike(i)); return; }
  openRegion(i);
}
/* حمله با لمس منطقهٔ دشمن روی نقشهٔ نظامی */
function strikeInfo(i){ const sq=S.U.filter(u=>u.o==='IRN'&&u.k==='sq'&&E.dist(u.home,i)<=D.U.sq.range);
  const nv=REG[i].coast? S.U.filter(u=>u.o==='IRN'&&u.k==='nv'&&(E.navReach?E.navReach(u,i):E.dist(u.home,i)<=D.U.nv.range)) : [];
  const mt=new Set(E.mslTargets()); return {sq, nv, msl: mt.has(i)&&S.msl>0}; }
function shStrike(i){ const x=S.R[i], I=strikeInfo(i); let h='<div class="card"><div class="row"><b>'+REG[i].n+'</b><span>'+E.name(x.c)+' · در جنگ</span></div>';
  h+='<div class="actc">'+btn('strk:air:'+i,'✈ بمباران هوایی ('+fa(I.sq.length)+' اسکادران · ۱ قدرت)','',!I.sq.length)+'<div class="ad">'+(I.sq.length?'جنگنده‌های در برد این منطقه را بمباران می‌کنند و توان و روحیهٔ نیروهای آن پایین می‌آید.':'هیچ اسکادرانی در برد ۱۵۰۰ کیلومتری نیست. پایگاه هوایی نزدیک‌تر بساز یا اسکادران را جابه‌جا کن.')+'</div></div>';
  h+='<div class="actc">'+btn('strk:nav:'+i,'⚓ حملهٔ دریایی و محاصره ('+fa(I.nv.length)+' ناوگروه · ۱ قدرت)','',!I.nv.length)+'<div class="ad">'+(!REG[i].coast?'این منطقه ساحل ندارد.':I.nv.length?'ناوگروه‌ها ساحل را محاصره و بمباران می‌کنند و تجارت دشمن کم می‌شود.':'ناوگروهی در دریای کنار این ساحل نیست.')+'</div></div>';
  h+='<div class="actc">'+btn('strk:msl:'+i,'🚀 حملهٔ موشکی ('+fa(Math.min(S.msl,25,E.mslLeft()))+' موشک · ۱ قدرت)','danger',!I.msl||!E.mslLeft())+'<div class="ad">'+(I.msl?'هر پایگاه موشکی روزی ۸ پرتاب دارد؛ امروز '+fa(E.mslLeft())+' پرتاب مانده است.':'این منطقه بیرون از برد موشک‌هاست یا موشک نداری.')+'</div></div>';
  if(UI.drAct) h+=UI.drAct(i);
  h+=btn('strk:info:'+i,'جزئیات منطقه','ghost sm')+'</div>';
  return ['حمله به '+REG[i].n, h]; }

function selectStack(s){ sel={key:s.key||(s.r+'|'+s.o+'|'+s.k), r:s.r, sz:s.sz, units:s.u.slice(), k:s.k}; showSelBar(); dirty=true; }
function orderSel(i){
  if((sel.k==='sq'||sel.k==='nv') && E.enemy(S.R[i].c)){ const t=sel.k==='sq'?'bomb':'block'; let ok=0, err=null; sel.units.forEach(u=>{ const e=E.setMission(u,t,i); if(e) err=e; else ok++; });
    toast(ok? fa(ok)+(sel.k==='sq'?' اسکادران برای بمباران ':' ناوگروه برای محاصرهٔ ')+REG[i].n+' رفت' : err); if(ok&&UI.fxStrike) UI.fxStrike(sel.k==='sq'?'air':'naval',i,sel.units); clearSel(); return; }
  if(sel.k==='nv' && E.dock){ let ok=0, err=null; sel.units.forEach(u=>{ const e=E.dock(u,i); if(e) err=e; else ok++; }); toast(ok? fa(ok)+' ناوگروه راهی بندر '+REG[i].n+' شد' : err); clearSel(); return; }
  if(sel.k!=='div'){ // اسکادران/ناوگروه: انتقال پایگاه
    let ok=0, err=null; sel.units.forEach(u=>{ const e=E.rebase(u,i); if(e) err=e; else ok++; }); toast(ok? fa(ok)+' یگان به پایگاه '+REG[i].n+' منتقل شد' : err); clearSel(); return; }
  let ok=0, err=null; sel.units.forEach(u=>{ const e=E.order(u,i); if(e) err=e; else ok++; });
  if(ok){ const d=Math.round(sel.units[0].path.reduce((a,j,k,arr)=>a+E.legDays(sel.units[0], k?arr[k-1]:sel.units[0].r, j),0));
    toast(fa(ok)+' لشکر به سوی '+REG[i].n+' حرکت کرد'+(d?' (حدود '+fa(d)+' روز)':'')); clearSel(); }
  else toast(err);
  dirty=true; }
function clearSel(){ sel=null; $('#selbar').hidden=true; dirty=true; }
function showSelBar(){ const n=sel.units.length; const nm = sel.k==='div'?'لشکر':sel.k==='sq'?'اسکادران':'ناوگروه';
  $('#selbar').hidden=false;
  $('#selbar .t').textContent = fa(n)+' '+nm+' در '+(sel.r!=null?REG[sel.r].n:D.SEA.n[sel.sz])+' انتخاب شد. '+(sel.k==='div'?'قدرت '+fa(sel.units.reduce((a,u)=>a+u.str,0)/n)+'٪ · روحیه '+fa(sel.units.reduce((a,u)=>a+u.org,0)/n)+'٪'+(E.rankName?' · درجه '+E.rankName(sel.units.slice().sort((a,b)=>(b.xp||0)-(a.xp||0))[0]):'')+'. مقصد را لمس کن؛ منطقهٔ قرمز یعنی حمله.':sel.k==='nv'?'دریا را لمس کن تا برود، یا بندر خودی را برای پهلو گرفتن.':'پایگاه تازه را لمس کن یا مأموریت بده.');
  { let k=$('#selbar .kinds'); if(!k){ k=document.createElement('div'); k.className='kinds'; $('#selbar').insertBefore(k,$('#selbar .half')); k.onclick=e=>{ const b=e.target.closest('[data-k]'); if(!b||!sel) return; const A=sel.all||sel.units; sel.all=A; sel.kf=b.dataset.k; sel.units=b.dataset.k==='*'?A.slice():A.filter(u=>(u.tpl||'inf')===b.dataset.k); showSelBar(); dirty=true; }; }
    const A=(sel.all||sel.units).filter(u=>S.U.includes(u)), T={}; if(sel.k==='div') A.forEach(u=>{ const q=u.tpl||'inf'; T[q]=(T[q]||0)+1; }); const K=Object.keys(T); k.hidden=K.length<2; if(K.length>1) k.innerHTML='<button data-k="*" class="'+(!sel.kf||sel.kf==='*'?'on':'')+'">همه</button>'+K.map(q=>'<button data-k="'+q+'" class="'+(sel.kf===q?'on':'')+'" aria-label="'+D.TPL[q].n+'"><img src="'+UI.unitSrc('div:'+q)+'" alt="">'+fa(T[q])+'</button>').join(''); }
  $('#selbar .half').hidden = !(sel.k==='div' && n>1);
  $('#selbar .mis').hidden = sel.k==='div';
}

/* ───── حالت هدف‌گیری ───── */
function startTarget(set, fn, msg, miss){ if(!set.size){ toast(miss||'هدفی در دسترس نیست'); return; } closeSheet(); target={set,fn,miss}; $('#tbar').hidden=false; $('#tbar .t').textContent=msg; dirty=true; }
function endTarget(){ target=null; $('#tbar').hidden=true; dirty=true; }

/* ───── نوار بالا ───── */
function topbar(){ if(UI.goalPill) UI.goalPill();
  const st=S.stat;
  $('#date').textContent=E.jstr(E.jdate());
  const TB=UI.TBIC||{}; const chip=(k,v,cls,ic)=>'<div class="chip '+(cls||'')+'">'+(ic?'<img class="tbi" src="ic/'+(TB[ic]||ic)+'.webp" alt="">':'')+'<b>'+v+'</b><span>'+k+'</span></div>';
  const net=st.net;
  const cm=E.moneyP(S.cash), nm=E.moneyP(net);
  $('#res').innerHTML =
    chip('قدرت سیاسی', fa(S.pp), 'key', 'crown') +
    chip('خزانه ('+cm[1]+' تومان)', cm[0], S.cash<0?'neg':'', 'vault') +
    chip('رضایت مردم', fa(st.sat)+'٪', st.sat<35?'neg':'', 'megaphone') +
    chip('تورم سالانه', fa(S.infl*100)+'٪', S.infl>0.35?'neg':'', 'inflation') +
    chip('روزانه ('+nm[1]+' تومان)', '<span class="sgn">'+(net>0?'+':'')+nm[0]+'</span>', net<0?'neg':'pos', net<0?'chartdown':'chartup') +
    chip('حامیان نظام', fa(S.sup)+'٪', '', 'flag') +
    chip('دلار (تومان)', fa(S.rate), '', 'cash') +
    chip('نفت (دلار/بشکه)', fa(st.px), '', 'barrel') +
    chip('نیروی انسانی (هزار)', fa(S.mp), '', 'helmet') +
    chip('جنگ‌افزار (واحد)', fa(S.eq), '', 'ammo') +
    chip('موشک', fa(S.msl), '', 'missile') +
    chip('امتیاز پژوهش', fa(S.rp), '', 'bulb');
  document.querySelectorAll('#speed button').forEach(b=>b.classList.toggle('on', +b.dataset.s===speed));
}

/* ───── پنجرهٔ پایین (برگه‌ها) ───── */
let sheetFn=null, sheetKey=null;
function openSheet(key, fn){ sheetKey=key; sheetFn=fn; $('#sheet').hidden=false; renderSheet(); document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.tab===key)); }
function closeSheet(){ sheetFn=null; sheetKey=null; $('#sheet').hidden=true; document.querySelectorAll('#tabs button').forEach(b=>b.classList.remove('on')); }
function renderSheet(){ if(!sheetFn) return; const body=$('#sheet .body'); const st=body.scrollTop;
  const hs=[...body.querySelectorAll('.seg.scroll')].map(e=>e.scrollLeft);
  const [title,html]=sheetFn(); $('#sheet .ttl').textContent=title; body.innerHTML=html; body.scrollTop=st;
  body.querySelectorAll('.seg.scroll').forEach((e,k)=>{ if(hs[k]!=null) e.scrollLeft=hs[k]; const on=e.querySelector('button.on'); if(on){ const r=on.getBoundingClientRect(), R=e.getBoundingClientRect(); if(r.left<R.left||r.right>R.right) e.scrollTo({left:e.scrollLeft+(r.left+r.width/2)-(R.left+R.width/2),behavior:'smooth'}); } }); }
$('#sheet .x').onclick=closeSheet;
const btn=(act,label,cls,dis,title)=>'<button class="b '+(cls||'')+'" data-act="'+act+'"'+(dis?' disabled':'')+(title?' title="'+title+'"':'')+'>'+label+'</button>';
const relBar=v=>{ v=Math.max(-100,Math.min(100,v||0)); const w=Math.abs(v)/2; return '<div class="relb" dir="ltr"><div class="tr"><i class="z"></i><i class="f" style="'+(v>=0?'left:50%':'right:50%')+';width:'+w+'%;background:'+(v>=0?'#2fb36a':'#d23b3b')+'"></i></div><div class="lb"><span>−۱۰۰ دشمنی</span><span>۰</span><span>دوستی +۱۰۰</span></div></div>'; };
const bar=(v,col)=>'<span class="bar"><i style="width:'+Math.max(0,Math.min(100,v))+'%;background:'+col+'"></i></span>';
const row=(k,v)=>'<div class="row"><span>'+k+'</span><b>'+v+'</b></div>';
const T=v=>E.money(v);

/* دولت */
function shGov(){ return (UI.sheets.gov||shGov0)(); }
function shGov0(){ const era=S.era; let h='';
  h+='<div class="card"><div class="row"><span>رضایت مردم</span><b>'+fa(S.stat.sat)+'٪</b></div>'+bar(S.stat.sat,satColor(S.stat.sat))+
     '<div class="row"><span>حامیان نظام</span><b>'+fa(S.sup)+'٪ ('+fa(S.stat.supM,1)+' میلیون نفر)</b></div>'+bar(S.sup,'#d6a72c')+
     '<p class="mut">حامیان بیشتر یعنی نیروی انسانی و قدرت سیاسی بیشتر. رضایت کم ناآرامی و شورش می‌آورد.</p></div>';
  h+='<h3>مسئولان</h3><div class="card">';
  for(const s of D.SLOTS){ let name=S.cab[s.id]; let label=s.n;
    if(s.id==='head') label=D.HEADNAME[era]; if(s.id==='oil' && D.OILNAME[era]) label=D.OILNAME[era]; else if(s.id==='oil') label='وزیر نفت'; if(s.id==='army') label=D.ARMYNAME[era];
    const tr=name? D.TRAITS[S.cabTr[name]] : null;
    h+='<div class="off">'+(name&&UI.face?UI.face(name,40):'')+'<div style="flex:1"><small>'+label+'</small><b>'+(name||'— خالی —')+'</b>'+(tr?'<em>'+tr.n+': '+tr.d+'</em>':'')+'</div>'+(s.fixed?'':btn('cab:'+s.id,'تغییر','sm'))+'</div>';
    if(s.id==='head' && S.cab.pres){ const t2=D.TRAITS[S.cabTr[S.cab.pres]]; h+='<div class="off">'+(UI.face?UI.face(S.cab.pres,40):'')+'<div style="flex:1"><small>رئیس‌جمهور</small><b>'+S.cab.pres+'</b>'+(t2?'<em>'+t2.n+'</em>':'')+'</div></div>'; }
  }
  h+='</div><h3>قوانین</h3>';
  for(const l in D.LAWS){ const L=D.LAWS[l]; h+='<div class="card"><b>'+L.n+'</b><div class="seg">'+L.o.map((o,k)=>'<button class="'+(S.laws[l]===k?'on':'')+'" data-act="law:'+l+':'+k+'">'+o.n+'</button>').join('')+'</div><p class="mut">'+lawDesc(L.o[S.laws[l]])+' · تغییر قانون ۴۰ قدرت سیاسی</p></div>'; }
  h+='<h3>استان‌های پرتنش</h3><div class="card">';
  const tense=S.R.map((x,i)=>[i,x]).filter(([i,x])=>x.o==='IRN').sort((a,b)=>b[1].un-a[1].un).slice(0,6);
  tense.forEach(([i,x])=>{ h+='<div class="row clk" data-act="goto:'+i+'"><span>'+REG[i].n+'</span><b>ناآرامی '+fa(x.un)+'٪ · رضایت '+fa(x.sat)+'٪</b></div>'; });
  h+='</div>';
  return ['دولت و سیاست داخلی', h]; }
function lawDesc(o){ const p=[]; if(o.mp) p.push('نیروی انسانی ×'+fa(o.mp,1)); if(o.sat) p.push('رضایت '+(o.sat>0?'+':'')+fa(o.sat)); if(o.sup) p.push('حامیان '+(o.sup>0?'+':'')+fa(o.sup)); if(o.spend) p.push('هزینه '+(o.spend>0?'+':'')+fa(o.spend*100)+'٪'); if(o.tax) p.push('درآمد مالیات '+(o.tax>0?'+':'')+fa(o.tax*100)+'٪'); if(o.eqp) p.push('تولید جنگ‌افزار '+fa(o.eqp*100)+'٪'); return p.join('، ')||'بدون اثر ویژه'; }
function shCab(slot){ const pool=(D.POOL[S.era]||{})[slot]||[]; const cur=S.cab[slot];
  let h='<p class="mut">نام‌ها افراد واقعی‌اند که در این دوره یا نزدیک آن چنین سمتی داشته‌اند. ویژگی‌ها فقط اثر بازی است، نه داوری دربارهٔ آن‌ها. انتصاب ۳۰ و برکناری ۱۵ قدرت سیاسی.</p><div class="card">';
  pool.forEach(n=>{ h+='<div class="off">'+(UI.face?UI.face(n,40):'')+'<div style="flex:1"><b>'+n+'</b></div>'+(n===cur?'<span class="pill">در سمت</span>':btn('appoint:'+slot+':'+n,'انتصاب','sm'))+'</div>'; });
  h+='</div>'+(cur?btn('dismiss:'+slot,'برکناری '+cur,'warn'):'');
  return ['انتخاب مسئول', h]; }

/* اقتصاد */
function shEco(){ return (UI.sheets.eco||shEco0)(); }
function shEco0(){ const s=S.stat; const yr=v=>E.money(v*365);
  let h='<div class="card">'+row('درآمد نفت (روزانه)',T(s.oilInc))+'<p class="mut">صادرات '+fa(s.exp,2)+' میلیون بشکه در روز · قیمت '+fa(s.px)+' دلار · سطح تحریم '+fa(S.sanc)+' از ۳'+(s.block>0?' · محاصرهٔ دریایی '+fa(s.block*100)+'٪':'')+'</p>'+
    row('مالیات و درآمد داخلی',T(s.tax))+row('تجارت خارجی',T(s.trade))+'<hr>'+
    row('هزینه‌های جاری دولت',T(s.base))+row('نگهداری ارتش و ساختمان‌ها',T(s.up))+(s.mslc?row('تولید موشک',T(s.mslc)):'')+'<hr>'+
    row('خالص روزانه','<span class="'+(s.net<0?'neg':'pos')+'">'+T(s.net)+'</span>')+row('برآورد سالانه',yr(s.net))+'</div>';
  h+='<div class="card">'+row('تورم سالانه',fa(S.infl*100)+'٪')+row('قیمت دلار',fa(S.rate)+' تومان')+row('بودجهٔ سالانهٔ دولت',yr(s.spend))+
    '<p class="mut">کسری بودجه و بدهی تورم را بالا می‌برد و تورم رضایت را کم می‌کند. پول درون بازی به دلار حساب می‌شود و با نرخ روز به تومان نشان داده می‌شود.</p></div>';
  h+='<h3>کارخانه‌ها</h3><div class="card">'+row('کارخانهٔ اقتصادی',fa(countB('civ')))+row('کارخانهٔ نظامی',fa(countB('milf')))+row('پالایشگاه',fa(countB('ref')))+row('دانشگاه و مرکز پژوهش',fa(countB('uni')))+
    '<p class="mut">برای ساخت، روی یک استان در نقشه بزن. هر استان به‌اندازهٔ جمعیتش جایگاه اقتصادی دارد (۲ تا ۶) و ۵ جایگاه نظامی. سرمایه‌گذاری خارجی هم از همان‌جاست.</p></div>';
  return ['اقتصاد و بودجه', h]; }
function countB(k){ let n=0; S.R.forEach(x=>{ if(x.c==='IRN') n+=x.eb.filter(b=>b===k).length+x.mb.filter(b=>b===k).length; }); return n; }

/* نظامی */
function shMil(){ return (UI.sheets.mil||shMil0)(); }
function shMil0(){ const my=k=>S.U.filter(u=>u.o==='IRN'&&u.k===k); const avg=(a,f)=>a.length?a.reduce((s,u)=>s+u[f],0)/a.length:0;
  const dv=my('div'), sq=my('sq'), nv=my('nv');
  let h='<div class="card">'+row('لشکر زمینی',fa(dv.length)+' (توان '+fa(avg(dv,'str'))+'٪، روحیه '+fa(avg(dv,'org'))+'٪)')+
    row('اسکادران جنگنده',fa(sq.length)+' از ظرفیت '+fa(E.capOf('sq'))+' · مأموریت: '+fa(sq.filter(u=>u.mis).length))+
    row('ناوگروه',fa(nv.length)+' از ظرفیت '+fa(E.capOf('nv'))+' · مأموریت: '+fa(nv.filter(u=>u.mis).length))+
    row('موشک بالستیک',fa(S.msl)+' · تولید ماهانه '+fa(S.stat.mslm)+' · برد '+fa(E.mslRange())+' کیلومتر · پرتاب روزانه '+fa(E.mslCap()))+
    row('نیروی انسانی',fa(S.mp)+' هزار نفر (+'+fa(S.stat.mpm)+' در ماه)')+row('جنگ‌افزار',fa(S.eq)+' (+'+fa(S.stat.eqd)+' در روز)')+
    (S.train.length?'<p class="mut">در حال آموزش: '+S.train.map(t=>D.U[t.k].n+' در '+REG[t.r].n+' ('+fa(t.t)+' روز)').join('، ')+'</p>':'')+'</div>';
  h+='<h3>جابه‌جایی</h3><p class="mut">در نقشهٔ «توسعه و نظامی» روی ژتون لشکرها بزن، بعد مقصد را لمس کن. لشکرها فقط از خاک ایران، متحدان و دولت‌های همسو می‌گذرند و به منطقهٔ کشوری که با آن در جنگی حمله می‌کنند.</p>'+btn('mode:3','باز کردن نقشهٔ نظامی');
  h+='<h3>آموزش یگان</h3><div class="card">';
  ['div','sq','nv'].forEach(k=>{ const U=D.U[k]; const where=bestTrain(k); const err=where<0? 'هیچ '+D.B[U.need].n+' آزادی نداری' : E.canTrain(k,where);
    h+='<div class="off"><div><b>'+U.n+'</b><em>'+T(U.cost)+' · '+fa(U.mp)+' هزار نفر · '+fa(U.eq)+' جنگ‌افزار · '+fa(U.t)+' روز</em>'+(err?'<em class="neg">'+err+'</em>':'<em>در '+REG[where].n+'</em>')+'</div>'+btn('train:'+k+':'+where,'آموزش','sm',!!err)+'</div>'; });
  h+='</div><h3>عملیات</h3><div class="card">'+
    btn('msl','حملهٔ موشکی','', !E.mslRange()||S.msl<1)+btn('air:sup','برتری هوایی')+btn('air:bomb','بمباران')+btn('air:ad','پوشش پدافندی')+btn('air:none','فراخوان جنگنده‌ها','ghost')+
    '<br>'+btn('nav:escort','اسکورت نفتکش‌ها')+btn('nav:block','محاصرهٔ دریایی')+btn('nav:none','فراخوان ناوگان','ghost')+
    '<p class="mut">برد جنگنده ۱۵۰۰ و ناوگروه ۲۵۰۰ کیلومتر از پایگاه است. پدافند هوایی هر استان تا ۴۰۰ کیلومتر را می‌پوشاند و اسکورت از صادرات نفت در برابر محاصره دفاع می‌کند.</p></div>';
  const wars=Object.keys(S.C).filter(t=>S.C[t].st==='war');
  if(wars.length){ h+='<h3>جنگ‌ها</h3><div class="card">'; wars.forEach(t=>{ h+='<div class="row clk" data-act="ctry:'+t+'"><span>'+E.name(t)+'</span><b>امتیاز جنگ '+fa(E.warScore(t),1)+'</b></div>'; }); h+='</div>'; }
  return ['نیروهای مسلح', h]; }
function bestTrain(k){ const need=D.U[k].need; let best=-1, bs=-1; S.R.forEach((x,i)=>{ if(x.c!=='IRN'||!x.mb.includes(need)) return; const busy=S.train.filter(t=>t.r===i&&t.k===k).length; const free=x.mb.filter(b=>b===need).length-busy; if(free>0){ const sc=free*10 + (x.oil?1:0); if(sc>bs){bs=sc;best=i;} } }); return best; }

/* دیپلماسی */
function shDip(){ return (UI.sheets.dip||shDip0)(); }
function shDip0(){ const tags=Object.keys(S.C).filter(t=>t!=='REB'&&!S.C[t].dead&&S.R.some(x=>x.c===t||x.o===t));
  const nb=new Set(E.neighbors('IRN'));
  const pri=t=>{ const c=S.C[t]; return (c.st==='war'?1000:0)+(c.st==='ally'?500:0)+(c.st==='aligned'?400:0)+(nb.has(t)?300:0)+c.pow*3+Math.abs(c.rel); };
  tags.sort((a,b)=>pri(b)-pri(a));
  let h='<div class="legend">'+['ally','aligned','neutral','hostile','war'].map(s=>'<span><i style="background:'+ST_COL[s]+'"></i>'+ST_NAME[s]+'</span>').join('')+'</div><div class="card">';
  tags.forEach(t=>{ const c=S.C[t], st=E.status(t);
    h+='<div class="row clk" data-n="'+E.name(t)+'" data-g="'+(nb.has(t)?'nb ':'')+st+'" data-act="ctry:'+t+'"><span><i class="dot" style="background:'+ST_COL[st]+'"></i>'+E.name(t)+(nb.has(t)?' <small>همسایه</small>':'')+'</span><b>'+ST_NAME[st]+' · رابطه '+E.sg(c.rel)+'</b></div>'; });
  h+='</div><p class="mut">پیمان اتحاد و دولت همسو همیشگی نیستند: با افت رابطه یا نفوذ رقیب از دست می‌روند. هر کشوری را می‌توانی از روی نقشه هم انتخاب کنی.</p>';
  return ['دیپلماسی جهانی', h]; }
function shCountry(t){ return (UI.sheets.country||shCountry0)(t); }
function shCountry0(t){ const c=S.C[t]; if(!c) return ['کشور','']; const st=E.status(t);
  const regs=S.R.filter(x=>x.c===t).length, own=S.R.filter(x=>x.o===t).length, occ=S.R.filter(x=>x.o===t&&x.c==='IRN').length;
  let h='<div class="card">'+row('وضعیت','<span class="pill" style="background:'+ST_COL[st]+'">'+ST_NAME[st]+'</span>')+
    (c.leader?row('رهبر',c.leader):'')+row('رابطه با ایران','<span class="'+(c.rel>=0?'pos':'neg')+'">'+'<span class="sgn">'+(c.rel>0?'+':'')+fa(c.rel)+'</span>'+'</span>')+relBar(c.rel)+(E.edevName&&t!==S.me?'<div class="actc">'+btn('edev:'+t,'گسترش همکاری اقتصادی ('+E.money(E.edevCost(t))+')','sm',(c.edev||0)>=5||c.rel<30||c.st==='war')+'<div class="ad">سطح همکاری: '+fa(c.edev||0)+' از ۵ · «'+E.edevName(c.edev||0)+'». هر سطح درآمد ماهانهٔ تجارت و نفوذ ایران را بیشتر می‌کند. رابطه باید دست‌کم +۳۰ باشد.</div></div>':'')+
    row('نفوذ ایران',fa(c.inf)+'٪')+bar(c.inf,'#86bdf2')+row('قدرت نظامی',fa(c.pow))+(E.ctyEco&&E.ctyEco(t)?(q=>row('اقتصاد',fa(Math.round(q.gdp))+' میلیارد دلار · رشد '+'<span class="sgn">'+fa(Math.round(q.gr*1000)/10)+'٪</span>')+row('خزانه و لجستیک',(q.tr>0?fa(Math.round(q.tr))+' میلیارد دلار':'<span class="neg">بی‌پول</span>')+' · لجستیک '+fa(Math.round(q.lg*10)/10)+' از ۵'))(E.ctyEco(t)):'')+row('مناطق',fa(regs)+(own!==regs?' (خاک رسمی '+fa(own)+')':''))+
    (E.blocsOf(t).length?row('پیمان‌ها',E.blocsOf(t).join('، ')):'')+(c.trade?row('تجارت','قرارداد فعال'):'')+'</div>';
  if(st==='war'){ h+='<div class="card">'+row('امتیاز جنگ',fa(E.warScore(t),1))+row('مناطق اشغال‌شده توسط ایران',fa(occ))+
      (E.offer?btn('neg:'+t,'میز مذاکره',''):btn('peace:'+t+':white','صلح سفید'))+'</div>'; }
  else { h+='<div class="card">'+
      btn('dip:'+t+':improve','بهبود رابطه (۲۵ قدرت سیاسی)')+btn('dip:'+t+':trade','قرارداد تجاری (۳۰)','',!!c.trade)+
      (st==='ally'?btn('dip:'+t+':unally','لغو پیمان','warn'):btn('dip:'+t+':ally','پیمان اتحاد (۶۰، رابطه +۶۰)'))+
      btn('dip:'+t+':influence','نفوذ سیاسی و امنیتی ('+E.money(E.infCost())+'، ۱۵)'+((c.infT||0)>S.day?' · '+fa(c.infT-S.day)+' روز دیگر':''),'',(c.infT||0)>S.day)+
      btn('dip:'+t+':war','اعلان جنگ','danger')+'</div><p class="mut">با نفوذ ۶۰٪ دولت آن کشور همسو می‌شود. نیروهایت فقط در خاک متحدان و دولت‌های همسو جابه‌جا می‌شوند. پیمان و همسویی دائمی نیست: اگر رابطه یا نفوذ افت کند از دست می‌رود. اعلان جنگ بدون بهانه (رابطهٔ زیر ‎−۳۰) رضایت و روابط جهانی را کم می‌کند و هم‌پیمانانش ممکن است وارد جنگ شوند.</p>'; }
  return [E.name(t), h]; }

/* پژوهش */
let treeSel='sci';
function shRes(){ return (UI.sheets.res||shRes0)(); }
function shRes0(){ let h='<div class="seg">'+D.TREES.map(t=>'<button class="'+(treeSel===t.id?'on':'')+'" data-act="tree:'+t.id+'">'+t.n+'</button>').join('')+'</div><p class="mut">امتیاز پژوهش: '+fa(S.rp)+' (+'+fa(S.stat.rpd,2)+' در روز). دانشگاه بساز تا سریع‌تر شود. گزینه‌های هم‌گروه، مثل شکل نظام، فقط یکی انتخاب می‌شوند.</p>';
  const list=D.TECH.filter(t=>t.t===treeSel).sort((a,b)=>a.r-b.r);
  list.forEach(t=>{ const done=S.techs[t.id]; const err=done?null:E.canResearch(t.id);
    h+='<div class="tech '+(done?'done':'')+'"><div><b>'+t.n+'</b><em>'+t.d+'</em><small>هزینه '+fa(t.c)+(t.q?' · پیش‌نیاز: '+t.q.map(q=>E.TECH[q].n).join(t.any?' یا ':' و '):'')+(t.g?' · یکی از گروه':'')+'</small></div>'+
      (err?'<em class="neg">'+err+'</em>':'')+(done?'<span class="pill ok">انجام شد</span>':btn('res:'+t.id,'پژوهش','sm',!!err,err||''))+'</div>'; });
  return ['پژوهش و فناوری', h]; }

/* گزارش‌ها */
function shLog(){ let h='<div class="card">'; S.log.slice(0,60).forEach(l=>{ h+='<div class="log '+(l.cat||'')+'"'+(l.i!=null?' data-act="goto:'+l.i+'"':'')+'><small>'+l.d+'</small>'+l.t+'</div>'; }); h+='</div>'+btn('save','ذخیرهٔ بازی')+btn('menu','بازگشت به منوی اصلی','ghost'); return ['گزارش رویدادها', h]; }

/* منطقه */
function shRegion(i){ return (UI.sheets.region||shRegion0)(i); }
function shRegion0(i){ const x=S.R[i], r=REG[i]; const mine=x.c==='IRN'&&x.o==='IRN';
  let h='';
  const ctry = x.o==='IRN'?'ایران':E.name(x.o);
  h+='<div class="card">'+row('کشور',ctry+(x.c!==x.o?' — اشغال‌شده توسط '+E.name(x.c):''))+row('جمعیت',fa(x.pop,x.pop<1?2:1)+' میلیون نفر')+
    row('رضایت',fa(x.sat)+'٪')+bar(x.sat,satColor(x.sat))+(x.o==='IRN'||x.c==='IRN'?row('ناآرامی',fa(x.un)+'٪')+bar(x.un,'#c0392b'):'')+
    (x.oil?row('نفت و گاز','★'.repeat(x.oil)):'')+(x.o==='IRN'?row('سطح توسعه',fa(x.dev)+' از ۵'):'')+'</div>';
  if(x.c==='IRN'){
    h+='<h3>راه و لجستیک</h3><div class="card">'+row('سطح راه',fa(x.inf)+' از '+fa(D.INFRA.max))+bar(x.inf*20,'#3aa0e0')+
      '<p class="mut">راه بهتر حرکت لشکرها و تولید را سریع‌تر می‌کند.</p>'+btn('infra:'+i,'توسعهٔ راه ('+E.money(E.infraCost(i))+')','',x.inf>=D.INFRA.max)+'</div>';
    if(mine){
      const cap=E.econSlots(i); h+='<h3>جایگاه‌های اقتصادی ('+fa(x.eb.length)+' از '+fa(cap)+')</h3><div class="slots">';
      for(let k=0;k<Math.max(cap,x.eb.length);k++){ const b=x.eb[k]; h+= b? '<div class="slot f"><b>'+D.B[b].n+'</b>'+(d=>d>0? '<i class="bdm'+(d>=60?' bad':'')+'">آسیب '+fa(Math.round(d))+'٪</i>'+((x.rep||[]).some(r=>r.a==='e'&&r.j===k)?'<i class="bdm rp">بازسازی…</i>':btn('rep:'+i+':e:'+k,'بازسازی '+T(E.repCost(i,'e',k)),'xs')) : '')((x.ebd||[])[k]||0)+btn('demo:'+i+':'+b,'تخریب','xs ghost')+'</div>' : '<div class="slot e">خالی</div>'; }
      h+='</div><div class="card">'; ['civ','milf','uni','ref'].forEach(k=>{ const B=D.B[k]; const err=E.canBuild(i,k); h+='<div class="off"><div><b>'+B.n+'</b><em>'+B.d+'</em><small>'+T(B.cost)+' · '+fa(Math.round(B.t))+' روز</small>'+(err?'<em class="neg">'+err+'</em>':'')+'</div>'+btn('build:'+i+':'+k,'ساخت','sm',!!err)+'</div>'; });
      h+=btn('fdi:'+i,'جذب سرمایه‌گذار خارجی (کارخانه رایگان، قدرت سیاسی)','ghost')+'</div>';
      const mcap=E.milSlots?E.milSlots(i):D.MIL_SLOTS; h+='<h3>جایگاه‌های نظامی ('+fa(x.mb.length)+' از '+fa(mcap)+')</h3><div class="slots">';
      for(let k=0;k<Math.max(mcap,x.mb.length);k++){ const b=x.mb[k]; h+= b? '<div class="slot f m"><b>'+D.B[b].n+'</b>'+(d=>d>0? '<i class="bdm'+(d>=60?' bad':'')+'">آسیب '+fa(Math.round(d))+'٪</i>'+((x.rep||[]).some(r=>r.a==='m'&&r.j===k)?'<i class="bdm rp">بازسازی…</i>':btn('rep:'+i+':m:'+k,'بازسازی '+T(E.repCost(i,'m',k)),'xs')) : '')((x.mbd||[])[k]||0)+btn('demo:'+i+':'+b,'تخریب','xs ghost')+'</div>' : '<div class="slot e">خالی</div>'; }
      h+='</div><div class="card">'; ['bar','air','nav','msl','ad'].forEach(k=>{ const B=D.B[k]; const err=E.canBuild(i,k); h+='<div class="off"><div><b>'+B.n+'</b><em>'+B.d+'</em><small>'+T(B.cost)+' · '+fa(B.t)+' روز</small>'+(err?'<em class="neg">'+err+'</em>':'')+'</div>'+btn('build:'+i+':'+k,'ساخت','sm',!!err)+'</div>'; });
      h+='</div>';
      if(x.q.length) h+='<p class="mut">در دست ساخت: '+x.q.map(q=>(q.k==='inf'?'راه':D.B[q.k].n)+' ('+fa(q.t)+' روز)').join('، ')+'</p>';
      h+='<h3>امنیت</h3><div class="card">'+btn('police:'+i,'اعزام یگان ویژه (۱۰ قدرت سیاسی، ناآرامی −۲۰)')+'</div>';
    }
    const my=S.U.filter(u=>u.o==='IRN'&&u.r===i);
    if(my.length){ h+='<h3>یگان‌های اینجا</h3><div class="card">'; ['div','sq','nv'].forEach(k=>{ const a=my.filter(u=>u.k===k); if(a.length) h+='<div class="off"><div><b>'+D.U[k].n+' × '+fa(a.length)+'</b><em>توان '+fa(a.reduce((s,u)=>s+u.str,0)/a.length)+'٪</em></div>'+btn('selk:'+i+':'+k,'انتخاب','sm')+'</div>'; }); h+='</div>'; }
  } else {
    if(x.c!=='IRN') h+=btn('ctry:'+x.c, 'دیپلماسی با '+E.name(x.c));
    if(E.enemy(x.c)){ const inR=E.inMslRange(i); h+='<div class="card">'+row('پدافند دشمن (برآورد)',fa(E.enemyAD(x.c)*100)+'٪')+(inR?[8,24,48].map(n=>btn('fire:'+i+':'+n,fa(n)+' موشک','',S.msl<n||E.mslLeft()<n)).join('')+'<p class="mut">پرتاب باقی‌ماندهٔ امروز: '+fa(E.mslLeft())+' از '+fa(E.mslCap())+'</p>':'<p class="mut">بیرون از برد موشک‌ها</p>')+(UI.drAct?UI.drAct(i):'')+'</div>'; }
  }
  return [r.n+(r.o0!=='IRN'?' · '+E.name(x.o):''), h]; }
function openRegion(i){ sel={r:i}; dirty=true; openSheet('region', ()=>shRegion(i)); }

/* ───── رویدادهای کلیک ───── */
const NAV_ACTS=new Set(['cab','ctry','goto','mode','tree','rt','govseg','milseg','intseg','agf','cmdsel','cmdback','selk','msl','air','nav','save','menu','menuclose','tplt','goals','slots','slput','slget','tour','ov','rescue']);
document.addEventListener('click', e=>{ const b=e.target.closest('[data-act]'); if(!b||b.disabled) return; const a=b.dataset.act, k=a.split(':')[0];
  const n0=$('#toasts').children.length, lab=(b.textContent||'').replace(/\s+/g,' ').trim().replace(/\(.*?\)/g,'').trim();
  b.classList.remove('tapok'); void b.offsetWidth; b.classList.add('tapok');
  if(act(a)==='held') return;
  // اگر کار انجام شد ولی پیامی دیده نشد، تأیید کوتاه نشان بده تا بازیکن بداند دکمه کار کرد
  if(!NAV_ACTS.has(k) && $('#toasts').children.length===n0 && lab) toast('✓ '+lab.slice(0,48)); });
function act(a,ok){ const p=a.split(':'); let err=null; if(!ok && UI.guard && UI.guard(a,()=>act(a,true))) return 'held';
  switch(p[0]){
    case 'cab': openSheet('gov',()=>shCab(p[1])); return;
    case 'appoint': err=E.appoint(p[1],p.slice(2).join(':')); if(!err){ openSheet('gov',shGov); } break;
    case 'dismiss': err=E.dismiss(p[1]); if(!err) openSheet('gov',shGov); break;
    case 'law': err=E.setLaw(p[1],+p[2]); break;
    case 'goto': centerOn(+p[1]); openRegion(+p[1]); return;
    case 'shop': E.shop(p[1]); toast('خرید آزمایشی انجام شد (بدون پرداخت)'); break;
    case 'mode': setMode(+p[1]); closeSheet(); return;
    case 'train': err=E.trainU(p[1],+p[2]); if(!err) toast(D.U[p[1]].n+' در حال آموزش در '+REG[+p[2]].n); break;
    case 'ctry': openSheet('dip',()=>shCountry(p[1])); return;
    case 'dip': err=E.diplo(p[1],p[2]); if(!err) toast('انجام شد'); mapChanged(); break;
    case 'peace': err=E.peace(p[1],p[2]); mapChanged(); break;
    case 'tree': treeSel=p[1]; break;
    case 'res': err=E.startRes? E.startRes(p[1]) : E.research(p[1]); if(!err) toast(E.startRes?'پژوهش آغاز شد':'پژوهش انجام شد'); break;
    case 'infra': err=E.buildInfra(+p[1]); break;
    case 'build': err=E.build(+p[1],p[2]); if(!err) toast('ساخت '+D.B[p[2]].n+' آغاز شد'); break;
    case 'demo': err=E.demolish(+p[1],p[2]); break;
    case 'fdi': err=E.fdi(+p[1]); if(!err) toast('سرمایه‌گذار خارجی آمد'); break;
    case 'police': err=E.police(+p[1]); break;
    case 'selk': { const i=+p[1], k=p[2]; const u=S.U.filter(v=>v.o==='IRN'&&v.r===i&&v.k===k); closeSheet(); if(mode!==3&&mode!==4) setMode(3); selectStack({r:i,o:'IRN',k,u}); return; }
    case 'fire': { const r=E.fireMissiles(+p[1],+p[2]); if(typeof r==='string') err=r; else toast(fa(r.hit)+' از '+fa(r.n)+' موشک به هدف خورد'); break; }
    case 'msl': { const set=new Set(E.mslTargets()); startTarget(set, i=>{ const n=Math.max(1,Math.min(S.msl,25,E.mslLeft())); const r=E.fireMissiles(i,n); toast(typeof r==='string'?r:'حمله به '+REG[i].n+': '+fa(r.hit)+' از '+fa(r.n)+' اصابت'); topbar(); }, 'هدف حملهٔ موشکی را لمس کن. پرتاب باقی‌ماندهٔ امروز: '+fa(E.mslLeft()), 'هیچ منطقهٔ دشمنی در برد موشک‌ها نیست'); return; }
    case 'air': { const t=p[1]; const sq=S.U.filter(u=>u.o==='IRN'&&u.k==='sq');
      if(t==='none'){ sq.forEach(u=>u.mis=null); toast('جنگنده‌ها به پایگاه برگشتند'); break; }
      if(!sq.length){ err='اسکادران جنگنده نداری'; break; }
      const set=new Set(); S.R.forEach((x,i)=>{ const okT = t==='bomb'? E.enemy(x.c) : t==='ad'? x.c==='IRN' : (E.enemy(x.c)||x.c==='IRN'||E.status(x.c)==='ally'); if(okT && sq.some(u=>E.dist(u.home,i)<=D.U.sq.range)) set.add(i); });
      startTarget(set, i=>{ if(t==='bomb'&&E.milPP){ const e=E.milPP(); if(e){ toast(e); endTarget(); return; } } let n=0; sq.forEach(u=>{ if(!E.setMission(u, t==='ad'?'sup':t, i)) n++; }); if(t==='ad') sq.forEach(u=>{ if(u.mis) u.mis.t='sup'; }); toast(fa(n)+' اسکادران به مأموریت رفت'); endTarget(); }, t==='bomb'?'منطقهٔ دشمن را برای بمباران لمس کن.':t==='ad'?'استانی را که باید از آسمانش دفاع شود لمس کن.':'منطقهٔ نبرد را برای برتری هوایی لمس کن.', 'هدفی در برد جنگنده‌ها نیست'); return; }
    case 'nav': { const t=p[1]; const nv=S.U.filter(u=>u.o==='IRN'&&u.k==='nv');
      if(t==='none'){ nv.forEach(u=>u.mis=null); toast('ناوگان به پایگاه برگشت'); break; }
      if(!nv.length){ err='ناوگروه نداری'; break; }
      if(t==='escort'){ nv.forEach(u=>E.setMission(u,'escort')); toast(fa(nv.length)+' ناوگروه اسکورت نفتکش‌ها را آغاز کرد'); break; }
      const set=new Set(); S.R.forEach((x,i)=>{ if(E.enemy(x.c)&&REG[i].coast&&nv.some(u=>E.navReach?E.navReach(u,i):E.dist(u.home,i)<=D.U.nv.range)) set.add(i); });
      startTarget(set, i=>{ if(E.milPP){ const e=E.milPP(); if(e){ toast(e); endTarget(); return; } } let n=0; nv.forEach(u=>{ if(!E.setMission(u,'block',i)) n++; }); toast(fa(n)+' ناوگروه سواحل '+E.name(S.R[i].c)+' را محاصره کرد'); endTarget(); }, 'سواحل دشمن را برای محاصره لمس کن.', 'ساحل دشمنی در برد ناوگان نیست'); return; }
    case 'strk': { const k=p[1], i=+p[2], I=strikeInfo(i);
      if(k==='info'){ openRegion(i); return; }
      if(k==='dr'){ const r=E.fireDrones(i,+p[3]||0); if(typeof r==='string'){ err=r; break; } toast('پهپادها به '+REG[i].n+': '+fa(r.hit)+' از '+fa(r.n)+' اصابت'); }
      if(k==='dr'){} else if(k==='air'){ let n=0; I.sq.forEach(u=>{ if(!E.setMission(u,'bomb',i)) n++; }); if(!n){ err='اسکادرانی در برد نیست'; break; } if(E.milPP&&(err=E.milPP())){ I.sq.forEach(u=>u.mis=null); break; } toast(fa(n)+' اسکادران برای بمباران '+REG[i].n+' پرواز کرد'); if(UI.fxStrike) UI.fxStrike('air',i,I.sq); }
      else if(k==='nav'){ let n=0; I.nv.forEach(u=>{ if(!E.setMission(u,'block',i)) n++; }); if(!n){ err='ناوگروهی در دسترس نیست'; break; } if(E.milPP&&(err=E.milPP())){ I.nv.forEach(u=>u.mis=null); break; } toast(fa(n)+' ناوگروه به سواحل '+REG[i].n+' رفت'); if(UI.fxStrike) UI.fxStrike('naval',i,I.nv); }
      else if(k==='msl'){ const r=E.fireMissiles(i,Math.max(1,Math.min(S.msl,25,E.mslLeft()))); if(typeof r==='string'){ err=r; break; } toast('حمله به '+REG[i].n+': '+fa(r.hit)+' از '+fa(r.n)+' اصابت'); }
      closeSheet(); sel=null; topbar(); dirty=true; return; }
    case 'save': if(saveGame()) toast('بازی ذخیره شد'); return;
    case 'menu': saveGame(); closeSheet(); showStart(); return;
    default: { const f=UI.acts[p[0]]; if(f){ const r=f(p); if(r===true) return; err=r||null; } }
  }
  if(err) toast(err); E.recalc(); topbar(); renderSheet(); dirty=true; }
$('#tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; const t=b.dataset.tab; if(sheetKey===t){ closeSheet(); return; }
  openSheet(t, UI.sheets['tab_'+t] || {gov:shGov,eco:shEco,mil:shMil,dip:shDip,res:shRes,log:shLog}[t]); });
$('#modes').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.dataset.m==='home'){ focusIran(); return; } setMode(+b.dataset.m); });
function setMode(m){ mode=m; if(m!==3) UI.airV=0; if(UI.onMode) UI.onMode(m); document.querySelectorAll('#modes button[data-m]').forEach(b=>b.classList.toggle('on',+b.dataset.m===m)); legend(); dirty=true; }
function legend(){ const L=$('#legend'); let h='';
  if(mode===1) h='<b>نام کشورها و مناطق</b> هاشور یعنی منطقهٔ اشغالی.';
  if(mode===2) h='<b>رضایت مردم</b><span class="grad"></span><span class="gl"><i>کم</i><i>متوسط</i><i>زیاد</i></span>';
  if(mode===3) h='<b>توسعه و نظامی</b> آبی پررنگ‌تر یعنی توسعهٔ بیشتر. روی ژتون یگان بزن و مقصد را لمس کن؛ برای ناوگروه دریا را لمس کن. برای حملهٔ هوایی، دریایی یا موشکی، منطقهٔ قرمز دشمن را لمس کن.';
  if(mode===3&&UI.airV&&UI.airLeg) h=UI.airLeg();
  if(mode===4) h='<b>سیاست و دیپلماسی</b> '+['me','ally','aligned','war'].map(s=>'<span><i style="background:'+ST_COL[s]+'"></i>'+ST_NAME[s]+'</span>').join('')+'<span>رابطه: دشمن <i style="width:70px;background:linear-gradient(90deg,#1fa05a,#4d6b55,#59606b,#6e4a4a,#d0302a)"></i> دوست</span>';
  L.innerHTML=h; }
$('#selbar .x').onclick=clearSel;
$('#selbar .half').onclick=()=>{ sel.units=sel.units.slice(0,Math.ceil(sel.units.length/2)); showSelBar(); };
$('#selbar .mis').onclick=()=>{ const k=sel.k; clearSel(); openSheet('mil',shMil); };
$('#tbar .x').onclick=endTarget;

/* ───── پیام‌ها ───── */
function toast(t){ if(!t) return; const d=document.createElement('div'); d.className='toast'; d.textContent=t; $('#toasts').appendChild(d); setTimeout(()=>d.classList.add('out'),3200); setTimeout(()=>d.remove(),3700); while($('#toasts').children.length>3) $('#toasts').firstChild.remove(); }
E.onAlert=(t,x)=>toast(t+': '+x);
E.onLog=l=>{ if(sheetKey==='log') renderSheet(); };
E.onRaid=(i,hit,int)=>{ flash=i; setTimeout(()=>{ flash=null; dirty=true; },900); dirty=true; };
E.onPeaceOffer=t=>{ const occ=S.R.filter(x=>x.o===t&&x.c===S.me).length;
  E.pendingEvent= occ? {ev:{t:E.name(t)+' پیشنهاد صلح می‌دهد', cat:'int', x:'دولت '+E.name(t)+' خسته از جنگ، حاضر است '+fa(occ)+' منطقهٔ اشغالی را به ایران واگذار کند و صلح کند.', o:[{t:'پذیرش و الحاق مناطق', e:{sat:2}, fx2:'peaceA:'+t},{t:'صلح سفید و بازگشت به مرزها', e:{sat:3}, fx2:'peace:'+t},{t:'ادامهٔ جنگ', e:{sup:1}}]}}
  : {ev:{t:E.name(t)+' پیشنهاد صلح می‌دهد', cat:'int', x:'دولت '+E.name(t)+' خواستار آتش‌بس و صلح سفید است. با پذیرش، نیروها به مرزهای پیشین برمی‌گردند.', o:[{t:'پذیرش صلح', e:{sat:3}, fx2:'peace:'+t},{t:'ادامهٔ جنگ', e:{sup:1}}]}}; };
function showEvent(){ const P=E.pendingEvent; if(!P) return; const ev=P.ev; pause(true);
  saveGame(true); $('#ev').classList.toggle('dg',ev.cat==='dg'); $('#ev').classList.toggle('big',!!(ev.big||(E.isBig&&E.isBig(ev)))); $('#ev').classList.toggle('ec',ev.cat==='ec'); $('#ev .cat').textContent={dg:'هشدار',ec:'پژواک تصمیم تو',dm:'خواستهٔ مردم',pol:'سیاست',eco:'اقتصاد',mil:'نظامی',int:'بین‌الملل',sci:'علم',nat:'طبیعت'}[ev.cat]||'رویداد';
  $('#ev h2').textContent=ev.t; $('#ev .d').textContent=E.jstr(E.jdate())+(P.hist?' · رویداد تاریخی':P.rand?' · رویداد تصادفی':'');
  $('#ev p').textContent=ev.x;
  $('#ev .opts').innerHTML=ev.o.map((o,k)=>'<button class="b" data-ev="'+k+'">'+o.t+'<small>'+[o.note,effText(o)].filter(Boolean).join(' · ')+'</small>'+(E.optHint&&E.optHint(P,k)?'<em>'+E.optHint(P,k)+'</em>':'')+'</button>').join('');
  $('#ev').hidden=false; }
function effText(o){ const e=o.e||{}, p=[]; const sg=v=>(v>0?'+':'')+fa(v);
  if(e.cash) p.push('خزانه '+sg(Math.round(E.toT(e.cash/100*D.ERAS[S.era].eco.spend*1000)))+' میلیارد تومان');
  if(e.sat) p.push('رضایت '+sg(e.sat)); if(e.sup) p.push('حامیان '+sg(e.sup)); if(e.pp) p.push('قدرت سیاسی '+sg(e.pp)); if(e.rp) p.push('پژوهش '+sg(e.rp));
  if(e.mp) p.push('نیروی انسانی '+sg(e.mp)); if(e.eq) p.push('جنگ‌افزار '+sg(e.eq)); if(e.msl) p.push('موشک '+sg(e.msl)); if(e.sanc) p.push(e.sanc>0?'تحریم بیشتر':'تحریم کمتر');
  if(e.rel) p.push('روابط: '+Object.entries(e.rel).map(([k,v])=>(k==='west'?'غرب':k==='east'?'شرق':k==='all'?'همه':E.name(k))+' '+sg(v)).join('، '));
  if(o.pdev) p.push('توسعهٔ استان '+sg(o.pdev)); if(o.punrest) p.push('ناآرامی استان '+sg(o.punrest)); if(o.law) p.push('تغییر قانون');
  return p.join(' · '); }
$('#ev .opts').addEventListener('click',e=>{ const b=e.target.closest('[data-ev]'); if(!b) return; E.chooseEvent(+b.dataset.ev); $('#ev').hidden=true; mapChanged(); topbar(); renderSheet(); if(E.pendingEvent) showEvent(); else { pause(false); if(UI.afterEvent) UI.afterEvent(); } });

/* ───── زمان ───── */
let speed=2, paused=false, timer=null, lastSave=0, lastSaveT=0, skip=null;
const SPK='iranshahr-spd'; const spd0=()=>{ try{ const v=+localStorage.getItem(SPK); return v>=1&&v<=4?v:2; }catch(e){ return 2; } };
const SPD=D.SPEEDS||{1:700,2:300,3:110,4:35};
function pause(v){ paused=v; $('#speed').classList.toggle('paused',v); if(v) skipEnd(); }
/* «تا اتفاق بعدی»: روزها پشت سر هم می‌گذرند تا رویداد، هشدار یا از دست رفتن خاک؛ حداکثر ۹۰ روز */
function skipEnd(why){ if(!skip) return; skip=null; $('#next').classList.remove('run'); if(why) toast(why); }
UI.skip=function(){ if(!S||S.over) return; if(skip){ pause(true); return; } if(E.pendingEvent){ showEvent(); return; } pause(false); skip={d0:S.day,own:myLand()}; $('#next').classList.add('run'); };
UI.skipStop=why=>{ if(skip){ skip.stop=why||' '; } };
UI.skipping=()=>!!skip;
const myLand=()=>S.R.reduce((a,x)=>a+(x.c==='IRN'?1:0),0);
function skipRun(){ const t0=performance.now(); let n=0;
  do{ step(true); n++; if(!skip) break; if(S.over||E.pendingEvent||!$('#ev').hidden){ skipEnd(); break; }
    if(myLand()<skip.own){ skipEnd(); pause(true); toast('خاک از دست رفت؛ بازی ایستاد'); break; }
    if(skip.stop){ skipEnd(); pause(true); break; }
    if(S.day-skip.d0>=90){ skipEnd(); pause(true); toast('۹۰ روز بی‌خبر گذشت؛ بازی ایستاد'); break; }
  }while(performance.now()-t0<13 && n<4);
  topbar(); dirty=true; }
$('#speed').addEventListener('click',e=>{ const b=e.target.closest('button'); if(!b) return; if(b.id==='next'){ UI.skip(); return; } skipEnd(); const s=+b.dataset.s; if(s===0){ pause(!paused); } else { speed=s; try{ localStorage.setItem(SPK,s); }catch(_){} pause(false); } topbar(); });
function loop(){ if(S && !paused && $('#ev').hidden){ const now=performance.now(); if(skip){ loop.t=now; skipRun(); } else if(now-(loop.t||0)>=SPD[speed]){ loop.t=now; step(); } } if(S){ const db=document.getElementById('dayp'); if(db) db.style.transform='scaleX('+(paused?0:Math.min(1,(performance.now()-(loop.t||0))/SPD[speed]))+')'; }
  const an=UI.anim(); if(fly||zoomTo) glide(performance.now()); else lastFr=performance.now(); if(dirty) draw(); else if(an) drawFx(); else if(wasAnim){ cache.ok=false; draw(); } wasAnim=an; requestAnimationFrame(loop); }
function step(fast){ const ok=E.tick(); if(!ok){ showEvent(); return; }
  const sig=ownSig(); if(sig!==lastOwn){ lastOwn=sig; mapChanged(); }
  if(!fast){ if(mode!==1||S.day%7===0) dirty=true; topbar(); }
  if(sheetFn && S.day%5===0 && sheetKey!=='region' && sheetKey!=='dip') renderSheet();
  if(E.pendingEvent) showEvent();
  if(S.day-lastSave>=10 && performance.now()-lastSaveT>8000){ lastSave=S.day; saveGame(true); } }

/* ───── ذخیره ───── */
const KEY='iranshahr-v3';
function saveGame(quiet){ if(!S) return false; lastSaveT=performance.now(); try{ localStorage.setItem(KEY, JSON.stringify(E.save())); if(UI.saveMeta) UI.saveMeta('a'); return true; }catch(e){ if(!quiet||!saveGame._warned){ saveGame._warned=1; toast('ذخیرهٔ بازی انجام نشد: حافظهٔ مرورگر پر است یا اجازهٔ ذخیره ندارد'); } return false; } }
document.addEventListener('visibilitychange',()=>{ if(document.hidden) saveGame(true); });
window.addEventListener('pagehide',()=>saveGame(true));
function loadSaved(){ try{ const s=localStorage.getItem(KEY); return s?JSON.parse(s):null; }catch(e){ return null; } }

/* ───── شروع ───── */
const ERA_INFO=[['e57','داستانی ۱۳۵۷','از ۳ اسفند ۱۳۵۷: دولت موقت، گروگان‌گیری، جنگ تحمیلی و پایان جنگ سرد'],
  ['e84','داستانی ۱۳۸۴','از ۲ شهریور ۱۳۸۴: پروندهٔ هسته‌ای، تحریم‌ها، بهار عربی، داعش و برجام'],
  ['e01','داستانی ۱۴۰۱','از ۱ فروردین ۱۴۰۱: جنگ اوکراین، اعتراض‌ها، توافق با عربستان، جنگ غزه و جنگ ۱۲ روزه'],
  ['free','حالت آزاد ۱۴۰۵','از ۲۴ فروردین ۱۴۰۵، پس از جنگ و آتش‌بس و مذاکرهٔ اسلام‌آباد: رهبری تازه، محاصرهٔ دریایی، تفاهم‌نامه و بعد رویدادهای تصادفی']];
function showStart(){ pause(true); const sv=loadSaved();
  $('#start .eras').innerHTML = (sv?'<button class="era cont" data-era="load"><b>ادامهٔ بازی ذخیره‌شده</b><span>'+(ERA_INFO.find(e=>e[0]===sv.era)||['','',''])[1]+' · روز '+fa(sv.day)+'</span></button>':'') +
    ERA_INFO.map(e=>'<button class="era pic" data-era="'+e[0]+'" style="background-image:linear-gradient(90deg,#070d1400 0%,#070d14cc 45%,#070d14f5 100%),url(ic/m_'+e[0]+'.webp)"><b>'+e[1]+'</b><span>'+e[2]+'</span></button>').join('');
  if(UI.startExtra) UI.startExtra(!!sv); $('#start').hidden=false; if(UI.orient) UI.orient('p'); }
$('#start').addEventListener('click',e=>{ const b=e.target.closest('[data-era]'); if(!b) return; const era=b.dataset.era;
  const go=f=>UI.loadGame? UI.loadGame(f, era) : f();
  if(era==='load'){ const sv=loadSaved(); if(sv){ go(()=>boot(sv)); return; } }
  const st=()=>go(()=>boot(null, era)); if(UI.beforeNew) UI.beforeNew(st); else st(); });
function boot(saved, era){ S = saved? E.load(saved) : E.newGame(era); lastSave=S.day; window.__S=S;
  $('#start').hidden=true; lastOwn=ownSig(); mapChanged(); resize(); focusIran(); setMode(1); topbar(); closeSheet(); clearSel(); endTarget();
  $('#era').textContent=(ERA_INFO.find(e=>e[0]===S.era)||[])[1]||'';
  pause(false); speed=spd0(); topbar(); if(S.over) pause(true); else if(E.pendingEvent) showEvent(); else { E.checkEvents(); if(E.pendingEvent) showEvent(); } if(UI.onBoot) UI.onBoot(!!saved); }
window.addEventListener('resize',()=>{ resize(); clampCam(); });
resize();

/* بارگذاری مجدد داغ و آزمون */
if(/[?&]debug=1/.test(location.search)) window.__game={E, boot, setMode, act, focusIran, centerOn, tap, regionAt, selectStack, openRegion, openSheet:(k)=>openSheet(k,UI.sheets['tab_'+k]||{gov:shGov,eco:shEco,mil:shMil,dip:shDip,res:shRes,log:shLog}[k]), closeSheet,
  run(days){ for(let d=0;d<days;d++){ if(E.pendingEvent){ E.chooseEvent(0); } E.tick(); } mapChanged(); topbar(); dirty=true; }, draw:()=>{ dirty=true; draw(); }, get S(){ return S; }, cam, pause, showEvent };
Object.assign(UI,{KEY, flyTo, showEvent:()=>showEvent(), boot, showStart, saveGame, loadSaved, clearSel:()=>clearSel(), hasTarget:()=>!!target, eraName:k=>(ERA_INFO.find(e=>e[0]===k)||['',''])[1], vw:()=>[VW,VH,DPR], RP:()=>RP, sel:()=>sel, dayFrac:()=>paused?0:Math.min(1,(performance.now()-(loop.t||0))/SPD[speed]), isPaused2:()=>paused, showSelBar:()=>showSelBar(), openSheet, renderSheet, closeSheet, btn, bar, row, T, toast, ctx, cam, toS:(x,y)=>toS(x,y), toW:(x,y)=>toW(x,y), drawLand, layerSig:()=>[mode,sel&&sel.r,sel&&sel.k,flash,target&&target.set&&target.set.size,hoverR,UI.airV?1:0].join('|'), getS:()=>S, setDirty:()=>{dirty=true}, mapChanged, topbar, getMode:()=>mode, setMode, centerOn, satColor, ST_COL, ST_NAME, roundRect, startTarget, endTarget, showEvent, pause, sheetKey:()=>sheetKey, act, openRegion, tagColor, IRC, REG, effText, base:{gov:shGov0, eco:shEco0, mil:shMil0, dip:shDip0, res:shRes0, country:shCountry0, region:shRegion0}, isPaused:()=>paused});
window.claude?.hot?.snapshot?.(()=>S? {S:E.save(), mode, cam:{...cam}} : null);
function start(data){ if(data && data.S){ boot(data.S); Object.assign(cam,data.cam||{}); setMode(data.mode||1); clampCam(); } else showStart(); requestAnimationFrame(loop); }
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
})();
