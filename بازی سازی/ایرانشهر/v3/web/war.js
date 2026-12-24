/* ایرانشهر — جنگ و حرکت نیروها: حرکت روان لشکرها، مسیر متحرک با زمان رسیدن، هدف‌های حمله، کارت نبرد و پیام‌های جنگ */
(function(){
const E=window.ENG, D=window.GD, U=window.UI, REG=E.REG, fa=E.fa;
const S=()=>U.getS();
U.drawPaths=true;
const moving=u=>u.k==='div' && u.o==='IRN' && u.path && u.path.length && u.atk<0 && u.sz==null;
U.isMoving=moving;
const a0=U.anim; U.anim=()=>{ if(a0()) return true; const s=S(); if(!s) return false; const m=U.getMode(); if(m===2) return false;
  if(U.sel() && U.sel().k==='div') return true;
  return s.U.some(u=>u.o==='IRN'&&u.k==='div'&&u.path&&u.path.length) || s.R.some(x=>x._bat>0); };
const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
/* راه میان دو منطقه: همان نواری که روی نقشه کشیده شده؛ نیرو روی خود راه می‌رود، نه خط راست میان دو شهر */
let RX=null; const RC={}; U.road=function(a,b){ const k=a+'>'+b; if(k in RC) return RC[k]; const J=window.M3J&&window.M3J['roads.json']; if(!J) return null; if(!RX){ RX=new Map(); J.E.forEach(e=>{ RX.set(e.a+'>'+e.b,[e,0]); if(!RX.has(e.b+'>'+e.a)) RX.set(e.b+'>'+e.a,[e,1]); }); }
  const q=RX.get(k); if(!q) return RC[k]=null; const M3=window.MAP3D; let p; if(M3&&M3.edgeGeo) p=M3.edgeGeo(q[0]).pt.map(z=>[z[0],z[1]]); else { p=[]; for(let i=0;i<q[0].p.length;i+=2) p.push([q[0].p[i],q[0].p[i+1]]); } if(q[1]) p=p.slice().reverse();
  const A=REG[a], B=REG[b]; if(Math.hypot(p[0][0]-A.lx,p[0][1]-A.ly)>.3) p=[[A.lx,A.ly],...p]; else p[0]=[A.lx,A.ly]; const z=p[p.length-1]; if(Math.hypot(z[0]-B.lx,z[1]-B.ly)>.3) p=[...p,[B.lx,B.ly]]; else p[p.length-1]=[B.lx,B.ly]; const c=[0]; for(let i=1;i<p.length;i++) c.push(c[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1])); return RC[k]={p,c,L:c[c.length-1]}; };
U.onRoad=function(a,b,e){ const g=U.road(a,b); if(!g||!g.L){ const A=REG[a], B=REG[b]; return [A.lx+(B.lx-A.lx)*e, A.ly+(B.ly-A.ly)*e, Math.atan2(B.ly-A.ly,B.lx-A.lx), 0]; }
  const s=Math.max(0,Math.min(g.L,g.L*e)); let i=0, j=g.c.length-1; while(j-i>1){ const m=(i+j)>>1; if(g.c[m]>s) j=m; else i=m; } const t=(s-g.c[i])/((g.c[j]-g.c[i])||1), p=g.p[i], q=g.p[j]; return [p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t, Math.atan2(q[1]-p[1],q[0]-p[0]), i]; };
E.roadF=(a,b)=>{ const g=U.road(a,b); if(!g||!g.L) return 1; const A=REG[a], B=REG[b]; return Math.max(1,Math.min(1.6,g.L/(Math.hypot(A.lx-B.lx,A.ly-B.ly)||1)/1.06)); };
U.legE=u=>ez(Math.min(1,(u.pg||0)+U.dayFrac()/Math.max(1,u.leg||1)));
function posOf(u){ return U.onRoad(u.r,u.path[0],U.legE(u)); }
/* نقطه‌های مسیر برای کشیدن: از جای فعلی تا مقصد، روی راه‌ها */
function track(u,mv){ const o=[]; let a=u.r; u.path.forEach((b,k)=>{ const g=U.road(a,b); let i0=0; if(!k){ const q=mv?U.onRoad(a,b,U.legE(u)):[REG[a].lx,REG[a].ly,0,0]; o.push([q[0],q[1]]); i0=mv&&g?q[3]+1:1; } if(g){ const st=Math.max(1,Math.round(1.6/U.cam.z*6)); for(let i=i0;i<g.p.length-1;i+=st) o.push(g.p[i]); } o.push([REG[b].lx,REG[b].ly]); a=b; }); return o; }
function wTo(c){ const cam=U.cam, [VW,VH,DPR]=U.vw(); c.setTransform(DPR*cam.z,0,0,DPR*cam.z,DPR*(VW/2-cam.x*cam.z),DPR*(VH/2-cam.y*cam.z)); }
function sTo(c){ const DPR=U.vw()[2]; c.setTransform(DPR,0,0,DPR,0,0); }
function tok(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
U.drawHooks.push(function(c){ const s=S(); if(!s) return; const mode=U.getMode(); U.mvTokens=[]; if(mode===2) return;
  const t=performance.now(), sel=U.sel(), RP=U.RP(), cam=U.cam;
  // ۱) هدف‌های انتخاب: همسایه‌های دشمن قرمز، همسایه‌های قابل عبور سبز
  if(sel && sel.k==='div' && sel.r!=null){ wTo(c); const pulse=0.5+0.5*Math.sin(t/260);
    REG[sel.r].nb.forEach(j=>{ const cc=s.R[j].c; const en=E.enemy(cc), ok=E.passable(cc)||cc==='IRN';
      if(!en&&!ok) return; c.globalAlpha=en?0.22+0.18*pulse:0.12; c.fillStyle=en?'#ff3b3b':'#5fd38a'; c.fill(RP[j]); c.globalAlpha=1;
      c.lineWidth=(en?2.4:1.4)/cam.z; c.strokeStyle=en?'#ff6b5a':'#7fe0a0'; c.stroke(RP[j]); });
    c.lineWidth=(2.5+1.5*pulse)/cam.z; c.strokeStyle='#fff'; c.stroke(RP[sel.r]); sTo(c); }
  // ۲) مسیرها با خط‌چین متحرک و نشان مقصد
  sTo(c); c.lineCap='round'; c.lineJoin='round'; const drawn=new Set();
  s.U.forEach(u=>{ if(u.o!=='IRN'||u.k!=='div'||!u.path||!u.path.length) return;
    const atk=u.atk>=0; const tk=u.r+'>'+u.path.join()+'|'+(atk?'a':(u.pg||0).toFixed(2)); if(drawn.has(tk)) return; drawn.add(tk); /* چند لشکر روی یک مسیر، یک خط */
    const pts=track(u,moving(u)).map(p=>U.toS(p[0],p[1]));
    c.setLineDash([7,6]); c.lineDashOffset=-(t/45)%13; c.lineWidth=2.4; c.strokeStyle=atk?'rgba(255,90,70,.95)':'rgba(255,224,138,.95)';
    c.beginPath(); c.moveTo(pts[0][0],pts[0][1]); for(let k=1;k<pts.length;k++) c.lineTo(pts[k][0],pts[k][1]); c.stroke(); c.setLineDash([]);
    const L=pts[pts.length-1]; c.fillStyle=atk?'#ff5a46':'#ffe08a'; c.beginPath(); c.arc(L[0],L[1],5,0,7); c.fill(); c.strokeStyle='#111'; c.lineWidth=1.5; c.stroke();
    if(!atk){ const days=Math.max(1,Math.round(u.path.reduce((a,j,k,ar)=>a+E.legDays(u,k?ar[k-1]:u.r,j),0)*(1-0)-(u.pg||0)*(u.leg||1)));
      c.font='700 11px Vazirmatn, Tahoma'; c.textAlign='center'; c.textBaseline='middle'; const txt=fa(days)+' روز';
      const w=c.measureText(txt).width+10; c.fillStyle='rgba(12,16,22,.85)'; tok(c,L[0]-w/2,L[1]-24,w,16,6); c.fill(); c.fillStyle='#ffe08a'; c.fillText(txt,L[0],L[1]-16); } });
  // ۳) لشکرهای در حال حرکت
  const grp={}; s.U.forEach(u=>{ if(!moving(u)) return; const key=u.r+'>'+u.path[0]; (grp[key]=grp[key]||{key:'mv|'+key,r:u.r,o:'IRN',k:'div',u:[]}).u.push(u); });
  Object.values(grp).forEach(g=>{ const [wx,wy,ang]=posOf(g.u[0]); const [sx,sy0]=U.toS(wx,wy); const sy=sy0+(U.m3&&U.m3.ready&&U.cam.z>=6?22:14); if(sx<-40||sx>innerWidth+40||sy<-40||sy>innerHeight+40) return;
    const w=50,h=26,x0=sx-w/2,y0=sy-h/2, on=sel&&sel.key===g.key, bob=Math.sin(t/140)*1.2;
    // گرد و خاک پشت لشکر در حال حرکت
    if(!(U.m3&&U.m3.ready&&U.cam.z>=6)){ const dx=Math.cos(ang), dy=Math.sin(ang); for(let k=0;k<5;k++){ const ph=((t/520)+k/5)%1; const d=24+ph*26, px=sx-dx*d+Math.sin(k*2.3+t/400)*3, py=sy-dy*d+4-ph*4;
      c.globalAlpha=0.32*(1-ph); c.fillStyle='#c8b48a'; c.beginPath(); c.arc(px,py,3+ph*6,0,7); c.fill(); } c.globalAlpha=1; }
    c.save(); c.translate(0,bob); c.fillStyle='rgba(12,16,22,.92)'; tok(c,x0,y0,w,h,6); c.fill(); c.lineWidth=on?2.6:1.6; c.strokeStyle=on?'#fff':(U.IRC||'#d6a72c'); c.stroke();
    // نشان جهت
    c.save(); c.translate(sx+w/2+5,sy); c.rotate(ang); c.fillStyle='#ffe08a'; c.beginPath(); c.moveTo(6,0); c.lineTo(-3,-5); c.lineTo(-3,5); c.closePath(); c.fill(); c.restore();
    const str=g.u.reduce((a,u)=>a+u.str,0)/g.u.length, org=g.u.reduce((a,u)=>a+u.org,0)/g.u.length;
    c.fillStyle=U.IRC||'#d6a72c'; c.fillRect(x0+2,y0+h-4,(w-4)*str/100,2); c.fillStyle='#7fd0ff'; c.fillRect(x0+2,y0+h-2,(w-4)*org/100,1.5);
    c.font='600 11px Vazirmatn, Tahoma'; c.textAlign='center'; c.textBaseline='middle';
    if(U.drawIcon){ U.drawIcon(c,'div:'+((g.u[0]&&g.u[0].tpl)||'inf'),sx-10,sy-1,U.IRC||'#d6a72c',true); c.fillStyle='#fff'; c.fillText(fa(g.u.length),sx+11,sy-1); } else { c.fillStyle='#fff'; c.fillText('⚔ '+fa(g.u.length),sx,sy-1); }
    c.restore(); U.mvTokens.push({x0,y0,w,h,s:g}); });
  // ۴) کارت نبرد
  s.R.forEach((x,i)=>{ if(!(x._bat>0)) return; const att=s.U.filter(u=>u.k==='div'&&u.atk===i); if(!att.length&&x.c!=='IRN'&&!E.enemy(x.c)) return;
    const mineAtk=att.some(u=>u.o==='IRN'), mineDef=x.c==='IRN'; if(!mineAtk&&!mineDef&&!(cam.z>2.5)) return;
    const [sx,sy]=U.toS(REG[i].lx,REG[i].ly); if(sx<-60||sx>innerWidth+60||sy<-60||sy>innerHeight+60) return;
    const aOrg=att.length?att.reduce((a,u)=>a+u.org,0)/att.length:0, dOrg=Math.max(0,Math.min(100,x._gorg==null?100:x._gorg));
    const w=86,h=30,x0=sx-w/2,y0=sy-44, shake=Math.sin(t/55)*1.4;
    c.save(); c.translate(shake,0); c.fillStyle='rgba(30,8,8,.92)'; tok(c,x0,y0,w,h,7); c.fill(); c.lineWidth=1.6; c.strokeStyle=mineAtk?'#ffb347':'#ff5a46'; c.stroke();
    c.font='14px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('⚔️',x0+13,y0+11);
    c.font='700 9.5px Vazirmatn, Tahoma'; c.fillStyle='#fff'; c.fillText(mineAtk?'حملهٔ ما':'دفاع ما',x0+w/2+8,y0+9);
    // خط تعادل: زرد طرف ما، قرمز طرف دشمن؛ نشانه به سوی طرف قوی‌تر می‌رود
    const bx=x0+26,bw=w-32; c.fillStyle='#3a1414'; c.fillRect(bx,y0+18,bw,6);
    const bb=E.batBal(i); if(bb&&U.bal){ const v=U.balS('b'+i,mineDef||(bb.def!=='IRN'&&E.status(bb.def)==='ally')?-bb.b:bb.b); U.balDraw(c,bx,y0+17,bw,8,v); }
    else { c.fillStyle='#ff5a46'; c.fillRect(bx,y0+18,bw*dOrg/100,3); c.fillStyle='#ffd25a'; c.fillRect(bx,y0+21,bw*aOrg/100,3); }
    c.restore();
    // جرقه‌ها
    for(let k=0;k<3;k++){ const ph=((t/600)+k/3)%1; c.globalAlpha=1-ph; c.fillStyle=k%2?'#ffb347':'#ff6b3b'; c.beginPath(); c.arc(sx+Math.sin(k*2.3+t/300)*14, sy-6-ph*14, 2.5*(1-ph)+1,0,7); c.fill(); }
    c.globalAlpha=1; });
});
// پیام‌های جنگ
const f0=E.onFx; const seen={};
E.onFx=function(kind,o){ f0&&f0(kind,o); const s=S(); if(!s||o.to==null||!REG[o.to]) return; const nm=REG[o.to].n;
  if(kind==='battle'){ const k=o.to; if(seen[k]&&s.day-seen[k]<20) return; seen[k]=s.day;
    if(o.side==='IRN') U.toast('⚔ نبرد برای '+nm+' آغاز شد'); else if(s.R[o.to].c==='IRN') U.toast('⚠ '+E.name(o.side)+' به '+nm+' حمله کرد'); }
  if(kind==='cap'){ if(o.side==='IRN') U.toast('🚩 '+nm+' گرفته شد'); else if(s.R[o.to].o==='IRN'||s.R[o.to].c==='IRN') U.toast('⚠ '+nm+' از دست رفت'); }
};
// نشان روی زبانه‌ها: جایگاه پژوهش خالی و جنگ در جریان
function badges(){ const s=S(); if(!s) return; const tb=k=>document.querySelector('#tabs button[data-tab="'+k+'"]');
  const free=E.rSlots()-s.rs.length; const r=tb('res'); if(r){ r.classList.toggle('bd',free>0); r.classList.toggle('res',free>0); r.dataset.bd=free>0?fa(free):''; }
  const wars=Object.keys(s.C).filter(t=>s.C[t].st==='war').length, bats=s.R.filter(x=>x._bat>0&&(x.c==='IRN'||s.U.some(u=>u.o==='IRN'&&u.atk>=0&&s.R[u.atk]===x))).length;
  const m=tb('mil'); if(m){ const on=wars>0; m.classList.toggle('bd',on); m.classList.toggle('war',on); m.dataset.bd=on?(bats?fa(bats):'!'):''; } }
setInterval(badges,800);
// منوی بازی: ذخیره و خروج
U.sheets.menu=function(){ const s=S(); let h='<div class="card"><p class="mut">بازی هر چند روز خودکار ذخیره می‌شود. ذخیره روی همین دستگاه می‌ماند.</p>'+
  '<div class="btns col">'+U.btn('slots','ذخیره و بازی‌های ذخیره‌شده','')+U.btn('goals','هدف‌ها و کارنامه','')+U.btn('tour','راهنما و نبرد آموزشی','')+U.btn('menu','ذخیره و خروج به صفحهٔ اول','warn')+U.btn('menuclose','ادامهٔ بازی','ghost')+'</div></div>';
  return ['منوی بازی', h]; };
U.acts.menuclose=()=>{ U.closeSheet(); return true; };
document.getElementById('menuBtn').addEventListener('click',()=>{ if(U.sheetKey()==='menu'){ U.closeSheet(); return; } U.pause(true); U.openSheet('menu', U.sheets.menu); });
})();
/* انیمیشن حملهٔ هوایی و دریایی که با لمس منطقه فرمان داده می‌شود */
(function(){ const U=window.UI, E=window.ENG;
U.fxStrike=function(k,i,units){ if(!E.onFx||!units||!units.length) return; const h=units[0].home!=null?units[0].home:units[0].r;
  E.onFx(k==='air'?'bomb':'naval',{to:i, from:h, side:'IRN', n:units.length}); };
})();
