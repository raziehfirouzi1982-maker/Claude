/* ایرانشهر — نقشهٔ سه‌بعدی جهان در بازی (۱.۳)
   زمین WebGL با پستی‌وبلندی زیر بوم دوبعدی؛ رنگ مناطق، مرزها و راه‌ها روی زمین کشیده می‌شوند،
   برچسب‌ها و یگان‌ها با دوربین کج جابه‌جا می‌شوند و ساختمان‌های هر منطقه مدل سه‌بعدی دارند. */
(function(){
const U=window.UI, E=window.ENG, D=window.GD, M3=window.MAP3D, M=window.MAPDATA, REG=E.REG, fa=E.fa;
if(!M3 || !window.THREE || /[?&]flat=1/.test(location.search)) return;
try{ if(localStorage.getItem('iranshahr-flat')==='1') return; }catch(e){}
try{ const t=document.createElement('canvas'); if(!(t.getContext('webgl2')||t.getContext('webgl'))) return; }catch(e){ return; }
const el=document.createElement('div'); el.id='m3'; const cv=document.getElementById('map'); cv.parentNode.insertBefore(el, cv);
document.body.classList.add('m3on');
/* چندضلعی مناطق برای جای ساختمان‌ها */
const ARC=M.arcs.map(a=>{ const o=new Float32Array(a.length); let x=0,y=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; y+=a[i+1]; o[i]=x/2; o[i+1]=y/2; } return o; });
const rings=i=>{ const r=REG[i]; if(r._rings) return r._rings; return r._rings=M.r[i][3].map(ring=>{ const pts=[]; for(const ai of ring){ const a=ARC[ai<0?~ai:ai], n=a.length/2; for(let k=0;k<n;k++){ const id=ai<0?n-1-k:k; pts.push(a[id*2],a[id*2+1]); } } return pts; }); };
function inPoly(i,x,y){ const b=REG[i].bb; if(x<b[0]||x>b[2]||y<b[1]||y>b[3]) return false; let ins=false;
  for(const p of rings(i)){ for(let a=0,c=p.length-2;a<p.length;c=a,a+=2){ const xi=p[a],yi=p[a+1],xj=p[c],yj=p[c+1]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) ins=!ins; } } return ins; }
const SL={};
function slots(i){ if(SL[i]) return SL[i]; const r=REG[i], out=[], coast=[]; const step=Math.max(0.35, Math.sqrt(r.km||1000)/180);
  for(let k=0;k<700 && out.length<12;k++){ const a=k*2.39996, rr=step*Math.sqrt(k)*0.9; const x=r.lx+Math.cos(a)*rr, y=r.ly+Math.sin(a)*rr;
    if(!inPoly(i,x,y)||!M3.isLand(x,y)) continue; if(M3.slopeAt(x,y)>0.09) continue; if(out.some(p=>Math.hypot(p[0]-x,p[1]-y)<0.62)) continue; out.push([x,y]); }
  if(r.coast) for(let k=0;k<1600 && coast.length<3;k++){ const a=k*2.39996, rr=0.3*Math.sqrt(k); const x=r.lx+Math.cos(a)*rr, y=r.ly+Math.sin(a)*rr;
    if(!inPoly(i,x,y)||!M3.isLand(x,y)) continue; let w=0; for(let t=0;t<8;t++){ if(!M3.isLand(x+Math.cos(t*0.785)*0.45,y+Math.sin(t*0.785)*0.45)) w++; }
    if(w>=2 && w<=5 && !coast.some(p=>Math.hypot(p[0]-x,p[1]-y)<0.7)) coast.push([x,y]); }
  if(!out.length) out.push([r.lx,r.ly]); return SL[i]={s:out, c:coast}; }
/* راه‌ها با سطح x.inf هر منطقه */
let RD=null; (window.M3J&&window.M3J['roads.json']? Promise.resolve(window.M3J['roads.json']) : fetch('map3d/data/roads.json').then(r=>r.json())).then(j=>{ j=JSON.parse(JSON.stringify(j)); RD=j; RD.E.forEach(e=>{ let L=0; const p=e.p, cum=[0]; let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  for(let i=0;i<p.length;i+=2){ x0=Math.min(x0,p[i]); x1=Math.max(x1,p[i]); y0=Math.min(y0,p[i+1]); y1=Math.max(y1,p[i+1]); if(i){ L+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]); cum.push(L); } }
  e.L=L; e.cum=cum; e.bb=[x0-0.2,y0-0.2,x1+0.2,y1+0.2]; }); if(M3.invalidateOverlay) M3.invalidateOverlay(); }).catch(()=>{});
