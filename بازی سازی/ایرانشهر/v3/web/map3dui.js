/* ایرانشهر — نقشهٔ سه‌بعدی جهان در بازی (۱.۶، نقشهٔ نسخهٔ ۲)
   زمین WebGL با پستی‌وبلندی زیر بوم دوبعدی؛ رنگ مناطق، مرزها و راه‌ها روی زمین کشیده می‌شوند،
   برچسب‌ها و یگان‌ها با دوربین کج جابه‌جا می‌شوند و ساختمان‌ها، شهرها، راه‌ها، نیروها و جنگ مدل سه‌بعدی دارند. */
(function(){
const U=window.UI, E=window.ENG, D=window.GD, M3=window.MAP3D, M=window.MAPDATA, REG=E.REG, fa=E.fa;
/* بازی فقط سه‌بعدی است. اگر دستگاه نتواند، به‌جای صفحهٔ خالی پیام روشن می‌آید */
function noMap(t,x,b,fn){ if(document.getElementById('no3d')) return; const d=document.createElement('div'); d.id='no3d'; d.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:24px;background:#0b1622;color:#e8eef5;font-family:Vazirmatn,Tahoma,sans-serif;direction:rtl;text-align:center'; d.innerHTML='<div style="max-width:420px"><b style="display:block;font-size:19px;margin-bottom:10px;color:#ffe08a">'+t+'</b><p style="line-height:2;margin:0 0 16px;font-size:14px">'+x+'</p><button style="font:700 15px Vazirmatn,Tahoma;padding:12px 26px;border-radius:12px;border:0;background:#d6a72c;color:#14202c">'+b+'</button></div>'; d.querySelector('button').onclick=fn; document.body.appendChild(d); }
const again=()=>{ try{ if(U.getS&&U.getS()) U.saveGame(true); sessionStorage.setItem('iranshahr-re','1'); }catch(e){} location.reload(); };
const cant=()=>noMap('نقشهٔ سه‌بعدی باز نشد','ایرانشهر با نقشهٔ سه‌بعدی بازی می‌شود و این دستگاه آن را نشان نداد. مرورگر یا گوشی را به‌روز کن، برنامه‌های باز را ببند و دوباره امتحان کن.','دوباره امتحان کن',again);
/* انتخاب قدیمی «نقشهٔ دوبعدی» به نقشهٔ سه‌بعدی سبک تبدیل می‌شود */
try{ if(localStorage.getItem('iranshahr-flat')==='1') localStorage.setItem('iranshahr-mapq','0'); localStorage.removeItem('iranshahr-flat'); }catch(e){}
if(!M3 || !window.THREE){ cant(); return; }
try{ const t=document.createElement('canvas'); if(!(t.getContext('webgl2')||t.getContext('webgl'))){ cant(); return; } }catch(e){ cant(); return; }
try{ M3.maxQ=localStorage.getItem('iranshahr-mapq')==='0'?0:2; }catch(e){ M3.maxQ=2; }
U.mapLight=v=>{ if(v===undefined) return M3.maxQ===0; try{ localStorage.setItem('iranshahr-mapq',v?'0':'2'); }catch(e){} M3.maxQ=v?0:2; M3.setQuality(M3.maxQ); U.setDirty(); };
const el=document.createElement('div'); el.id='m3'; const cv=document.getElementById('map'); cv.parentNode.insertBefore(el, cv);
document.body.classList.add('m3on');
/* چندضلعی مناطق برای جای ساختمان‌ها */
const ARC=M.arcs.map(a=>{ const o=new Float32Array(a.length); let x=0,y=0; for(let i=0;i<a.length;i+=2){ x+=a[i]; y+=a[i+1]; o[i]=x/2; o[i+1]=y/2; } return o; });
const rings=i=>{ const r=REG[i]; if(r._rings) return r._rings; return r._rings=M.r[i][3].map(ring=>{ const pts=[]; for(const ai of ring){ const a=ARC[ai<0?~ai:ai], n=a.length/2; for(let k=0;k<n;k++){ const id=ai<0?n-1-k:k; pts.push(a[id*2],a[id*2+1]); } } return pts; }); };
function inPoly(i,x,y){ const b=REG[i].bb; if(x<b[0]||x>b[2]||y<b[1]||y>b[3]) return false; let ins=false;
  for(const p of rings(i)){ for(let a=0,c=p.length-2;a<p.length;c=a,a+=2){ const xi=p[a],yi=p[a+1],xj=p[c],yj=p[c+1]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) ins=!ins; } } return ins; }
/* جای ساختمان‌ها: بیرون شهر، با فاصلهٔ کافی؛ در منطقه‌های کوچک فشرده‌تر */
const SL={}, US={};
const okPt=(i,x,y,sl)=>inPoly(i,x,y)&&M3.isLand(x,y)&&M3.slopeAt(x,y)<=sl;
function slots(i){ if(SL[i]) return SL[i]; const r=REG[i], out=[], coast=[]; const big=Math.max(1.25,Math.min(2.2,Math.sqrt(r.km||1000)/170));
  for(const [r0,sp,sl] of [[2.0,big,.09],[1.5,1.2,.12],[.9,.9,.2],[0,.6,.4]]){ if(out.length>=12) break;
    for(let k=0;k<1500 && out.length<12;k++){ const a=k*2.39996, rr=r0+sp*.42*Math.sqrt(k); if(rr>r0+14*sp) break; const x=r.lx+Math.cos(a)*rr, y=r.ly+Math.sin(a)*rr;
      if(out.some(p=>Math.hypot(p[0]-x,p[1]-y)<sp)||!okPt(i,x,y,sl)) continue; out.push([x,y]); } if(out.length>=8) break; }
  if(r.coast) for(let k=0;k<1600 && coast.length<3;k++){ const a=k*2.39996, rr=0.3*Math.sqrt(k); const x=r.lx+Math.cos(a)*rr, y=r.ly+Math.sin(a)*rr;
    if(!inPoly(i,x,y)||!M3.isLand(x,y)) continue; let w=0; for(let t=0;t<8;t++){ if(!M3.isLand(x+Math.cos(t*0.785)*0.45,y+Math.sin(t*0.785)*0.45)) w++; }
    if(w>=2 && w<=5 && !coast.some(p=>Math.hypot(p[0]-x,p[1]-y)<1.1)) coast.push([x,y]); }
  if(!out.length) out.push([r.lx,r.ly]); return SL[i]={s:out, c:coast}; }
/* جای ایستادن نیروها: پایین شهر، تا نشان دوبعدی زیرشان بنشیند */
function uslots(i){ if(US[i]) return US[i]; const r=REG[i], out=[];
  for(const R of [1.7,1.2,2.6,.8]) for(const a of [1.57,.75,2.4,-.1,3.24,4.71]){ if(out.length>=6) break; const x=r.lx+Math.cos(a)*R, y=r.ly+Math.sin(a)*R; if(out.some(p=>Math.hypot(p[0]-x,p[1]-y)<.9)||!okPt(i,x,y,.2)) continue; out.push([x,y]); }
  if(!out.length) out.push([r.lx,r.ly]); return US[i]=out; }
let RD=null; const J0=window.M3J&&window.M3J['roads.json'];
/* راه‌ها نوار سه‌بعدی‌اند؛ سطح و آسیب هر منطقه را خود نقشه از موتور می‌خواند */
function bindRoads(j){ RD=j; const R=i=>{ const S=U.getS(); return S&&S.R[i]; }; M3.roads(RD.E,{level:i=>{ const x=R(i); return x?x.inf||0:0; }, dmg:i=>{ const x=R(i), v=x?(x.dmg||0)*100:0; return v>12?Math.min(100,v):0; }}); }
function overlay(g,rect,ppu,view){ const S=U.getS(); if(S) U.drawLand(g,rect,1/ppu); }
/* نشانهٔ ساختمان‌ها در زوم میانی؛ با پیدا شدن مدل سه‌بعدی نرم محو می‌شود */
U.drawHooks.unshift(c=>{ const S=U.getS(), z=U.cam.z, a=U.ss(3.2,4.2,z)*(1-U.ss(7.6,8.8,z)); if(!S||a<.02||U.getMode()===2) return; const [vw,vh]=U.vw(), s=4.2; c.save(); S.R.forEach((x,i)=>{ if(!x.eb.length&&!x.mb.length&&!(x.q&&x.q.length)) return; const r=REG[i]; if(!near(r.lx,r.ly,1)) return; const [X,Y]=U.toS(r.lx,r.ly); if(X<-20||Y<-30||X>vw+20||Y>vh+10) return; let n=0; const put=col=>{ c.globalAlpha=a; c.fillStyle=col; c.fillRect(X+(n%4-1.5)*s*1.5-s/2,Y+(Math.floor(n/4)+1.4)*s*1.5-s/2,s,s); n++; };
  x.eb.forEach((b,j)=>{ const d=(x.ebd||[])[j]||0; put(d>=60?'#d0402c':d>12?'#e07a2c':'#5f9fd6'); }); x.mb.forEach((b,j)=>{ const d=(x.mbd||[])[j]||0; put(d>=60?'#d0402c':d>12?'#e07a2c':'#7da04c'); }); (x.q||[]).forEach(q=>{ if(q.k!=='inf') put('#e8b62c'); }); }); c.restore(); });
/* همگام‌سازی مدل ساختمان‌ها با موتور، فقط برای مناطق دیده‌شده */
const LIVE=new Map(); let lastSync=0;
const near=(x,y,p)=>{ const c=U.cam,[vw,vh]=U.vw(); return Math.abs(x-c.x)<vw/c.z*.85+p && Math.abs(y-c.y)<vh/c.z*1.25+p; };
function syncSites(S){ const now=performance.now(); if(now-lastSync<400) return; lastSync=now; const want=new Set(); let bud=8;
  if(U.cam.z>=6.8) for(let i=0;i<REG.length;i++){ const r=REG[i]; if(!near(r.lx,r.ly,4)) continue; const x=S.R[i]; if(!x.eb.length&&!x.mb.length&&!(x.q&&x.q.length)) continue;
      if(!SL[i]&&bud--<=0){ lastSync=0; continue; } const sl=slots(i), lv=1+Math.min(2,Math.floor((x.inf||0)/2)); let si=0, ci=0;
      const add=(id,k,st,prog,dmg,rep)=>{ let pos; if(k==='nav') pos=sl.c[ci++]; if(!pos) pos=sl.s[si++%sl.s.length];
        const key=[k,st,Math.round(prog*20),Math.round(dmg/5),rep?1:0,lv].join(':'); want.add(id);
        if(LIVE.get(id)!==key){ LIVE.set(id,key); M3.site(id,{k,x:pos[0],y:pos[1],st,prog,dmg,rep,lv,side:colOf(x.c)}); } };
      x.eb.forEach((b,j)=>{ const d=(x.ebd||[])[j]||0; add('e'+i+'_'+j,b,d>=60?'ruin':'ok',1,d,(x.rep||[]).some(r=>r.a==='e'&&r.j===j)); });
      x.mb.forEach((b,j)=>{ const d=(x.mbd||[])[j]||0; add('m'+i+'_'+j,b,d>=60?'ruin':'ok',1,d,(x.rep||[]).some(r=>r.a==='m'&&r.j===j)); });
      (x.q||[]).forEach((q,j)=>{ if(q.k==='inf'||!D.B[q.k]) return; add('q'+i+'_'+j,q.k,'build',j===0? 1-q.t/(q.t0||q.t||1) : 0,0,false); }); }
  for(const id of [...LIVE.keys()]) if(!want.has(id)){ M3.removeSite(id); LIVE.delete(id); } }
/* ───── پایگاه‌های آمریکا: مدل بر پایهٔ نوع پایگاه، با آتشبار پاتریوت در کنارش ───── */
const USP={}, USL=new Map(); let lastUS=0, usSig=''; const US_SZ=1.25;
function usSpot(b,k){ const q='u'+b.id; if(USP[q]!==undefined) return USP[q]; const p=E.proj?E.proj(b.lon,b.lat):[REG[b.r].lx,REG[b.r].ly]; let best=null,bs=1e9; const sea=k==='usnav';
  for(let i=0;i<500;i++){ const a=i*2.39996, r=.12*Math.sqrt(i)*(sea?1.6:1), x=p[0]+Math.cos(a)*r, y=p[1]+Math.sin(a)*r; if(!M3.isLand(x,y)) continue; let w=0; for(let t=0;t<8;t++) if(!M3.isLand(x+Math.cos(t*.785)*.5,y+Math.sin(t*.785)*.5)) w++; const s=r+(sea?(w>=2&&w<=6?0:4):w*.5)+(M3.slopeAt(x,y)>.12?1.5:0)+(Math.hypot(x-REG[b.r].lx,y-REG[b.r].ly)<1.1?1.2:0); if(s<bs){ bs=s; best=[x,y]; } }
  if(!best) return USP[q]=[p[0],p[1],null]; let ad=null,as=1e9; for(let i=0;i<60;i++){ const a=i*2.39996, r=1.35+.05*i, x=best[0]+Math.cos(a)*r, y=best[1]+Math.sin(a)*r; if(!M3.isLand(x,y)) continue; const s=r+(M3.slopeAt(x,y)>.14?1:0); if(s<as){ as=s; ad=[x,y]; } } return USP[q]=[best[0],best[1],ad]; }
function syncBases(S){ const now=performance.now(); if(now-lastUS<500) return; lastUS=now; const want=new Set(); if(U.cam.z>=M3.siteMinZ*.85&&E.usBases&&U.getMode()!==2){ const L=E.usBases(); /* پایگاه نابودشده تا یک سال ویرانه می‌ماند */
    for(const id in (S.baseDead||{})) if(S.baseDead[id]==='kill'){ const b=E.BASES[id]; if(b&&b.r>=0){ S.baseDeadD=S.baseDeadD||{}; if(S.baseDeadD[id]==null) S.baseDeadD[id]=S.day; if(S.day-S.baseDeadD[id]<365) L.push(Object.assign({lv:2,ruin:1},b)); } }
    for(const b of L){ const p0=E.proj?E.proj(b.lon,b.lat):[REG[b.r].lx,REG[b.r].ly]; if(!near(p0[0],p0[1],6)) continue; const K=E.baseKind(b), p=usSpot(b,K.k), hp=E.baseHp?E.baseHp(b.id):100, dmg=b.ruin?100:Math.max(b.off?30:0,Math.min(59,100-hp)); const put=(id,k,x,y,sz)=>{ want.add(id); const key=[k,b.lv,Math.round(dmg/5)].join(); if(USL.get(id)!==key){ USL.set(id,key); M3.site(id,{k,x,y,sz,lv:b.lv,dmg,st:b.ruin?'ruin':'ok',side:FOE}); } };
      put('us'+b.id,K.k,p[0],p[1],US_SZ); if(K.ad&&p[2]) put('ua'+b.id,'usad',p[2][0],p[2][1],1); } }
  for(const id of [...USL.keys()]) if(!want.has(id)){ M3.removeSite(id); USL.delete(id); }
  let sg=''; for(const id of USL.keys()){ const t=M3.sites.get(id); const q=U.cam.z/1.5; sg+=id+Math.round((t.x+(t.ox||0))*q)+','+Math.round((t.y+(t.oy||0))*q)+';'; } if(sg!==usSig){ usSig=sg; U.setDirty(); } } /* نام و جای لمس با مدل جابه‌جا شود */
U.usSite=id=>{ if(!ready||!USL.has('us'+id)) return null; const s=M3.sites.get('us'+id); return s?[s.x+(s.ox||0),s.y+(s.oy||0),M3.siteScale()*US_SZ,Math.min(1,(s.age||0)/.5)]:null; };
/* جای نشان دور همان جای مدل است تا هنگام زوم جابه‌جا نشود */
U.portPt=r=>{ if(!ready) return null; const R=REG[r], p=water('p'+r,R.lx,R.ly,45); return p; };
U.usAnchor=b=>{ if(!ready) return E.proj?E.proj(b.lon,b.lat):[REG[b.r].lx,REG[b.r].ly]; return usSpot(b,E.baseKind(b).k); };
U.sitePos=id=>{ const s=ready&&LIVE.has(id)&&M3.sites.get(id); return s?[s.x+(s.ox||0),s.y+(s.oy||0),M3.siteScale()]:null; };
/* شهرها: یک بار برای هر بازی */
let gameRef=null;
function newGame(S){ gameRef=S; for(const id of UL.keys()) M3.removeUnit(id); UL.clear(); PREV=null; PL.clear(); own='';
  REG.forEach((r,i)=>M3.city('c'+i,{x:r.lx,y:r.ly,pop:Math.min(1,Math.max(.1,(Math.log10(r.w||1e5)-4.6)/2.6)),inf:0,iran:S.R[i].o==='IRN'})); }
/* ───── نیروها ───── */
const MINE='#e0ad2e', FOE='#c8432f';
const foe=t=>E.enemy(t)||t==='REB'||t==='ISIS';
const colOf=t=>t==='IRN'?MINE:foe(t)?FOE:E.status(t)==='ally'?'#2f7fe0':'#8a8f98';
const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
const UL=new Map(), PL=new Map(); let PREV=null, MV=[], lastU=0, plSig='';
const visOf=(r,o)=>o==='IRN'||E.status(o)==='ally'||((foe(o)||o==='USA'||U.cam.z>2.5)&&(!E.seeAt||E.seeAt(r,o)));
const mvPos=u=>U.onRoad(u.r,u.path[0],U.legE(u)); /* روی خود راه */
/* خط جبهه: آخرین نقطهٔ خاک خودی در راه منطقهٔ هدف */
const FR={}; function front(a,b){ const k=a+'>'+b; if(FR[k]) return FR[k]; const A=REG[a], B=REG[b]; let p=uslots(a)[0], q=[B.lx,B.ly]; for(let t=.03;t<.99;t+=.02){ const [x,y]=U.onRoad(a,b,t); if(inPoly(b,x,y)){ q=[x,y]; break; } if(inPoly(a,x,y)&&M3.isLand(x,y)) p=[x,y]; } return FR[k]={p,q}; }
const lp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
/* نقطهٔ آب نزدیک بندر یا مرکز پهنهٔ دریا */
const WP={}; function water(key,x,y,max){ if(key in WP) return WP[key]; for(let k=0;k<17000;k++){ const a=k*2.39996, rr=.35*Math.sqrt(k); if(rr>max) break; const X=x+Math.cos(a)*rr, Y=y+Math.sin(a)*rr; if(M3.isLand(X,Y)||(U.seaAt&&U.seaAt(X,Y)<0)) continue; let ok=1; for(let t=0;t<8&&ok;t++) if(M3.isLand(X+Math.cos(t*.785)*.7,Y+Math.sin(t*.785)*.7)) ok=0; if(ok) return WP[key]=[X,Y]; } return WP[key]=null; }
/* جای ناوگان جهانی: روی راه آبی؛ فاصلهٔ کنار مرکز دریا هنگام حرکت نرم صفر می‌شود */
U.wfPos=(f,k)=>{ const ox=((k%3)-1)*10, oy=10+((k>>1)%2)*8, L=D.SEA.lab, A=U.seaOff(f.z,ox,oy); if(f.to==null) return [A[0],A[1],0]; const t=1-Math.max(0,(f.lg||0)-U.dayFrac())/Math.max(1,f.lt), e=ez(Math.max(0,Math.min(1,t))), p=U.seaPos(f.z,f.to,t), B=U.seaOff(f.to,ox,oy), a=Math.max(0,1-e*4), b=Math.max(0,e*4-3); const dx=(A[0]-L[f.z][0])*a+(B[0]-L[f.to][0])*b, dy=(A[1]-L[f.z][1])*a+(B[1]-L[f.to][1])*b; for(const m of [1,.6,.3]) if(U.seaAt(p[0]+dx*m,p[1]+dy*m)>=0&&!M3.isLand(p[0]+dx*m,p[1]+dy*m)) return [p[0]+dx*m,p[1]+dy*m,p[2]]; return p; };
function groups(S){ const G=new Map(), nst={}; const put=(id,o)=>{ let g=G.get(id); if(!g){ g=o(); g.id=id; g.c=0; G.set(id,g); } g.c++; return g; };
  const av=U.getMode()===3&&U.airV; S.U.forEach((u,ix)=>{ if(av&&u.k!=='sq') return; if(u.k==='nv'&&u.sz!=null){ if(u.o!=='IRN'||!D.SEA) return; const mv=u.sp&&u.sp.length, pk=mv?'mv|'+ix:'sea|'+u.sz; const p=U.seaPos(u.sz,mv?u.sp[0]:null,1-Math.max(0,(u.sleg||0)-U.dayFrac())/Math.max(1,u.slegT)); put('n|'+pk,()=>({k:'nv',o:u.o,x:p[0],y:p[1],w:1,pk,mv:0})); return; }
    if(u.r==null||!REG[u.r]) return; const r=REG[u.r];
    if(U.isMoving(u)){ const j=u.path[0]; const p=mvPos(u); put('v|'+u.r+'>'+j+'|'+(u.tpl||'inf'),()=>({k:u.tpl||'inf',o:u.o,x:p[0],y:p[1],mv:1,u,r:u.r,to:j})); return; }
    const at=u.k==='div'&&u.atk>=0&&REG[u.atk]?u.atk:-1;
    put([u.r,u.o,u.k,u.k==='div'?(u.tpl||'inf'):'',at].join('|'),()=>({k:u.k==='div'?(u.tpl||'inf'):u.k,d:u.k,o:u.o,r:u.r,at,mv:0})); });
  /* در هر منطقه برای هر طرف دو نوع پرشمارتر نشان داده می‌شود تا نقشه شلوغ نشود */
  const by={}; for(const g of G.values()) if(g.r!=null&&!g.mv) (by[g.r+'|'+g.o+'|'+g.d]=by[g.r+'|'+g.o+'|'+g.d]||[]).push(g);
  for(const k in by){ by[k].sort((a,b)=>(b.at>=0)-(a.at>=0)||b.c-a.c); by[k].forEach((g,n)=>{ if(n>1){ G.delete(g.id); by[k][0].c+=g.c; } }); }
  if(D.SEA){ (E.enemyFleets?E.enemyFleets():[]).forEach(f=>{ if((E.seaSee&&!E.seaSee(f.z))||(S.wf||[]).some(w=>w.t===f.t)) return; const L=U.seaOff(f.z,18,10); put('en|'+f.t,()=>({k:'nv',o:f.t,x:L[0],y:L[1],w:1,pk:'en|'+f.t})).c=Math.max(1,Math.round(f.n)); });
    (S.wf||[]).forEach((f,k)=>{ if(f.gone||(E.seaSee&&!E.seaSee(f.z)&&E.status(f.t)!=='ally')) return; const p=U.wfPos(f,k); put('wf|'+f.t+'|'+f.n,()=>({k:'nv',o:f.t,x:p[0],y:p[1],w:1,pk:'wf|'+f.t+'|'+f.n})).c=f.sz||1; }); }
  for(const g of G.values()) if(g.r!=null&&!g.mv){ if(!near(REG[g.r].lx,REG[g.r].ly,20)){ g.x=REG[g.r].lx; g.y=REG[g.r].ly; g.off=1; continue; } if(g.d==='nv'){ const r=REG[g.r], p=water('p'+g.r,r.lx,r.ly,45); if(!p){ g.off=1; continue; } g.x=p[0]; g.y=p[1]; g.pk=g.r+'|'+g.o+'|nv'; continue; }
      const n=nst[g.r]=(nst[g.r]==null?-1:nst[g.r])+1; g.pk=g.r+'|'+g.o+'|'+g.d; const s=uslots(g.r); let p=s[n%s.length]; if(g.d==='sq'){ /* جنگنده‌ها سمت دیگر شهر، دور از لشکرها */ let bd=-1; for(const q of s){ const d=Math.hypot(q[0]-s[0][0],q[1]-s[0][1]); if(d>bd){ bd=d; p=q; } } nst[g.r]--; } if(g.at>=0){ const f=front(g.r,g.at).p; p=[f[0]+(n?.8:0),f[1]+(n?.6:0)]; } g.x=p[0]; g.y=p[1]; }
  return G; }
function syncUnits(S){ const now=performance.now(); const hide=U.getMode()===2||U.cam.z<M3.unitMinZ;
  if(!hide) for(const g of MV){ const u=g.u, p=u.r===g.r&&u.path[0]===g.to? mvPos(u) : [REG[g.to].lx,REG[g.to].ly]; M3.unit(g.id,{x:p[0],y:p[1]}); }
  if(now-lastU<260) return; lastU=now;
  if(hide){ if(UL.size){ for(const id of UL.keys()) M3.removeUnit(id); UL.clear(); PL.clear(); } PREV=null; MV=[]; return; }
  const G=groups(S); MV=[]; PL.clear(); const show=[...G.values()].filter(g=>!g.off&&near(g.x,g.y,3)&&(g.w||g.mv||visOf(g.r,g.o))); if(show.length>90){ const c=U.cam; show.sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)); show.length=90; }
  const want=new Set(show.map(g=>g.id)); const gone=PREV?[...PREV.values()].filter(p=>!G.has(p.id)&&UL.has(p.id)):[];
  for(const g of show){ const o={k:g.k,n:g.c,side:colOf(g.o)};
    if(!UL.has(g.id)){ let q=null; if(PREV&&!PREV.has(g.id)&&!g.w){ /* همان نیرو با شناسهٔ تازه: از جای قبلی‌اش راه می‌افتد */
        const lk=p=>p.o===g.o&&p.k===g.k&&(p.r===g.r||p.to===g.r||(g.r!=null&&p.r!=null&&(REG[g.r].nb||[]).includes(p.r)));
        const a=gone.find(lk)||(g.mv||g.at>=0?[...PREV.values()].find(p=>UL.has(p.id)&&p.o===g.o&&p.k===g.k&&p.r===g.r):null); const u=a&&M3.units.get(a.id); if(u) q=[u.x+u.ox,u.y+u.oy]; }
      if(q){ M3.unit(g.id,{...o,x:q[0],y:q[1]}); if(g.mv) M3.unit(g.id,{x:g.x,y:g.y}); else if(Math.hypot(q[0]-g.x,q[1]-g.y)>.15) M3.move(g.id,[q,[g.x,g.y]],{dur:1.8}); } else M3.unit(g.id,{...o,x:g.x,y:g.y}); }
    else M3.unit(g.id,{...o,x:g.x,y:g.y});
    UL.set(g.id,g); if(g.mv) MV.push(g); if(g.pk&&!PL.has(g.pk)) PL.set(g.pk,g.id); }
  for(const id of [...UL.keys()]) if(!want.has(id)){ M3.removeUnit(id); UL.delete(id); }
  PREV=G; let sg=''; for(const [k,id] of PL){ const u=M3.units.get(id); if(u) sg+=k+Math.round((u.x+u.tx)*4)+','+Math.round((u.y+u.ty)*4)+';'; } if(sg!==plSig){ plSig=sg; U.setDirty(); } }
