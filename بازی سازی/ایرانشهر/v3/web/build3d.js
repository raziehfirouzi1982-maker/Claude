/* ایرانشهر — ساخت‌وساز سه‌بعدی در موتور (۱.۳):
   ظرفیت هر منطقه از جمعیت، وسعت و آبادانی؛ آسیب درصدی هر ساختمان؛ اثر پدافند و پایگاه هوایی؛
   بازسازی با هزینهٔ متناسب با آسیب؛ ساخت و بازسازی کشورهای دیگر از خزانهٔ خودشان. */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa; const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c,i)=>_.log(t,c||'mil',i); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const CD=window.COUNTRYDATA||{};
const ECO=['civ','milf','ref','uni'], MIL=['bar','air','nav','msl','ad'];
const gdpPc=c=>{ const d=CD[c]; return d? d[2]/Math.max(0.3,d[1]) : 3; };
// ظرفیت: اقتصادی ۱ تا ۶ از جمعیت و آبادانی، نظامی ۱ تا ۵ از وسعت
const CAP=REG.map(r=>{ const rich=Math.min(1,Math.log10(1+gdpPc(r.o0))/1.7);
  return { e: Math.max(1,Math.min(6, Math.round(Math.log10(Math.max(2e4,r.w||1e5))-3.3 + rich*1.5))),
           m: Math.max(1,Math.min(5, Math.round(Math.log10(Math.max(500,r.km||1000))-1.9))) }; });
// ایران: دست‌کم همان ظرفیت‌های پیشین تا بازی‌های ذخیره‌شده به هم نریزند
REG.forEach((r,i)=>{ if(r.o0==='IRN'){ CAP[i].e=Math.max(CAP[i].e,3); CAP[i].m=Math.max(CAP[i].m,3); } });
E.regCap=i=>CAP[i];
E.econSlots=i=>CAP[i].e;
E.milSlots=i=>CAP[i].m;
function sync(x){ x.ebd=x.ebd||[]; x.mbd=x.mbd||[]; if(x.ebd.length!==x.eb.length){ x.ebd.length=x.eb.length; } if(x.mbd.length!==x.mb.length){ x.mbd.length=x.mb.length; }
  for(let j=0;j<x.eb.length;j++) if(x.ebd[j]==null) x.ebd[j]=0; for(let j=0;j<x.mb.length;j++) if(x.mbd[j]==null) x.mbd[j]=0; x.rep=x.rep||[]; }
E.bsync=sync;
// پدافند سالم ۲۵٪ و پایگاه هوایی ۱۵٪ آسیب را کم می‌کنند (حداکثر ۶۰٪)
E.regDef=i=>{ st(); const x=S.R[i]; sync(x); let ad=0, air=0; x.mb.forEach((b,j)=>{ if(x.mbd[j]<60){ if(b==='ad') ad++; if(b==='air') air++; } });
  return {ad, air, red:Math.min(0.6, ad*0.25+air*0.15), icp:Math.min(0.6, ad*0.3)}; };
E.damageB=function(i,a,j,pct){ st(); const x=S.R[i]; sync(x); const d=a==='m'?x.mbd:x.ebd; if(j<0||j>=d.length) return 0;
  const before=d[j]; d[j]=Math.min(100,d[j]+pct); x.rep=x.rep.filter(r=>!(r.a===a&&r.j===j)); return d[j]-before; };
// هر اصابت یک ساختمان را به‌طور درصدی آسیب می‌زند؛ موشک ممکن است با پدافند منطقه رهگیری شود
E.hitRegion=function(i,hits,opt){ st(); const x=S.R[i]; sync(x); const df=E.regDef(i); let n=0, intc=0, worst=null;
  for(let k=0;k<hits;k++){ if(rnd()<df.icp*0.5){ intc++; continue; }
    const all=[]; x.eb.forEach((b,j)=>all.push(['e',j,b])); x.mb.forEach((b,j)=>all.push(['m',j,b]));
    if(!all.length || rnd()<0.45) continue; // بیشتر اصابت‌ها به شهر و زیرساخت می‌خورد
    const [a,j,b]=all[Math.floor(rnd()*all.length)]; const dm=(35+rnd()*55)*(1-df.red)*(opt&&opt.mul||1)*0.5;
    E.damageB(i,a,j,dm); n++; if(!worst||dm>worst[1]) worst=[b,dm]; }
  if(worst && x.c===S.me) log(D.B[worst[0]].n+' در '+REG[i].n+' '+fa(Math.round(worst[1]))+'٪ آسیب دید','mil',i);
  return {n, intc}; };
