/* ایرانشهر ۱.۷ — کمک به بازیکن تازه‌کار: نبرد آموزشی، فرستادن نیرو به جبهه، پیشنهادهای نجات و درجهٔ آسانِ واقعی */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa; let S=null; const st=()=>(S=E.S()); const TEH=REG.findIndex(r=>r.n==='تهران');
const own=i=>S.R[i].c===S.me&&REG[i].o0==='IRN'; const idle=u=>u.o===S.me&&u.k==='div'&&u.atk<0&&!u.path.length;

/* ───── نبرد کوچک آموزشی: گروهی مسلح یک استان آرام را می‌گیرد؛ باخت ندارد ───── */
E.tutStart=function(){ st(); if(S.tut) return S.tut; let best=null;
  S.R.forEach((x,i)=>{ if(!own(i)||i===TEH||REG[TEH].nb.includes(i)||x.oil||x._bat>0||REG[i].nb.some(j=>E.enemy(S.R[j].c))) return;
    for(const j of REG[i].nb){ if(!own(j)) continue; const n=S.U.filter(u=>idle(u)&&u.r===j).length; if(!n) continue; const mine=S.U.filter(u=>u.o===S.me&&u.k==='div'&&u.r===i).length;
      const v=mine*3+x.pop*0.4+(j===TEH?-1.5:0)+Math.abs(n-2)*0.5+(x.eb.length+x.mb.length)*0.3+Math.hypot(REG[i].lx-REG[j].lx,REG[i].ly-REG[j].ly)*0.35; if(!best||v<best.v) best={v,i,j}; } });
  if(!best) return null; const x=S.R[best.i]; S.tut={r:best.i,from:best.j,d:S.day,dmg:x.dmg||0,un:x.un,st:S.C.REB.st};
  S.U.forEach(u=>{ if(u.o===S.me&&u.r===best.i){ if(u.k==='div'){ u.r=best.j; u.path=[]; u.atk=-1; u.tb=best.i; } } if(u.o===S.me&&u.k==='div'&&u.r===best.j) { u.org=Math.max(u.org,90); if(u.tb==null) u.tb=best.j; } });
  x.c='REB'; x._gorg=100; S.C.REB.st='war'; _.log('گروهی مسلح پاسگاه‌های '+REG[best.i].n+' را گرفت','mil',best.i); E.recalc(); E.onMapChange&&E.onMapChange(); return S.tut; };
const or0=E.order; E.order=function(u,i){ const e=or0.apply(E,arguments); st(); if(!e&&S&&S.tut&&S.tut.r===i&&REG[u.r].nb.includes(i)) u.path=[i]; return e; }; // در آموزش، راست به هدف
E.tutEnd=function(win){ st(); const t=S.tut; if(!t) return false; const x=S.R[t.r]; if(x.c==='REB') x.c=S.me; x.dmg=t.dmg; x.un=t.un; x._gorg=100; delete S.tut;
  S.U.forEach(u=>{ if(u.o===S.me&&u.atk===t.r){ u.atk=-1; u.path=[]; } });
  S.U.forEach(u=>{ if(u.tb==null) return; const h=u.tb; delete u.tb; if(u.r===h||u.path.length) return; if(win) or0(u,h); else { u.r=h; u.atk=-1; } }); /* هر لشکر به پادگان خودش برمی‌گردد تا مرز خالی نماند */
  if(!S.R.some(z=>z.c==='REB')) S.C.REB.st=t.st;
  if(win){ if(!S.tw){ S.tw=1; S.pp+=15; S.satAdj+=2; } _.log('پاسگاه‌های '+REG[t.r].n+' آزاد شد؛ نخستین پیروزی تو','mil',t.r); } E.recalc(); E.onMapChange&&E.onMapChange(); return true; };
E.hooks.day.push(()=>{ st(); const t=S.tut; if(!t) return; if(S.R[t.r].c===S.me){ E.tutEnd(true); E.onTut&&E.onTut('win'); } else if(S.R[t.r]._bat>0) S.R[t.r]._gorg-=17; else if(S.day-t.d>30){ E.tutEnd(false); E.onTut&&E.onTut('end'); } });
E.hooks.load.push(()=>{ if(E.S().tut) E.tutEnd(false); });