/* نشان دوبعدی زیر مدل همان نیرو می‌نشیند (ui.js این را می‌پرسد) */
function plate(s){ if(!ready||U.cam.z<M3.unitMinZ) return null; const id=PL.get(s.key||s.r+'|'+s.o+'|'+s.k), u=id&&M3.units.get(id); if(!u) return null; const p=M3.project(u.x+(u.path?0:u.tx),u.y+(u.path?0:u.ty)); return [p[0],p[1]+Math.min(42,18+M3.unitScale()*U.cam.z*.2)+(u.d==='air'?4:0)]; }
/* ───── جنگ و حمله ───── */
const inV=(x,y,m)=>{ const p=M3.project(x,y), [vw,vh]=U.vw(); return p[2]!==false&&p[0]>-m&&p[1]>-m&&p[0]<vw+m&&p[1]<vh+m; };
const rnd=(a,b)=>a+Math.random()*(b-a), later=(f,ms)=>setTimeout(()=>{ try{ f(); }catch(e){} },ms);
function siteIn(i,want){ const A=[]; for(const id of LIVE.keys()){ const m=/^([em])(\d+)_/.exec(id); if(m&&+m[2]===i){ const s=M3.sites.get(id); if(s&&(!want||s.k===want)) A.push(s); } } return A; }
function aim(i,want){ const A=siteIn(i,want); if(A.length&&(want||Math.random()<.75)){ const s=A[Math.random()*A.length|0]; return [s.x,s.y]; } const r=REG[i], a=Math.random()*6.28, d=want?0:rnd(.2,1.1); return [r.lx+Math.cos(a)*d,r.ly+Math.sin(a)*d]; }
function baseOf(side,to,b){ const S=U.getS(), t=REG[to]; let best=-1,bd=1e18; for(const need of [b,null]){ S.R.forEach((x,i)=>{ if(x.c!==side||(need&&!x.mb.includes(need))) return; const d=(REG[i].lx-t.lx)**2+(REG[i].ly-t.ly)**2; if(d<bd){ bd=d; best=i; } }); if(best>=0) break; } return best; }
/* اگر مبدأ بیرون قاب است، پرواز از لبهٔ دید آغاز می‌شود */
function src(a,b){ if(inV(a[0],a[1],60)) return [a,false]; const c=U.cam,[vw]=U.vw(), L=Math.hypot(a[0]-b[0],a[1]-b[1])||1, d=Math.min(L,vw/c.z*.75+2); return [lp(b,a,d/L),true]; }
const RECENT=[]; const LAST={};
function salvo(from,to,n,hit,kind,side){ const N=Math.min(6,n>6?Math.ceil(n/2):n), H=hit>=n?N:Math.min(N-1,hit>0?Math.max(1,Math.round(hit/n*N)):0); const seq=[]; for(let q=0;q<N;q++) seq.push(q<H); seq.sort(()=>Math.random()-.5);
  seq.forEach((h,q)=>later(()=>{ const b=typeof to==='function'?to():to, [a,far]=src(typeof from==='function'?from():from,b); M3.strike(a,b,kind,null,h?undefined:()=>{},{far,tryAd:h&&n>1&&Math.random()<.4}); },q*rnd(300,460))); }