// بازسازی: ۷۰٪ هزینهٔ ساخت × آسیب؛ آسیب کم‌کم صفر می‌شود
E.repCost=(i,a,j)=>{ st(); const x=S.R[i]; sync(x); const b=a==='m'?x.mb[j]:x.eb[j], d=a==='m'?x.mbd[j]:x.ebd[j]; return b? D.B[b].cost*0.7*d/100 : 0; };
E.repair=function(i,a,j){ st(); const x=S.R[i]; sync(x); if(x.c!==S.me) return 'فقط در استان‌های خودت';
  const d=a==='m'?x.mbd[j]:x.ebd[j]; if(!(d>0)) return 'آسیبی ندارد'; if(x.rep.some(r=>r.a===a&&r.j===j)) return 'در حال بازسازی است';
  const c=E.repCost(i,a,j); if(S.cash<c && S.cash<0) return 'خزانه خالی است'; S.cash-=c; x.rep.push({a,j}); E.recalc(); return null; };
E.repairAll=function(i){ st(); const x=S.R[i]; sync(x); let n=0; x.eb.forEach((b,j)=>{ if(x.ebd[j]>0 && !E.repair(i,'e',j)) n++; }); x.mb.forEach((b,j)=>{ if(x.mbd[j]>0 && !E.repair(i,'m',j)) n++; }); return n? null : 'چیزی برای بازسازی نیست'; };
function repTick(){ S.R.forEach(x=>{ if(!x.rep||!x.rep.length) return; sync(x);
  x.rep=x.rep.filter(r=>{ const d=r.a==='m'?x.mbd:x.ebd; if(r.j>=d.length) return false; d[r.j]=Math.max(0,d[r.j]-2.5); return d[r.j]>0; }); }); }
// ساختمان‌های آغازین کشورهای دیگر (یک‌بار، تعیین‌شده با شمارهٔ منطقه)
function seedR(s){ return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296); }
function capIran(s){ s.R.forEach((x,i)=>{ if(REG[i].o0!=='IRN') return; CAP[i].e=Math.max(CAP[i].e, x.eb.length+x.q.filter(q=>q.k!=='inf'&&D.B[q.k]&&D.B[q.k].k!=='mil').length); CAP[i].m=Math.max(CAP[i].m, x.mb.length+x.q.filter(q=>D.B[q.k]&&D.B[q.k].k==='mil').length); }); }
function seedWorld(s){ capIran(s); if(s.b3seed) return; s.b3seed=1;
  s.R.forEach((x,i)=>{ if(x.c===s.me || x.o==='IRN'){ sync(x); return; } const R=seedR(i*977+3), c=CAP[i], rich=Math.min(1,Math.log10(1+gdpPc(x.c))/1.7);
    const ne=Math.min(c.e, Math.floor(R()*(c.e*0.6*rich+0.6))), nm=Math.min(c.m, Math.floor(R()*(c.m*0.5+0.3)));
    for(let k=0;k<ne;k++) x.eb.push(x.oil&&k===0?'ref':['civ','civ','milf','uni','civ'][Math.floor(R()*5)]);
    for(let k=0;k<nm;k++) x.mb.push(['bar','bar','air','ad','msl'][Math.floor(R()*5)]);
    sync(x); }); }
// کشورهای دیگر هر ماه از خزانهٔ خودشان (میلیارد دلار) می‌سازند و بازسازی می‌کنند
function aiMonth(){ const by={}; S.R.forEach((x,i)=>{ if(x.c!==S.me && S.C[x.c]) (by[x.c]=by[x.c]||[]).push(i); });
  for(const t in by){ const c=S.C[t]; if(!c||c.dead||c.tr==null) continue; const rs=by[t];
    // بازسازی
    for(const i of rs){ const x=S.R[i]; sync(x); for(const a of ['e','m']){ const d=a==='m'?x.mbd:x.ebd; d.forEach((v,j)=>{ if(v>0 && c.tr>0){ const cost=E.repCost(i,a,j)/1000; if(c.tr>cost*3){ c.tr-=cost; d[j]=Math.max(0,v-30); } } }); } }
    // ساخت تازه: هر ماه حداکثر یک ساختمان، اگر خزانه چند برابر هزینه باشد
    if(c.tr<=0 || rnd()>0.35) continue;
    const war=c.st==='war'||c.war; const mil= war? rnd()<0.75 : rnd()<0.3;
    const pool=mil? MIL : ECO; const k=pool[Math.floor(rnd()*pool.length)]; const B=D.B[k]; const cost=B.cost/1000;
    if(c.tr<cost*4) continue;
    const cand=rs.filter(i=>{ const x=S.R[i]; if(B.coast && !REG[i].coast) return false; if(B.oil && !x.oil) return false; return (mil?x.mb.length<CAP[i].m:x.eb.length<CAP[i].e); });
    if(!cand.length) continue; const i=cand[Math.floor(rnd()*cand.length)], x=S.R[i];
    (mil?x.mb:x.eb).push(k); sync(x); c.tr-=cost; if(!mil) c.gdp*=1.002; else c.pow0=Math.min(100,c.pow0+0.15); } }
E.hooks.newGame.push(s=>{ S=s; seedWorld(s); });
E.hooks.load.push(s=>{ S=s; seedWorld(s); s.R.forEach(sync); });
E.hooks.day.push(()=>{ st(); repTick(); });
E.hooks.month.push(()=>{ st(); aiMonth(); });
})();