/* ───── جبهه: یک دکمه برای کسی که جنگ را بلد نیست ───── */
const foe=i=>{ const c=S.R[i].c; return c!=='REB'&&E.enemy(c)&&S.C[c]&&!S.C[c].noLand; };
const line=()=>S.R.map((x,i)=>i).filter(i=>S.R[i].c===S.me&&REG[i].nb.some(foe));
E.frontIdle=function(){ st(); const L=line(); return L.length? S.U.filter(u=>idle(u)&&u.org>35&&!L.includes(u.r)).length : 0; };
E.frontSend=function(){ st(); const L=line(); if(!L.length) return 'جبهه‌ای در کار نیست'; const n={}; S.U.forEach(u=>{ if(u.o===S.me&&u.k==='div'){ const d=u.path.length?u.path[u.path.length-1]:u.r; n[d]=(n[d]||0)+1; } });
  const w=i=>(n[i]||0)-(S.R[i].oil?2:0)-REG[i].nb.filter(foe).length*0.4; let k=0; S.U.filter(u=>idle(u)&&u.org>35&&!L.includes(u.r)).forEach(u=>{ const t=L.slice().sort((a,b)=>w(a)-w(b)||E.dist(u.r,a)-E.dist(u.r,b)).find(i=>!E.order(u,i)); if(t!=null){ n[t]=(n[t]||0)+1; k++; } }); E.frontN=k; return k?null:'لشکر بیکاری نمانده است'; };
const pw=u=>(E.tm?E.tm(u,'a'):1)*(u.str/100)*(0.35+0.65*u.org/100);
function backPlan(){ const o=[]; S.R.forEach((x,i)=>{ if(REG[i].o0!=='IRN'||!foe(i)) return; let best=null; REG[i].nb.forEach(j=>{ if(S.R[j].c!==S.me) return; const h=S.U.filter(u=>idle(u)&&u.r===j&&u.org>65); if(h.length<2) return; const A=h.slice(1).reduce((a,u)=>a+pw(u),0); if(!best||A>best.A) best={A,h:h.slice(1)}; }); if(best&&best.A>E.defPow(i)*1.2) o.push({i,h:best.h}); }); return o; }
E.backList=()=>{ st(); return backPlan().map(p=>p.i); };
E.backGo=function(){ st(); const p=backPlan()[0]; if(!p) return 'نیروی کافی کنار خاک اشغال‌شده نیست'; let k=0; p.h.forEach(u=>{ if(!E.order(u,p.i)) k++; }); E.frontN=p.i; return k?null:'راهی به آن استان نیست'; };

/* شورش: سه لشکر نزدیک را به استان ازدست‌رفته بفرست */
E.rebList=()=>{ st(); if(S.tut) return []; const go=new Set(S.U.filter(u=>u.o===S.me&&u.k==='div').map(u=>u.atk>=0?u.atk:u.path.length?u.path[u.path.length-1]:-1)); return S.R.map((x,i)=>i).filter(i=>S.R[i].c==='REB'&&REG[i].o0==='IRN'&&!go.has(i)).sort((a,b)=>(b===TEH)-(a===TEH)||S.R[b].pop-S.R[a].pop); };
E.rebGo=function(){ const i=E.rebList()[0]; if(i==null) return 'استانی در دست شورشیان نیست'; const need=E.defPow(i)*1.3; let a=0,k=0; S.U.filter(u=>idle(u)&&u.org>50).sort((p,q)=>E.dist(p.r,i)-E.dist(q.r,i)).some(u=>{ if(!E.order(u,i)){ a+=pw(u); k++; } return k>=6||(k>=2&&a>need); }); E.frontN=i; return k?null:'لشکر آماده‌ای در دسترس نیست'; };