function show(kind,o){ const S=U.getS(); if(!ready||!S||U.cam.z<4||kind==='cap') return false; const i=o.to; if(i==null||!REG[i]) return false; const t=REG[i];
  if(!inV(t.lx,t.ly,120)&&!(o.from!=null&&inV(REG[o.from].lx,REG[o.from].ly,40))) return true;
  const now=performance.now(); while(RECENT.length&&now-RECENT[0]>3000) RECENT.shift(); if(kind!=='battle'){ if(RECENT.length>7) return true; RECENT.push(now); }
  const side=o.side||'IRN', col=colOf(side), n=Math.max(1,o.n||1), hit=o.hit==null?n:o.hit; const fr=o.from!=null?o.from:baseOf(side,i,kind==='msl'?(o.dr?'air':'msl'):kind==='naval'?'nav':'air');
  if(kind==='msl'){ if(fr<0) return false; salvo(()=>aim(fr,o.dr?'air':'msl'),()=>aim(i),n,hit,o.dr?'dr':'msl',side); return true; }
  if(kind==='air'||kind==='bomb'){ if(fr<0) return false; const b=aim(i), [a,far]=src(aim(fr,'air'),b); const N=Math.max(2,Math.min(4,n)), lose=o.hit==null?0:Math.min(N-1+(hit?0:1),n-hit,2); M3.sortie(a,b,{k:kind==='bomb'&&n>=4?'bomb':'sq',n:N,side:col,air:far?1:0,lose,dur:far?7.5:9}); return true; }
  if(kind==='naval'){ const b=aim(i,'nav'); const s=[...UL.values()].find(g=>g.k==='nv'&&g.o===side&&Math.hypot(g.x-t.lx,g.y-t.ly)<30); const w=s?[s.x,s.y]:water('p'+fr,REG[fr].lx,REG[fr].ly,45)||[REG[fr].lx,REG[fr].ly]; if(s&&Math.hypot(w[0]-b[0],w[1]-b[1])*U.cam.z<420) M3.attack(s.id,b,{salvos:4}); else salvo(w,b,2,1,'cru',side); return true; }
  if(kind==='battle'){ if(LAST[i]&&now-LAST[i]<2600) return true; LAST[i]=now; const A=[...UL.values()].filter(g=>g.at===i), B=[...UL.values()].filter(g=>g.r===i&&!g.mv&&g.d==='div'&&g.at<0&&g.o!==side); const f=front(o.from!=null?o.from:i,i), c=M3.unitScale();
    const mid=lp(f.q,[t.lx,t.ly],Math.min(.6,1.5*c/(Math.hypot(t.lx-f.q[0],t.ly-f.q[1])||1)));
    A.slice(0,3).forEach((g,q)=>later(()=>M3.attack(g.id,[mid[0]+rnd(-.4,.4)*c,mid[1]+rnd(-.4,.4)*c],{salvos:5}),q*260)); B.slice(0,2).forEach((g,q)=>{ const u=M3.units.get(g.id); if(u&&Math.hypot(u.x-f.p[0],u.y-f.p[1])*U.cam.z<460) later(()=>M3.attack(g.id,f.p,{salvos:4}),500+q*300); });
    if(!A.length) for(let q=0;q<3;q++) later(()=>M3.boom(mid[0]+rnd(-.7,.7)*c,mid[1]+rnd(-.7,.7)*c,q===0),q*240); return true; }
  return false; }