function pathPart(g,p,cum,s0,s1){ g.beginPath(); let st=false; for(let k=1;k<cum.length;k++){ const a=cum[k-1], b=cum[k]; if(b<s0) continue; if(a>s1) break;
  const t0=Math.max(0,(s0-a)/(b-a||1)), t1=Math.min(1,(s1-a)/(b-a||1)); const x0=p[k*2-2]+(p[k*2]-p[k*2-2])*t0, y0=p[k*2-1]+(p[k*2+1]-p[k*2-1])*t0, x1=p[k*2-2]+(p[k*2]-p[k*2-2])*t1, y1=p[k*2-1]+(p[k*2+1]-p[k*2-1])*t1;
  if(!st){ g.moveTo(x0,y0); st=true; } g.lineTo(x1,y1); } }
function road(g,e,s0,s1,lv,ppu){ if(lv<=0.01||s1<=s0) return; const px=1/ppu, W=(a,m)=>Math.max(a,m*px); g.lineCap='round'; g.lineJoin='round';
  if(lv<1.5){ pathPart(g,e.p,e.cum,s0,s1); g.strokeStyle='rgba(120,84,48,.5)'; g.lineWidth=W(0.03,1.1); g.setLineDash([W(0.06,3),W(0.04,2)]); g.stroke(); g.setLineDash([]); return; }
  const w= lv<2.5? 0.045 : lv<3.5? 0.07 : 0.11; pathPart(g,e.p,e.cum,s0,s1); g.strokeStyle='rgba(30,28,26,0.35)'; g.lineWidth=W(w*1.45,2.2); g.stroke();
  g.strokeStyle= ppu<40?'rgba(70,70,72,.8)':'#55575a'; g.lineWidth=W(w,1.3); g.stroke();
  if(lv>=4.5){ g.strokeStyle='#6f8a4a'; g.lineWidth=W(0.012,0.5); g.stroke(); } }
function overlay(g,rect,ppu,view){ const S=U.getS(); if(!S) return; U.drawLand(g,rect,1/ppu,true);
  if(RD && view.z>2.2){ for(const e of RD.E){ const b=e.bb; if(b[2]<rect[0]||b[0]>rect[2]||b[3]<rect[1]||b[1]>rect[3]) continue; const xa=S.R[e.a], xb=S.R[e.b]; if(!xa||!xb) continue; const h=e.L/2;
      road(g,e,0,h,xa.inf||0,ppu); road(g,e,e.L-h,e.L,xb.inf||0,ppu); } }
  // نشانهٔ ساختمان‌ها در زوم کم
  if(view.z<9 && view.z>3.4){ const px=1/ppu; S.R.forEach((x,i)=>{ const r=REG[i]; if(r.lx<rect[0]||r.lx>rect[2]||r.ly<rect[1]||r.ly>rect[3]) return; let n=0; const s=4.2*px;
      const put=(b,d,mil)=>{ g.fillStyle=d>=60?'#d0402c':d>12?'#e07a2c':(mil?'#4b6a2e':'#3d6f9a'); g.fillRect(r.lx+(n%4-1.5)*s*1.5-s/2, r.ly+(Math.floor(n/4)+1.4)*s*1.5-s/2, s, s); n++; };
      x.eb.forEach((b,j)=>put(b,(x.ebd||[])[j]||0,0)); x.mb.forEach((b,j)=>put(b,(x.mbd||[])[j]||0,1)); (x.q||[]).forEach(q=>{ if(q.k!=='inf'){ g.fillStyle='#e8b62c'; g.fillRect(r.lx+(n%4-1.5)*s*1.5-s/2, r.ly+(Math.floor(n/4)+1.4)*s*1.5-s/2, s, s); n++; } }); }); }
}
/* همگام‌سازی مدل ساختمان‌ها با موتور، فقط برای مناطق دیده‌شده */
const LIVE=new Map(); let lastSync=0;
function syncSites(){ const S=U.getS(); if(!S) return; const now=performance.now(); if(now-lastSync<400) return; lastSync=now;
  const c=U.cam; const want=new Set();
  if(c.z>=8){ const [vw,vh]=U.vw(); const hw=vw/c.z*1.2, hh=vh/c.z*1.6;
    for(let i=0;i<REG.length;i++){ const r=REG[i]; if(Math.abs(r.lx-c.x)>hw+3||Math.abs(r.ly-c.y)>hh+3) continue; const x=S.R[i]; const sl=slots(i); let si=0, ci=0;
      const add=(id,k,st,prog,dmg,rep)=>{ let pos; if(k==='nav'){ pos=sl.c[ci++]||sl.s[si++%sl.s.length]; } else pos=sl.s[si++%sl.s.length]; if(!pos) return;
        const key=[k,st,Math.round(prog*20),Math.round(dmg/5),rep?1:0].join(':'); want.add(id);
        if(LIVE.get(id)!==key){ LIVE.set(id,key); M3.site(id,{k,x:pos[0],y:pos[1],st,prog,dmg,rep}); } };
      x.eb.forEach((b,j)=>{ const d=(x.ebd||[])[j]||0; add('e'+i+'_'+j,b,d>=60?'ruin':'ok',1,d,(x.rep||[]).some(r=>r.a==='e'&&r.j===j)); });
      x.mb.forEach((b,j)=>{ const d=(x.mbd||[])[j]||0; add('m'+i+'_'+j,b,d>=60?'ruin':'ok',1,d,(x.rep||[]).some(r=>r.a==='m'&&r.j===j)); });
      (x.q||[]).forEach((q,j)=>{ if(q.k==='inf'||!D.B[q.k]) return; add('q'+i+'_'+j,q.k,'build',j===0? 1-q.t/(q.t0||q.t||1) : 0,0,false); }); } }
  for(const id of [...LIVE.keys()]) if(!want.has(id)){ M3.removeSite(id); LIVE.delete(id); } }