/* ───── پیشنهادها: اول خطر، بعد پول، بعد جبهه ───── */
const adv0=E.advise; E.advise=function(tab){ st(); const o=[], add=(t,why,act)=>o.push({t,why,act}); const MA=D.MON_ACTS;
  const base=D.ERAS[S.era].eco.infl, net=S.stat.net, inc=Math.max(1,S.stat.inc), war=E.wars4().length, m=S.monT||{};
  if(tab==='gov'){ E.dangers().filter(d=>!d.no).slice(0,1).forEach(d=>add(d.res,'خطر '+d.n+': '+fa(d.left)+' روز مانده','rescue:'+d.k));
    if(S.stat.sat<45&&S.laws.media!==0&&S.pp>=25) add('رسانهٔ آزادتر','رضایت بالا می‌رود، حامیان کمی کم می‌شوند','law:media:0');
    if(S.pol&&!S.pol.cur&&S.pp>=60){ const w=m=>!m?0:(m.sat||0)*1.2+(m.sup||0)*0.4+(m.tax||0)*70-(m.infl||0)*90-(m.unrest||0)*14+(m.pp||0)*8+(m.build||0)*6-(m.svc||0)*30, P=(D.POLTREE||[]).filter(p=>!p.reg&&p.m&&!E.canPol(p.id)&&S.pp>=p.pp+20).map(p=>[w(p.m),p]).sort((x,y)=>y[0]-x[0])[0]; if(P&&P[0]>0.8) add('برنامهٔ سیاسی: '+P[1].n,P[1].x||'قدرت سیاسی بی‌کار مانده است','pol:'+P[1].id); }
    if(S.laws.budget===2&&net>inc*0.07&&S.cash>0) add('پایان ریاضت','درآمد دوباره از خرج بیشتر شده','law:budget:1'); }
  if(tab==='eco'){ const db=E.debtR(), T=S.laws.tax; if(S.pp>=25){ if(T<2&&db>0.06&&S.stat.sat>=38) add(T?'مالیات سنگین‌تر':'مالیات متعادل','بدهی به '+fa(db*100)+'٪ بودجهٔ سال رسیده','law:tax:'+(T+1)); if(T===2&&S.cash>0&&net>inc*0.12) add('پایان مالیات سنگین','بدهی تمام شد و خزانه جان گرفته','law:tax:1'); }
    if(net<0&&S.cash<0&&S.pp>=MA.cut.pp&&!((m.cut||0)>S.day)&&!((S.monC&&S.monC.cut||0)>S.day)&&E.svc()*0.95>=0.8) add('انضباط بودجه','خزانه منفی است و خرج از درآمد بیشتر','mon:cut');
    if(S.infl>Math.max(0.2,base*1.2)&&!((m.rate||0)>S.day)&&S.pp>=MA.rate.pp) add('بالا بردن سود بانکی','تورم '+fa(S.infl*100)+'٪ است','mon:rate');
    if(E.svc()<0.95&&net>0&&S.cash>0&&!((m.up||0)>S.day)&&!((S.monC&&S.monC.up||0)>S.day)&&S.pp>=MA.up.pp) add('بودجهٔ خدمات','مدرسه و درمان عقب مانده','mon:up'); }
  if(tab==='mil'){ const r=E.rebList(); if(r.length) add('آزاد کردن '+REG[r[0]].n,'استان در دست شورشیان است','front:reb'); const n=E.frontIdle(); if(n>=2) add('فرستادن نیرو به جبهه',fa(n)+' لشکر بیکار پشت خط مانده','front:send'); const b=E.backList(); if(b.length) add('پس گرفتن '+REG[b[0]].n,'نیروی کافی کنار آن داری','front:back'); }
  /* با جیب خالی، کار پرخرج پیشنهاد نشود */
  const yr=Math.max(1,(S.need||S.baseSpend)*365), poor=S.cash<yr*0.015||net<0, c=E.caps?E.caps():{pw:1,wt:1}; const costly=q=>/^(pj|drill):/.test(q.act)||(q.act==='pj')||(/^cap:/.test(q.act)&&!(q.act==='cap:pw'&&c.pw<0.92)&&!(q.act==='cap:wt'&&c.wt<0.92));
  const seen={}; return o.concat(adv0(tab)).filter(q=>!(poor&&costly(q))&&!seen[q.act]&&(seen[q.act]=1)).slice(0,3); };

/* ───── درجهٔ آسان: مردم صبورتر، خزانه پرتر، فرصت نجات بیشتر ───── */
const easy=()=>!!S&&S.hard===0; for(const k in E.DANGER){ const L=E.DANGER[k].lim; Object.defineProperty(E.DANGER[k],'lim',{get:()=>easy()?Math.round(L*1.6):L}); }
const set=()=>{ st(); if(easy()) S.xm.easy={sat:7,tax:0.13,unrest:-0.2}; else delete S.xm.easy; }; E.hooks.month.push(set); E.hooks.load.push(set);
const ng=E.newGame; E.newGame=function(){ const s=ng.apply(E,arguments); set(); E.recalc(); return s; };
})();