const fx0=E.onFx; E.onFx=function(k,o){ let took=false; try{ took=o?show(k,o):false; }catch(e){ warn(e); } if(U.m3) U.m3.took=took; const r=fx0&&fx0.apply(this,arguments); if(U.m3) U.m3.took=false; return r; };
/* حمله به ناوگان: موتور جای ناوگان را به جلوه‌ها نمی‌دهد، پس از همین‌جا گرفته می‌شود */
if(E.strikeFleet){ const f0=E.strikeFleet; E.strikeFleet=function(k,how){ const S=U.getS(), f=S&&S.wf&&S.wf[k]; const L=f&&D.SEA.lab[f.z]; const r=f0.apply(this,arguments);
  try{ if(ready&&L&&r&&r.hit!=null&&U.cam.z>=4&&inV(L[0],L[1],120)){ const g=UL.get('wf|'+f.t+'|'+f.n), b=g?[g.x,g.y]:L; const ne=need=>{ let m=-1,d0=1e18; S.R.forEach((x,i)=>{ if(x.c==='IRN'&&x.mb.includes(need)){ const d=(REG[i].lx-b[0])**2+(REG[i].ly-b[1])**2; if(d<d0){ d0=d; m=i; } } }); return m<0?[REG[0].lx,REG[0].ly]:aim(m,need); };
      if(how==='msl') salvo(ne('msl'),b,r.n,r.hit,'cru','IRN'); else if(how==='air'){ const [a,far]=src(ne('air'),b); M3.sortie(a,b,{k:'sq',n:Math.max(2,Math.min(4,r.n)),side:MINE,air:far?1:0,lose:Math.min(2,r.lost||0)}); }
      else { const s=[...UL.values()].find(q=>q.k==='nv'&&q.o==='IRN'); if(s) M3.attack(s.id,b,{salvos:5}); else salvo(ne('nav'),b,3,r.hit,'cru','IRN'); } } }catch(e){ warn(e); } return r; }; }