/* راه‌اندازی */
let sig='', own='', nFr=0, ready=false;
function ownSig(S){ let s=''; for(let i=0;i<S.R.length;i++){ const x=S.R[i]; s+=x.c+(x.inf||0); } return s; }
function frame(){ if(!ready) return; const c=U.cam, S=U.getS(); M3.setView(c.x,c.y,c.z);
  if(S && (++nFr%20===0 || !own)){ const o=ownSig(S)+'|'+(U.getMode()!==1? S.day : ''); if(o!==own){ own=o; M3.invalidateOverlay(); } }
  const s2=U.layerSig(); if(s2!==sig){ sig=s2; M3.invalidateOverlay(); }
  syncSites(); }
U.m3={frame:()=>{}};
M3.init({el, base:'map3d/data/', drawOverlay:overlay}).then(()=>{ ready=true; M3.minZ=0.25; M3.maxZ=420; U.maxZ=260;
  U.setProj((x,y)=>{ const p=M3.project(x,y); return [p[0],p[1]]; }, (sx,sy)=>{ const p=M3.pick(sx,sy); if(p) return p; const c=U.cam, [vw,vh]=U.vw(); return [(sx-vw/2)/c.z+c.x,(sy-vh/2)/c.z+c.y]; });
  U.m3.frame=frame; U.m3.ready=true; U.setDirty();
  addEventListener('resize',()=>{ M3.resize(); U.setDirty(); }); }).catch(e=>{ console.warn('نقشهٔ سه‌بعدی بار نشد',e); el.remove(); document.body.classList.remove('m3on'); U.m3=null; U.setDirty(); });
// بازسازی از برگهٔ منطقه
U.acts.rep=p=>{ const r=E.repair(+p[1],p[2],+p[3]); if(r) return r; U.toast('بازسازی آغاز شد'); U.topbar(); U.renderSheet(); U.setDirty(); return true; };
// نمایش حمله و انفجار روی زمین سه‌بعدی
const fx0=E.onFx; E.onFx=function(k,o){ try{ if(ready && o && o.to!=null && REG[o.to]){ const t=REG[o.to]; const n=Math.min(4,Math.max(1,o.hit||1));
    for(let q=0;q<n;q++) setTimeout(()=>M3.boom(t.lx+(Math.random()-0.5)*0.6, t.ly+(Math.random()-0.5)*0.6, q===0), q*180); } }catch(e){} return fx0&&fx0.apply(this,arguments); };
})();