/* راه‌اندازی */
let sig='', own='', nFr=0, ready=false, wrn=0; const warn=e=>{ if(wrn++<3) console.warn('نقشهٔ سه‌بعدی',e); };
function ownSig(S){ let s=''; for(let i=0;i<S.R.length;i++) s+=S.R[i].c; return s; }
function frame(){ if(!ready) return; const c=U.cam; M3.setView(c.x,c.y,c.z); const s2=U.layerSig(); if(s2!==sig){ sig=s2; M3.invalidateOverlay(); } }
function tick(){ const S=U.getS(); if(!S||!S.R) return; try{ if(S!==gameRef) newGame(S);
    if(++nFr%20===0||!own){ const o=ownSig(S)+'|'+(U.getMode()!==1? S.day : ''); if(o!==own){ own=o; M3.invalidateOverlay(); } }
    M3.setView(U.cam.x,U.cam.y,U.cam.z); syncSites(S); syncBases(S); syncUnits(S); if(U.seaTick) U.seaTick(S); }catch(e){ warn(e); } }
{ const st=document.createElement('style'); st.textContent='#m3 .m3u{display:none!important}'; document.head.appendChild(st); } // شمار نیرو روی نشان دوبعدی نوشته می‌شود
U.m3={frame:()=>{}, plate:()=>null, took:false};
M3.init({el, base:'map3d/data/', drawOverlay:overlay}).then(()=>{ ready=true; M3.noCluster=true; M3.minZ=0.25; M3.maxZ=420; U.maxZ=260; M3.unitMinZ=6;
  U.setProj((x,y)=>{ const p=M3.project(x,y); return [p[0],p[1]]; }, (sx,sy)=>{ const p=M3.pick(sx,sy); if(p) return p; const c=U.cam, [vw,vh]=U.vw(); return [(sx-vw/2)/c.z+c.x,(sy-vh/2)/c.z+c.y]; });
  if(J0) bindRoads(J0); else fetch('map3d/data/roads.json').then(r=>r.json()).then(bindRoads).catch(()=>{});
  M3.onFrame=tick; U.m3.frame=frame; U.m3.plate=plate; U.m3.ready=true; U.setDirty();
  addEventListener('resize',()=>{ M3.resize(); U.setDirty(); }); const gc=el.querySelector('canvas'); gc&&gc.addEventListener('webglcontextlost',e=>{ e.preventDefault(); noMap('نقشه بسته شد','گوشی حافظهٔ نقشه را پس گرفت. بازی‌ات ذخیره می‌شود و از همین‌جا ادامه پیدا می‌کند.','ادامهٔ بازی',again); }); }).catch(e=>{ console.warn('نقشهٔ سه‌بعدی بار نشد',e); cant(); });
// بازسازی از برگهٔ منطقه
U.acts.rep=p=>{ const r=E.repair(+p[1],p[2],+p[3]); if(r) return r; U.toast('بازسازی آغاز شد'); U.topbar(); U.renderSheet(); U.setDirty(); return true; };
})();
