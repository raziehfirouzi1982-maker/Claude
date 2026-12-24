/* ایرانشهر — موتور تکمیلی (دور چهارم): نفت دلاری، نقدینگی و چاپ پول، بودجهٔ سالانه، بهانهٔ جنگ، ادوات و قالب لشکر،
   خرید خارجی، فرماندهان، پژوهش زمان‌دار با ۳ تا ۵ جایگاه، درخت سیاسی و نظام‌ها، اپوزیسیون، دین و فرهنگ، گروه‌های همسو،
   رصد و اطلاعات، تنش با آمریکا، رویدادهای حالت آزاد ۱۴۰۵. */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG;
const clamp=_.clamp, rnd=()=>_.rnd(), fa=E.fa;
let S=null;
const WEST=['USA','GBR','FRA','DEU','ITA','CAN','AUS','NLD','ESP','JPN','KOR','POL','BEL','SWE','NOR','DNK'];
const EAST=['SUN','RUS','CHN','PRK','CUB','BLR','VNM'];
const groupOf = g=> g==='west'?WEST : g==='east'?EAST : D.REL_GROUPS[g]||null;
const day = ()=>S.day;
const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const log=(t,c,i)=>_.log(t,c,i);
const annual = ()=>D.ERAS[S.era].eco.spend*1000; // میلیون دلار
const toT = m=>E.toT(m);
E.bigT = bt=>{ const a=Math.abs(bt); if(a>=10000) return fa(bt/1000)+' همت'; return fa(bt, a<10?1:0)+' میلیارد تومان'; };

/* ───────── آماده‌سازی (برای بازی تازه و ذخیره‌های قدیمی) ───────── */
const TPL_PAT = {e57:['arm','inf','arm','mech','inf','inf','sf','garr'], e84:['inf','arm','mech','inf','garr','sf','inf','arm'],
  e01:['inf','arm','mech','inf','garr','sf','mech','inf'], free:['inf','mech','inf','arm','garr','sf','inf','mech']};
function init(s){ S=s;
  S.xm = S.xm||{};
  if(!S.st) S.st = Object.assign({}, D.STOCK0[S.era]);
  if(!S.lines) S.lines = {}; if(!S.leff) S.leff={};
  if(S.liq==null){ S.liq = D.LIQ[S.era]; S.liqH=[S.liq]; S.printed=0; }
  if(!S.rs){ S.rs=[]; S.rprog={}; }
  if(!S.regime) S.regime = S.era==='e57'?'rev':'ir';
  if(!S.pol) S.pol={cur:null, done:{}};
  if(!S.opp) S.opp=(D.OPPO[S.era]||[]).map(o=>({n:o[0], g:o[1], s:o[2], k:o[3], st:'act'}));
  if(S.relg==null) S.relg={e57:75,e84:66,e01:56,free:52}[S.era];
  if(!S.intel) S.intel={lv:0, up:null, ag:[], nets:{}, rev:{}, log:[], caught:0};
  if(S.usT==null) S.usT={e57:25,e84:45,e01:55,free:72}[S.era];
  if(!S.buys) S.buys=[];
  if(!S.xev) S.xev={};
  if(S.oilW==null) S.oilW = 78;
  if(!S.cmd) initCmd();
  let k=0; const pat=TPL_PAT[S.era]; S.U.forEach(u=>{ if(u.o==='IRN' && u.k==='div' && !u.tpl) u.tpl=pat[(k++)%pat.length]; if(u.eqf==null) u.eqf=1; });
  for(const t in S.C){ const c=S.C[t];
    if(c.shia==null) c.shia = D.SHIA[t]||0; if(c.cult==null) c.cult = D.CULT0[t]||0; if(c.prox==null) c.prox = 0;
    if(!c.inv){ const p=Math.max(1,c.pow); c.inv={tank:Math.round(p*28), apc:Math.round(p*40), art:Math.round(p*30), fighter:Math.round(p*3.2), ship:Math.round((c.navy||0)*3), heli:Math.round(p*2)}; }
  }
  if(S.era==='e84'){ const c=S.C.IRQ; if(c) c.prox=Math.max(c.prox,30); }
  if(S.era==='e01'||S.era==='free'){ [['IRQ',55],['LBN',70],['HTH',60],['SYR',S.era==='free'?5:45],['AFG',10],['PAK',10]].forEach(([t,v])=>{ if(S.C[t]) S.C[t].prox=Math.max(S.C[t].prox,v); }); }
  cmdMods(); regMods();
}

/* ───────── رهبران کشورها بر اساس سال ───────── */
E.gYear = ()=>{ const d=new Date(S.t); return d.getUTCFullYear() + (d.getUTCMonth()*30.44 + d.getUTCDate())/365.25; };
function leadSync(){ if(!D.leaderAt) return; const y=E.gYear(); for(const t in S.C){ const c=S.C[t]; if(!c||c.lOv||t==='IRN') continue; const n=D.leaderAt(t,y); if(n) c.leader=n; } }
E.leaderSince = t=>{ if(!D.leaderFrom) return null; const a=D.leaderFrom(t,E.gYear()); return a&&a>1900? a:null; };
E.leadSync = ()=>leadSync();

E.hooks.newGame.push(s=>{ init(s); leadSync();
  if(s.era==='free'){ // پس از جنگ چهل‌روزه
    for(const n in D.WARDMG_FREE){ const i=_.IRIDX[n]; if(i!=null){ s.R[i].dmg=D.WARDMG_FREE[n]; s.R[i].un=Math.min(100,s.R[i].un+12); } }
    s.usBlock=0.6; s.usBlockEnd=s.day+220; s.usT=78;
    if(s.C.USA){ s.C.USA.rel=-92; } if(s.C.ISR) s.C.ISR.rel=-100;
    if(s.C.SYR){ s.C.SYR.st='neutral'; s.C.SYR.rel=-25; s.C.SYR.inf=0; }
    if(s.C.PAK) s.C.PAK.rel=Math.max(s.C.PAK.rel,35);
    s.st.fighter=2;
  }
  s.intel.lv=0; // سازمان اطلاعات از صفر ساخته می‌شود
});
E.hooks.load.push(s=>{ init(s); leadSync(); });

/* ───────── فرماندهان ───────── */
function initCmd(){ S.cmd={}; S.cmdTr={}; const L=D.CMD[S.era]||{};
  D.CMD_SLOTS.forEach(sl=>{ const pool=L[sl.id]||[]; pool.forEach(([n,t])=>{ S.cmdTr[n]=t; }); if(pool[0]) S.cmd[sl.id]=pool[0][0]; });
  if(S.cab.army) S.cmd.chief=S.cab.army; if(S.cab.irgc) S.cmd.ic=S.cab.irgc;
  if(S.cmd.chief && !S.cmdTr[S.cmd.chief]) S.cmdTr[S.cmd.chief]='organ'; if(S.cmd.ic && !S.cmdTr[S.cmd.ic]) S.cmdTr[S.cmd.ic]='assault'; }
E.irgcOn = ()=>!!S.cab.irgc;
E.cmdSlots = ()=>D.CMD_SLOTS.filter(s=>!s.irgc || E.irgcOn());
function cmdMods(){ const m={}; E.cmdSlots().forEach(sl=>{ const n=S.cmd[sl.id]; const tr=n&&D.CTRAIT[S.cmdTr[n]]; if(tr) for(const k in tr.m) m[k]=(m[k]||0)+tr.m[k]; }); S.xm.cmd=m; }
E.cmdPool = slot=>{ const L=(D.CMD[S.era]||{})[slot]||[]; return L.map(x=>x[0]); };
E.setCmd = function(slot, name){ if(S.cmd[slot]===name) return null; if(S.pp<20) return 'قدرت سیاسی کافی نیست (۲۰)';
  S.pp-=20; S.cmd[slot]=name; if(!S.cmdTr[name]) S.cmdTr[name]=Object.keys(D.CTRAIT)[Math.floor(rnd()*12)];
  if(slot==='chief'){ S.cab.army=name; _.assignTrait('army',name); } if(slot==='ic'){ S.cab.irgc=name; _.assignTrait('irgc',name); }
  S.U.forEach(u=>{ if(u.o==='IRN') u.org=Math.max(0,u.org-8); });
  log('فرمانده تازه: '+name+' ('+(D.CMD_SLOTS.find(s=>s.id===slot)||{}).n+')','mil'); cmdMods(); E.recalc(); return null; };

/* ───────── قالب لشکر و ضریب‌ها ───────── */
E.tm = function(u, role){
  if(u.k!=='div') return 1;
  if(u.o==='IRN'){ const T=D.TPL[u.tpl||'inf']; let v = role==='a'?T.a : role==='d'?T.d : T.s;
    if(u.tpl==='arm'||u.tpl==='mech'){ if(role!=='s') v*=1+E.mod('armor'); }
    if(u.tpl==='sf' && role!=='d') v*=1+E.mod('sfm');
    if(role!=='s') v *= 0.55+0.45*(u.eqf==null?1:u.eqf);
    return v; }
  const c=S.C[u.o]; if(!c||!c.inv) return 1;
  const share=clamp((c.inv.tank||0)/Math.max(1,(c.army||5)*180),0,1);
  return role==='a'? 1+0.55*share : role==='d'? 1+0.2*share : 1+0.2*share; };

/* ───────── تولید ادوات ───────── */
E.milfN = ()=>{ let n=0; S.R.forEach(x=>{ if(x.c==='IRN') n+=E.BW(x,'milf'); }); return Math.floor(n+0.001); };
E.linesUsed = ()=>Object.values(S.lines).reduce((a,v)=>a+v,0);
E.setLine = function(k, dv){ const cur=S.lines[k]||0; const nv=Math.max(0,cur+dv);
  if(dv>0 && E.linesUsed()+dv>E.milfN()) return 'کارخانهٔ نظامی آزاد نداری (همه '+fa(E.milfN())+' کارخانه مشغول‌اند)';
  if((k==='fighter'||k==='heli') && !S.techs.id5 && !S.techs.a4 && S.era!=='e57' && (S.lines[k]||0)+dv>2) return 'برای بیش از ۲ خط هوایی، صنایع هوایی را پژوهش کن';
  if(k==='fighter' && !(S.techs.id5||S.techs.a4) && dv>0 && (S.lines[k]||0)>=1) return 'ساخت جنگنده به پژوهش صنایع هوایی یا جنگندهٔ بومی نیاز دارد';
  if((k==='ship'||k==='sub') && dv>0 && !S.R.some(x=>x.c==='IRN'&&x.mb.includes('nav'))) return 'برای کشتی‌سازی پایگاه دریایی لازم است';
  S.lines[k]=nv; S.leff[k]=Math.min(S.leff[k]||0.3, dv>0?0.3:1); E.recalc(); return null; };
E.stCap=k=>({art:20000,tank:15000,apc:20000,truck:80000,heli:2500,fighter:1500,ship:300,sub:150,drone:60000})[k]||1e5;
function prodRate(k){ return (S.lines[k]||0)*D.EQ[k].rate*(1+E.mod('eqp'))*(1+E.mod('eq_'+k))*(S.leff[k]||0.3); }
E.prodRate = prodRate;

/* ───────── خرید خارجی ───────── */
function embargo(){ if(S.era!=='e84') return false; const y=E.gyear(); return y>=2007 && y<2021; }
E.sellers = function(){ const L=D.SELLERS[S.era]||{}; const out=[];
  for(const t in L){ const c=S.C[t]; if(!c||c.dead||c.st==='war') continue; if(!S.R.some(x=>x.c===t)) continue; out.push({t, items:L[t], rel:c.rel, ok:c.rel>=(embargo()?40:15)}); } return out; };
E.buyPrice = (t,k)=>{ const c=S.C[t]; const mk = 1.25 - clamp(c.rel,0,100)/400 + (embargo()?0.6:0) + (S.sanc>=2?0.15:0); return Math.round(D.PACK[k]*D.EQ[k].price*mk); };
E.buy = function(t, k){ const c=S.C[t]; const L=(D.SELLERS[S.era]||{})[t]; if(!c||!L||!L.includes(k)) return 'این کشور این قلم را نمی‌فروشد';
  if(c.st==='war') return 'در جنگ هستید'; const need=embargo()?40:15; if(c.rel<need) return 'رابطه باید دست‌کم ‎+'+fa(need)+' باشد'+(embargo()?' (تحریم تسلیحاتی سازمان ملل)':'');
  const p=E.buyPrice(t,k); if(S.cash<p) return 'خزانه کافی نیست';
  if(S.buys.filter(b=>b.from===t).length>=3) return 'سه سفارش باز از این کشور داری';
  S.cash-=p; const days=Math.round((k==='ship'||k==='sub'||k==='fighter'?180:k==='heli'?120:60)*(0.8+rnd()*0.5));
  S.buys.push({k, n:D.PACK[k], from:t, t:days}); _.relAdd(t,2); if(k==='fighter'||k==='sub') S.usT+=2;
  log('سفارش '+fa(D.PACK[k])+' '+D.EQ[k].n+' از '+E.name(t)+' ('+E.money(p)+'، '+fa(days)+' روز)','mil'); E.recalc(); return null; };

/* ───────── آموزش یگان با ادوات ───────── */
const canTrain0=E.canTrain, trainU0=E.trainU;
E.canTrain = function(k,i){ const e=canTrain0(k,i); if(e) return e;
  const need = k==='sq'?D.SQ_NEED : k==='nv'?D.NV_NEED : null;
  if(need) for(const q in need) if((S.st[q]||0)<need[q]) return D.EQ[q].n+' کافی نیست ('+fa(S.st[q]||0)+' از '+fa(need[q])+')';
  return null; };
E.trainU = function(k,i){ if(k==='div') return E.trainT('inf',i); const e=E.canTrain(k,i); if(e) return e;
  const need = k==='sq'?D.SQ_NEED : D.NV_NEED; for(const q in need) S.st[q]-=need[q]; return trainU0(k,i); };
E.canTrainT = function(tpl, i){ const T=D.TPL[tpl]; const x=S.R[i]; if(!x||x.c!=='IRN') return 'استان در کنترل تو نیست';
  if(!x.mb.includes('bar')) return 'این استان پادگان زمینی ندارد';
  const busy=S.train.filter(t=>t.r===i&&t.k==='div').length, fac=x.mb.filter(b=>b==='bar').length; if(busy>=fac) return 'پادگان‌های این استان مشغول‌اند';
  if(S.mp<T.mp) return 'نیروی انسانی کافی نیست ('+fa(T.mp)+' هزار)'; if(S.eq<T.eq) return 'سلاح سبک کافی نیست ('+fa(T.eq)+')';
  for(const q in T.need) if((S.st[q]||0)<T.need[q]) return D.EQ[q].n+' کافی نیست ('+fa(S.st[q]||0)+' از '+fa(T.need[q])+')';
  return E.need(T.cost); };
E.trainT = function(tpl, i){ const e=E.canTrainT(tpl,i); if(e) return e; const T=D.TPL[tpl];
  S.cash-=T.cost; S.mp-=T.mp; S.eq-=T.eq; for(const q in T.need) S.st[q]-=T.need[q];
  S.train.push({k:'div', tpl, r:i, t:Math.round(T.t/(1+E.mod('build')*0.5+E.mod('trainSp')))}); return null; };
E.bestBar = function(){ let best=-1,bs=-1; S.R.forEach((x,i)=>{ if(x.c!=='IRN') return; const fac=x.mb.filter(b=>b==='bar').length; if(!fac) return; const free=fac-S.train.filter(t=>t.r===i&&t.k==='div').length; if(free>bs){bs=free;best=i;} }); return bs>0?best:-1; };

/* ───────── نفت ───────── */
E.oilPx = function(yr){ let p = D.OIL[yr]!=null? D.OIL[yr] : S.oilW; if(S.oilAct) p*=S.oilAct.px; if(S.usBlock>0.3) p*=1.06; return p; };
E.oilAction = function(k){ const A=D.OIL_ACTS[k]; if(S.oilAct) return 'اقدام نفتی دیگری در جریان است'; if(S.pp<A.pp) return 'قدرت سیاسی کافی نیست ('+fa(A.pp)+')';
  S.pp-=A.pp; S.oilAct={k, px:A.px, until:S.day+A.days}; S.oilExp=A.exp;
  if(k==='opec'){ _.relAdd('SAU',5); _.relAdd('RUS',5); }
  if(k==='flood'){ _.relAdd('SAU',-10); _.relSpec({arab:0}); }
  if(k==='hormuz'){ _.relSpec({west:-20}); ['SAU','ARE','QAT','KWT','BHR'].forEach(t=>_.relAdd(t,-10)); S.usT+=25; }
  log('سیاست نفتی: '+A.n,'eco'); E.recalc(); return null; };

/* ───────── پول، نقدینگی، چاپ پول ───────── */
E.printMoney = function(pct){ if(S.pp<10) return 'قدرت سیاسی کافی نیست (۱۰)'; const m=S.baseSpend*365*pct; S.pp-=10;
  S.cash+=m; const t=toT(m); S.liq+=t; S.printed+=t; log('چاپ پول: '+E.bigT(t)+' به خزانه آمد؛ نقدینگی و تورم بالا می‌رود','eco'); E.recalc(); return null; };
/* ابزارهای مهار تورم و نقدینگی */
D.MON_ACTS = {
  rate:  {n:'افزایش نرخ بهرهٔ بانکی', d:'۶ ماه رشد نقدینگی نصف می‌شود؛ تولید و رضایت کمی پایین می‌آید.', pp:15, days:180},
  bond:  {n:'فروش اوراق بدهی', d:'۳٪ نقدینگی جمع می‌شود و پولش به خزانه می‌آید؛ ۱۲ ماه بعد با سود ۳۰٪ بازپرداخت می‌شود.', pp:10},
  cut:   {n:'انضباط بودجه (کاهش هزینه‌ها)', d:'هزینهٔ دولت ۵٪ کم و انتظار تورمی پایین می‌آید؛ رضایت ۱ واحد کم می‌شود.', pp:10},
  fx:    {n:'عرضهٔ ارز و طلا از ذخایر', d:'دلار ۶٪ ارزان و نقدینگی ۱.۵٪ جمع می‌شود؛ معادل ۳٪ بودجه از خزانه خرج می‌شود.', pp:10},
  reqr:  {n:'افزایش نرخ ذخیرهٔ قانونی بانک‌ها', d:'۳ ماه رشد نقدینگی یک‌سوم کم می‌شود؛ وام کمتر و رشد تولید کندتر.', pp:8, days:90}
};
E.monAct = function(k){ const A=D.MON_ACTS[k]; if(!A) return 'نامعتبر'; if(S.pp<A.pp) return 'قدرت سیاسی کافی نیست ('+fa(A.pp)+')';
  S.monT=S.monT||{}; if(A.days && S.monT[k]>S.day) return 'این سیاست هنوز در جریان است ('+fa(S.monT[k]-S.day)+' روز)';
  const yb=S.baseSpend*365;
  if(k==='fx' && S.cash<yb*0.03) return 'خزانه برای عرضهٔ ارز کافی نیست';
  S.pp-=A.pp;
  if(A.days) S.monT[k]=S.day+A.days;
  if(k==='rate'){ S.satAdj-=0.8; }
  if(k==='bond'){ const t=S.liq*0.03; S.liq-=t; const m=yb*0.02; S.cash+=m; (S.bonds=S.bonds||[]).push({due:S.day+365, m:m*1.3}); }
  if(k==='cut'){ S.baseSpend*=0.95; S.satAdj-=1; S.infl=Math.max(0.01,S.infl-0.01); }
  if(k==='fx'){ S.cash-=yb*0.03; S.rate*=0.94; S.liq*=0.985; }
  log('سیاست پولی: '+A.n,'eco'); E.recalc(); return null; };
E.monMul = ()=>{ const T=S.monT||{}; let m=1; if(T.rate>S.day) m*=0.5; if(T.reqr>S.day) m*=0.67; return m; };
E.liqG = ()=>{ const h=S.liqH||[S.liq]; return S.liq/h[0]-1; };

/* ───────── بهانهٔ جنگ ───────── */
E.cbWhy = function(tag){ const c=S.C[tag]; if(!c) return null;
  if(tag==='ISIS'||tag==='REB') return 'گروه مسلح متخاصم';
  if(S.R.some(x=>x.o==='IRN'&&x.c===tag)) return 'اشغال خاک ایران';
  if(c.cbUntil>S.day) return c.cbWhy||'بهانهٔ ساخته‌شده';
  for(const t in S.C){ const z=S.C[t]; if((z.st==='ally'||z.st==='aligned') && S.aiw.some(w=>(w.a===tag&&w.b===t)||(w.b===tag&&w.a===t))) return 'دفاع از '+E.name(t); }
  if(c.prox>=40 && c.rel<=-20) return 'حمایت از گروه همسو';
  if(c.shia>=20 && c.cult>=45 && c.rel<=-30) return 'حمایت از شیعیان';
  return null; };
E.hasCB = tag=>!!E.cbWhy(tag);
E.cbNeed = function(tag){ if(E.hasCB(tag)) return null; const c=S.C[tag];
  return c.cbFab>S.day? 'ساختن بهانه هنوز تمام نشده ('+fa(c.cbFab-S.day)+' روز)' : 'بهانهٔ جنگ نداری. اول «ساختن بهانهٔ جنگ» را بزن یا از عملیات اطلاعاتی استفاده کن.'; };
E.fabCB = function(tag){ const c=S.C[tag]; if(!c) return 'نامعتبر'; if(E.hasCB(tag)) return 'بهانه هست'; if(c.cbFab>S.day) return 'در جریان است';
  if(c.st==='ally'||c.st==='aligned') return 'با متحد و دولت همسو ممکن نیست'; if(S.pp<50) return 'قدرت سیاسی کافی نیست (۵۰)';
  S.pp-=50; const n=S.intel.nets[tag]; const d=Math.round(70*(1-(n?n.lv*0.1:0))*(1-E.mod('spy')));
  c.cbFab=S.day+d; c.cbWhyNext='ادعای مرزی و امنیتی'; log('ساختن بهانهٔ جنگ علیه '+E.name(tag)+' آغاز شد ('+fa(d)+' روز)','int'); return null; };

/* ───────── پژوهش زمان‌دار ───────── */
E.rSlots = ()=>Math.min(5, 3+Math.round(E.mod('rslot')));
E.canStart = function(id){ const T=E.TECH[id]; if(!T) return 'نامعتبر'; if(S.techs[id]) return 'انجام شده';
  if(S.rs.some(r=>r.id===id)) return 'در حال پژوهش';
  if(T.q){ const ok=T.any? T.q.some(q=>S.techs[q]) : T.q.every(q=>S.techs[q]); if(!ok) return 'پیش‌نیاز: '+T.q.map(q=>E.TECH[q]?E.TECH[q].n:q).join(T.any?' یا ':' و '); }
  if(T.g && D.TECH.some(o=>o.g===T.g && (S.techs[o.id]||S.rs.some(r=>r.id===o.id)))) return 'یک گزینه از این گروه انتخاب شده';
  { const lk=E.techLock&&E.techLock(T); if(lk) return lk; }
  if(T.t==='nuc' && S.nucFreeze>S.day && id!=='n6' && id!=='n2' && id!=='n4') return 'تفاهم‌نامه غنی‌سازی را متوقف کرده';
  if(S.rs.length>=E.rSlots()) return 'همهٔ '+fa(E.rSlots())+' جایگاه پژوهش پر است';
  return null; };
E.startRes = function(id){ const e=E.canStart(id); if(e) return e; S.rs.push({id, fl:E.techFloor?E.techFloor(id):0}); return null; };
E.stopRes = function(id){ S.rs=S.rs.filter(r=>r.id!==id); return null; };
/* هرچه سال بازی از زمان پیدایش یک فناوری بگذرد، دسترسی به آن آسان‌تر و ارزان‌تر می‌شود */
E.techYear = T=> (D.TYEAR&&D.TYEAR[T.id]) || T.y || (1350 + (T.r||0)*5);
E.techDisc = id=>{ const T=E.TECH[id]; const yrs=E.jdate()[0]-E.techYear(T); return Math.max(0.45, Math.min(1, 1-0.025*Math.max(0,yrs))); };
E.tcost = id=>Math.round(E.TECH[id].c*E.techDisc(id));
E.resDays = id=>{ const T=E.TECH[id]; const left=E.tcost(id)-(S.rprog[id]||0); const r=S.rs.find(x=>x.id===id); const cap=r&&r.fl? E.tcost(id)/r.fl : 1e9; return Math.ceil(left/Math.max(1e-4,Math.min(cap,Math.max(0.05,resRate())))); };
function resRate(){ return (S.stat.rpd||0.3)*1.6; }
function finishTech(id){ const T=E.TECH[id]; S.techs[id]=1; delete S.rprog[id]; S.rs=S.rs.filter(r=>r.id!==id);
  if(T.fx) _.relSpec(groupFx(T.fx)); if(T.us) S.usT=clamp(S.usT+T.us,0,100); if(T.sanc) S.sanc=clamp(S.sanc+T.sanc,0,3);
  log('پژوهش تمام شد: '+T.n,'sci'); alert('پژوهش تمام شد', T.n+': '+T.d); }
function groupFx(fx){ const o={}; for(const k in fx){ const L=groupOf(k); if(L && k!=='west' && k!=='east') L.forEach(t=>o[t]=(o[t]||0)+fx[k]); else o[k]=(o[k]||0)+fx[k]; } return o; }

/* ───────── نظام سیاسی و برنامه‌های سیاسی ───────── */
E.POL = {}; D.POLTREE.forEach(p=>E.POL[p.id]=p);
E.canPol = function(id){ const P=E.POL[id]; if(S.pol.done[id]) return 'انجام شده'; if(S.pol.cur) return 'یک برنامهٔ سیاسی در جریان است';
  if(P.q){ const ok=P.any? P.q.some(q=>S.pol.done[q]) : P.q.every(q=>S.pol.done[q]); if(!ok) return 'پیش‌نیاز: '+P.q.map(q=>E.POL[q].n).join(P.any?' یا ':' و '); }
  if(P.reg && S.regime===P.reg) return 'نظام فعلی همین است';
  if(S.pp<P.pp) return 'قدرت سیاسی کافی نیست ('+fa(P.pp)+')'; return null; };
E.startPol = function(id){ const e=E.canPol(id); if(e) return e; const P=E.POL[id]; S.pp-=P.pp; S.pol.cur={id, p:0}; log('برنامهٔ سیاسی آغاز شد: '+P.n,'pol'); return null; };
E.cancelPol = function(){ S.pol.cur=null; return null; };
function finishPol(id){ const P=E.POL[id]; S.pol.done[id]=1; S.pol.cur=null;
  if(P.m) S.xm['pol_'+id]=P.m;
  if(P.e){ if(P.e.rel) _.relSpec(groupFx(P.e.rel)); if(P.e.opp) S.opp.forEach(o=>o.s=clamp(o.s+P.e.opp,0,100)); }
  log('برنامهٔ سیاسی انجام شد: '+P.n,'pol'); alert('برنامهٔ سیاسی', P.n+' انجام شد.');
  if(P.reg) setRegime(P.reg); }
function regMods(){ const R=D.REGIMES[S.regime]||D.REGIMES.ir; S.xm.regime=R.m; }
E.regime = ()=>D.REGIMES[S.regime]||D.REGIMES.ir;
function setRegime(r){ const old=S.regime; if(old===r) return; const R=D.REGIMES[r]; S.regime=r; regMods();
  // اثر یک‌باره: نیمی از تغییر روابط همین حالا، بقیه با گذر زمان
  const o={}; for(const k in R.rel){ if(k==='all'){ for(const t in S.C) o[t]=(o[t]||0)+R.rel[k]*0.5; continue; } const L=groupOf(k); if(L) L.forEach(t=>o[t]=(o[t]||0)+R.rel[k]*0.5); } _.relSpec(o);
  if(R.sanc) S.sanc=clamp(S.sanc+R.sanc,0,3);
  S.R.forEach(x=>{ if(x.o==='IRN') x.un=clamp(x.un+10+rnd()*10,0,100); });
  S.supAdj -= (r==='sec'||r==='cmon')?10:(r==='jun'||r==='amon')?-4:3;
  if(r==='sec'||r==='cmon'||r==='soc'){ S.usT=clamp(S.usT-35,0,100); }
  if(r==='cmon'||r==='amon'){ S.cab.lead='شاه (برگزیدهٔ همه‌پرسی)'; } else if(r==='sec'){ S.cab.lead=null; } else if(r==='jun'){ S.cab.lead='شورای فرماندهان'; }
  if(r!=='ir'&&r!=='ref'&&r!=='rev'){ for(const t in S.C){ const c=S.C[t]; if(c.prox>0) c.prox=Math.round(c.prox*0.5); } }
  S.opp.forEach(p=>{ if((r==='cmon'&&p.k==='mon')||(r==='sec'&&p.k==='lib')||(r==='soc'&&p.k==='left')) p.st='gov'; });
  log('نظام سیاسی تغییر کرد: '+R.n,'pol'); alert('تغییر نظام', 'ایران اکنون «'+R.n+'» است. روابط خارجی، تحریم‌ها و حامیان تغییر می‌کنند و ناآرامی کوتاه‌مدت بالا می‌رود.'); }
E.relOff = function(t){ const R=D.REGIMES[S.regime]; if(!R||!R.rel) return 0; let v=0; for(const k in R.rel){ if(k==='all'){ v+=R.rel[k]; continue; } const L=groupOf(k); if(L&&L.includes(t)) v+=R.rel[k]; } return v; };

/* ───────── اپوزیسیون ───────── */
E.oppAct = function(i, a){ const o=S.opp[i]; if(!o) return 'نامعتبر'; const cost={dlg:20, sup:15, free:25, gov:40}[a]; if(S.pp<cost) return 'قدرت سیاسی کافی نیست ('+fa(cost)+')';
  if(a==='free' && o.st!=='jail') return 'زندانی نیست'; if(a==='gov' && !(S.pol.done.pt_dlg||S.regime!=='ir')) return 'اول «گفت‌وگوی ملی» را انجام بده'; if(o.st==='gov') return 'در دولت است';
  S.pp-=cost;
  if(a==='dlg'){ o.s=clamp(o.s-6,0,100); S.satAdj+=1; S.supAdj-=0.5; log('گفت‌وگو با '+o.n,'pol'); }
  if(a==='sup'){ o.s=clamp(o.s-12,0,100); o.st='jail'; S.satAdj-=2; _.relSpec({...Object.fromEntries(WEST.map(t=>[t,-3]))}); log('برخورد امنیتی با '+o.n,'pol'); }
  if(a==='free'){ o.st='act'; o.s=clamp(o.s+3,0,100); S.satAdj+=2; _.relSpec({...Object.fromEntries(WEST.map(t=>[t,3]))}); log('آزادی '+o.n,'pol'); }
  if(a==='gov'){ o.st='gov'; o.s=0; S.satAdj+=3; S.supAdj-=2; log(o.n+' به دولت دعوت شد','pol'); }
  E.recalc(); return null; };
// جایگذاری چهرهٔ اپوزیسیونِ دعوت‌شده در یک سمت دولتی
E.oppAppoint = function(i, slot){ const o=S.opp[i]; if(!o) return 'نامعتبر'; if(o.st!=='gov') return 'اول باید به دولت دعوت شود';
  if(S.pp<25) return 'قدرت سیاسی کافی نیست (۲۵)'; const prev=S.cab[slot];
  S.opp.forEach(p=>{ if(p.post===slot) p.post=null; }); S.pp-=25; S.cab[slot]=o.n; o.post=slot; _.assignTrait(slot, o.n);
  S.satAdj+=2; S.supAdj-=1.5; if(o.k==='mon'||o.k==='lib') _.relSpec(Object.fromEntries(WEST.map(t=>[t,4])));
  log(o.n+' جای '+(prev||'سمت خالی')+' را گرفت','pol'); E.recalc(); return null; };
function oppDemand(){ if(!S.opp||S.day<(S.oppDemDay||45)) return null; const cand=S.opp.map((o,i)=>[o,i]).filter(([o])=>o.st==='act'&&o.s>=25);
  if(!cand.length) return null; const [o,i]=cand[Math.floor(rnd()*cand.length)]; const L=D.OPP_DEM[o.k]; if(!L) return null; const di=Math.floor(rnd()*L.length), d=L[di];
  S.oppDemDay=S.day+75+Math.floor(rnd()*60);
  return {t:'خواستهٔ اپوزیسیون: '+d.t, cat:'pol', x:d.x.replace('{n}',o.n)+' نفوذ این جریان '+fa(Math.round(o.s))+' از ۱۰۰ است. پذیرفتن، نارضایتی را کم می‌کند ولی بخشی از حامیان نظام ناراضی می‌شوند.', o:[
    {t:'پذیرفتن خواسته', e:{sat:4, sup:-2}, fx2:'oppd:'+i+'.'+di+'.yes'},
    {t:'گفت‌وگو و وعدهٔ اصلاح تدریجی', e:{sat:1}, fx2:'oppd:'+i+'.'+di+'.talk'},
    {t:'رد کردن و برخورد', e:{sup:1, sat:-3}, fx2:'oppd:'+i+'.'+di+'.no'}]}; }
function oppFx(a){ const [i,di,c]=a.split('.'); const o=S.opp[+i]; if(!o) return; const d=(D.OPP_DEM[o.k]||[])[+di]||{};
  if(c==='yes'){ o.s=clamp(o.s-25,0,100); if(d.law&&S.laws[d.law[0]]!=null) S.laws[d.law[0]]=d.law[1]; if(d.pol) S.pol.done[d.pol]=1; if(d.eth) S.R.forEach(x=>{ x.un=clamp(x.un-8,0,100); });
    if(o.k==='mon'||o.k==='lib') _.relSpec(Object.fromEntries(WEST.map(t=>[t,5]))); log('حکومت خواستهٔ '+o.n+' را پذیرفت','pol'); }
  else if(c==='talk'){ o.s=clamp(o.s-8,0,100); log('گفت‌وگو با '+o.n,'pol'); }
  else { o.s=clamp(o.s+10,0,100); S.R.forEach(x=>{ x.un=clamp(x.un+4,0,100); }); if(o.s>70&&rnd()<0.5){ o.st='jail'; } log('خواستهٔ '+o.n+' رد شد','pol'); } }
E.oppDemand=oppDemand;
function oppMonth(){ let tot=0; const sat=S.stat.sat; const free=S.laws.media===0;
  const dom = S.intel.ag.filter(a=>a.f==='opp').reduce((s,a)=>s+a.sk,0);
  S.opp.forEach(o=>{ if(o.st==='gov') return; o.s=clamp(o.s + (45-sat)*0.06 + (free?0.4:0) - dom*0.25 - (o.st==='jail'?0.6:0), 0, 100); tot+=o.s; });
  const inG=S.opp.filter(o=>o.st==='gov'&&o.post&&S.cab[o.post]===o.n).length; S.opp.forEach(o=>{ if(o.post&&S.cab[o.post]!==o.n) o.post=null; });
  S.xm.opp={unrest: tot/500, sup:-tot/120 - inG*1.5, sat: inG*2}; }

/* ───────── دین و فرهنگ ───────── */
E.relgAct = function(a){ if(a==='hawza'){ if(S.pp<15||S.cash<40) return 'قدرت سیاسی (۱۵) یا خزانه کافی نیست'; S.pp-=15; S.cash-=40; S.relg=clamp(S.relg+4,0,100); log('تقویت حوزه‌ها و مساجد','pol'); }
  if(a==='lib'){ if(S.pp<20) return 'قدرت سیاسی کافی نیست (۲۰)'; S.pp-=20; S.relg=clamp(S.relg-4,0,100); S.satAdj+=2; _.relSpec(Object.fromEntries(WEST.map(t=>[t,2]))); log('آزادی‌های فرهنگی بیشتر','pol'); }
  relgMods(); E.recalc(); return null; };
function relgMods(){ S.xm.relg={sup:(S.relg-50)/8, sat:(50-S.relg)/20}; }
E.cultAct = function(tag, a){ const c=S.C[tag]; if(!c) return 'نامعتبر'; if(c.st==='war') return 'در جنگ ممکن نیست';
  const arab=D.REL_GROUPS.arab.includes(tag)||tag==='ISR';
  if(a==='mis'){ if(S.pp<15||S.cash<40) return 'قدرت سیاسی (۱۵) یا خزانه کافی نیست'; S.pp-=15; S.cash-=40;
    c.shia=clamp(c.shia+0.8*(1+E.mod('relg'))*(c.cult/50+0.5),0,95); c.cult=clamp(c.cult+3,0,100); _.relAdd(tag, arab?-6:-1); log('تبلیغ دینی در '+E.name(tag),'int'); }
  if(a==='cul'){ if(S.pp<10||S.cash<25) return 'قدرت سیاسی (۱۰) یا خزانه کافی نیست'; S.pp-=10; S.cash-=25;
    c.cult=clamp(c.cult+5*(1+E.mod('cult')),0,100); _.relAdd(tag,1); log('فعالیت فرهنگی و رسانه‌ای در '+E.name(tag),'int'); }
  if(a==='prox'){ if(c.st==='ally') return 'در خاک متحد لازم نیست'; if(c.shia<10 && c.cult<40) return 'جمعیت شیعه (۱۰٪) یا نفوذ فرهنگی (۴۰) کافی نیست';
    if(S.pp<40||S.cash<150) return 'قدرت سیاسی (۴۰) یا خزانه کافی نیست'; if(S.regime!=='ir'&&S.regime!=='rev'&&S.regime!=='ref'&&!S.techs.pt_exp) return 'نظام فعلی از گروه‌های همسو پشتیبانی نمی‌کند';
    S.pp-=40; S.cash-=150; c.prox=Math.max(c.prox+20,20); _.relAdd(tag,-15); if(arab) S.usT+=4; log('گروه همسو در '+E.name(tag)+' تقویت شد','int'); }
  E.recalc(); return null; };
function cultMonth(){ let proxUp=0;
  for(const t in S.C){ const c=S.C[t]; if(c.dead) continue;
    if(c.prox>0){ c.prox=clamp(c.prox + (c.cult>=30?1.5:0.5)*(1+E.mod('prox')) - (c.pow>40?1:0), 0, 100); c.inf=clamp(c.inf+c.prox/60,0,100); c.stab=clamp((c.stab||60)-c.prox/80,5,100); S.cash-=c.prox*0.4; proxUp+=c.prox*0.4;
      if(c.inf>=60 && c.st==='neutral'){ c.st='aligned'; log('دولت '+E.name(t)+' زیر نفوذ گروه همسو با ایران همسو شد','int'); }
      if(c.st==='war'){ c.pow=Math.max(1,c.pow-c.prox/120); S.R.forEach(x=>{ if(x.c===t) x._gorg=Math.max(0,(x._gorg==null?100:x._gorg)-c.prox/12); }); } }
    if(c.cult>0) c.cult=clamp(c.cult-0.3,0,100); }
  S._proxCost=proxUp;
  const tgt={rev:72, ir:60, ref:50, sec:35, cmon:42, amon:45, jun:48, soc:30}[S.regime]||55; S.relg+= (tgt-S.relg)*0.02; relgMods(); }

/* ───────── رصد و اطلاعات ───────── */
E.ILV = ()=>D.INTEL_LV[S.intel.lv];
E.intelUp = function(){ const I=S.intel; if(I.up) return 'ارتقا در جریان است'; const nx=D.INTEL_LV[I.lv+1]; if(!nx) return 'بالاترین سطح';
  if(S.cash<nx.cost) return 'خزانه کافی نیست'; S.cash-=nx.cost; I.up={lv:I.lv+1, t:Math.round(nx.t/(1+E.mod('build')*0.5))}; log('ارتقای سازمان اطلاعات به «'+nx.n+'» آغاز شد','int'); return null; };
E.hire = function(f, tag){ const I=S.intel; const L=E.ILV(); if(I.ag.length>=L.ag) return L.ag? 'در این سطح حداکثر '+fa(L.ag)+' مأمور نخبه' : 'اول سازمان اطلاعات بساز';
  if(S.pp<25||S.cash<30) return 'قدرت سیاسی (۲۵) یا خزانه کافی نیست'; S.pp-=25; S.cash-=30;
  const used=new Set(I.ag.map(a=>a.n)); const names=D.AGENT_NAMES.filter(n=>!used.has(n)); const n=names[Math.floor(rnd()*names.length)];
  I.ag.push({n, f, tag:tag||null, sk:2+Math.floor(rnd()*3)}); log('مأمور «'+n+'» با تمرکز '+(tag?E.name(tag):D.AGENT_FOCUS[f])+' استخدام شد','int'); return null; };
E.fireAg = function(i){ S.intel.ag.splice(i,1); return null; };
E.netStart = function(tag){ const I=S.intel; if(!S.C[tag]) return 'نامعتبر'; if(I.nets[tag]) return 'شبکه هست'; if(Object.keys(I.nets).length>=E.ILV().nets) return 'ظرفیت شبکه‌ها پر است؛ سازمان را ارتقا بده';
  if(S.pp<15) return 'قدرت سیاسی کافی نیست (۱۵)'; S.pp-=15; I.nets[tag]={lv:0, p:0}; log('ساخت شبکهٔ اطلاعاتی در '+E.name(tag)+' آغاز شد','int'); return null; };
E.netStop = function(tag){ delete S.intel.nets[tag]; return null; };
E.netLv = tag=>{ const n=S.intel.nets[tag]; return n?n.lv:0; };
function agBonus(tag, f){ return S.intel.ag.reduce((s,a)=>s+((a.tag&&a.tag===tag)||(f&&a.f===f)?a.sk*0.05:0),0); }
E.op = function(k, tag){ const O=D.OPS[k], c=S.C[tag]; if(!O||!c) return 'نامعتبر'; const n=S.intel.nets[tag];
  if(!n||n.lv<O.net) return 'شبکهٔ سطح '+fa(O.net)+' در '+E.name(tag)+' لازم است'; if(S.pp<O.pp||S.cash<O.cost) return 'قدرت سیاسی ('+fa(O.pp)+') یا خزانه کافی نیست';
  S.pp-=O.pp; S.cash-=O.cost;
  const bonus = E.mod('spy') + agBonus(tag, k==='cyber'?'cyb':k==='steal'?'tech':'mil') + (k==='cyber'?E.mod('cyber'):0);
  const risk = clamp(O.risk*(1-bonus)*(1+c.pow/200), 0.03, 0.9);
  if(rnd()<risk){ n.lv=Math.max(0,n.lv-1); _.relAdd(tag,-15); log('عملیات «'+O.n+'» در '+E.name(tag)+' لو رفت','int'); alert('عملیات لو رفت', 'سرویس اطلاعاتی '+E.name(tag)+' عملیات را کشف کرد. رابطه بدتر شد و شبکه آسیب دید.'); return null; }
  let msg='';
  switch(k){
   case 'reveal': S.intel.rev[tag]=S.day+90; msg='ارتش '+E.name(tag)+' تا ۹۰ روز دیده می‌شود'; break;
   case 'steal': { const g=25+c.pow*0.5; S.rp+=g; msg=fa(g)+' امتیاز پژوهش به دست آمد'; break; }
   case 'sabot': c.pow=Math.max(1,c.pow*0.92); for(const q in c.inv) c.inv[q]=Math.round(c.inv[q]*0.9); msg='صنایع نظامی '+E.name(tag)+' آسیب دید'; break;
   case 'unrest': c.stab=clamp((c.stab||60)-15,0,100); msg='ثبات '+E.name(tag)+' کم شد'; break;
   case 'cb': c.cbFab=S.day+20; c.cbWhyNext='سند اطلاعاتی'; msg='بهانهٔ جنگ تا ۲۰ روز دیگر آماده است'; break;
   case 'cyber': c.cyb=S.day+60; c.pow=Math.max(1,c.pow*0.97); c.stab=clamp((c.stab||60)-5,0,100); msg='زیرساخت '+E.name(tag)+' مختل شد'; break;
   case 'coup': if((c.stab||60)<30){ c.st='aligned'; c.inf=75; c.rel=Math.max(c.rel,40); c.leader='دولت تازهٔ همسو'; c.lOv=1; msg='کودتا موفق شد؛ دولت همسو روی کار آمد'; }
     else { _.relAdd(tag,-30); msg='کودتا شکست خورد؛ ثبات آن کشور هنوز بالاست'; } break;
  }
  log('عملیات «'+O.n+'» در '+E.name(tag)+': '+msg,'int'); alert('عملیات اطلاعاتی', msg); return null; };
E.seeUnits = function(tag){ if(tag==='IRN') return true; if(S.intel.rev[tag]>S.day) return true; if(E.netLv(tag)>=2) return true;
  if(E.mod('sat_recon') && E.neighbors('IRN').includes(tag)) return true; return false; };
E.seeAt = function(r, tag){ if(E.seeUnits(tag)) return true; const nb=REG[r].nb; return S.R[r].c==='IRN' || nb.some(j=>S.R[j].c==='IRN') || S.U.some(u=>u.o==='IRN'&&u.k==='div'&&(u.r===r||REG[u.r].nb.includes(r))); };
E.cint = ()=>clamp(S.intel.lv*0.08 + E.mod('cint') + S.intel.ag.filter(a=>a.f==='dom').reduce((s,a)=>s+a.sk*0.06,0), 0, 0.85);
function intelMonth(){ const I=S.intel;
  for(const tag in I.nets){ const n=I.nets[tag], c=S.C[tag]; if(!c||c.dead){ delete I.nets[tag]; continue; } if(n.lv>=5) continue;
    n.p += 20*(1+S.intel.lv*0.15)*(1+E.mod('netSp'))*(1+agBonus(tag)*3)/(1+c.pow/60); S.cash-=3;
    if(n.p>=100){ n.p=0; n.lv++; log('شبکهٔ اطلاعاتی در '+E.name(tag)+' به سطح '+fa(n.lv)+' رسید','int'); } }
  // جاسوسی دیگران علیه ایران
  const ci=E.cint();
  for(const t of D.SPY_ON_US){ const c=S.C[t]; if(!c||c.dead||c.rel>=10) continue; const p=0.035*(1+(-c.rel)/100)*Math.min(1.5,c.pow/40);
    if(rnd()>p) continue;
    if(rnd()<ci){ I.caught++; S.supAdj+=0.5; _.relAdd(t,-5); log('شبکهٔ جاسوسی وابسته به '+E.name(t)+' کشف و متلاشی شد','int'); continue; }
    const r=rnd();
    if(r<0.35 && S.rs.length){ const x=S.rs[Math.floor(rnd()*S.rs.length)]; S.rprog[x.id]=Math.max(0,(S.rprog[x.id]||0)*0.6); log('نفوذ اطلاعاتی '+E.name(t)+' پروژهٔ «'+E.TECH[x.id].n+'» را عقب انداخت','int'); }
    else if(r<0.6){ const cand=[]; S.R.forEach((x,i)=>{ if(x.c==='IRN') x.mb.forEach((b,k)=>{ if(b==='msl'||b==='ad') cand.push([i,k]); }); x.c==='IRN'&&x.eb.forEach((b,k)=>{ if(b==='milf'||b==='uni') cand.push([i,-k-1]); }); });
      if(cand.length && rnd()<0.5){ const [i,k]=cand[Math.floor(rnd()*cand.length)]; const x=S.R[i]; const b = k>=0? x.mb[k] : x.eb[-k-1]; if(E.damageB) E.damageB(i, k>=0?'m':'e', k>=0?k:-k-1, 50+rnd()*40); log('خرابکاری '+E.name(t)+': '+D.B[b].n+' در '+REG[i].n+' آسیب جدی دید','int',i); alert('خرابکاری', D.B[b].n+' در '+REG[i].n+' منفجر شد.'); } }
    else if(r<0.8){ const own=S.R.map((x,i)=>i).filter(i=>S.R[i].o==='IRN'); const i=own[Math.floor(rnd()*own.length)]; S.R[i].un=clamp(S.R[i].un+15,0,100); log('شبکه‌های وابسته به '+E.name(t)+' در '+REG[i].n+' ناآرامی به راه انداختند','int',i); }
    else { S.rp=Math.max(0,S.rp-15); log('اطلاعات فنی به '+E.name(t)+' درز کرد','int'); }
  }
}

/* ───────── تنش با آمریکا ───────── */
function usMonth(){ if(!S.C.USA || S.C.USA.dead) return;
  const end=D.STORY_END[S.era]; const live = !S.story || (end && _.jnum(E.jdate())>=_.jnum(end));
  let d = -0.8 + (S.techs.n3?0.8:0) + (S.techs.n5?1.5:0) - (S.techs.n6?1:0);
  for(const t in S.C){ const c=S.C[t]; if(c.prox>0 && (D.REL_GROUPS.arab.includes(t)||t==='ISR'||t==='IRQ')) d+=c.prox/200; if(c.st==='war' && ['SAU','ARE','ISR','KWT','QAT','BHR','JOR'].includes(t)) d+=2; }
  if(S.oilAct && S.oilAct.k==='hormuz') d+=1.5; if(S.regime==='sec'||S.regime==='cmon') d-=3;
  S.usT=clamp(S.usT+d,0,100);
  if(S.usBlock>0 && S.usBlockEnd<=S.day){ S.usBlock=0; log('ناوگان آمریکا محاصره را پایان داد','int'); }
  if(!live) return; const last=S.usLast||-999; if(S.day-last<300) return;
  if(S.usT>=88 && S.C.USA.st!=='war'){ S.usLast=S.day; E.applyFx('airWar:USA:20'); S.usT-=15; return; }
  if(S.usT>=72 && !(S.usBlock>0)){ S.usLast=S.day; S.usBlock=0.35; S.usBlockEnd=S.day+180; log('آمریکا ناوگان به خلیج فارس فرستاد و صادرات نفت را محدود کرد','int'); alert('دخالت آمریکا','ناو هواپیمابر آمریکا به خلیج فارس آمد. صادرات نفت تا ۶ ماه محدود می‌شود.'); return; }
  if(S.usT>=55 && S.sanc<3){ S.usLast=S.day; S.sanc++; log('آمریکا تحریم‌های تازه وضع کرد','int'); alert('تحریم تازه','آمریکا تحریم‌های تازه‌ای بر نفت و بانک ایران وضع کرد.'); }
}

/* ───────── رویدادهای زمان‌دار و بودجهٔ سالانه ───────── */
E.extEvents = function(){ if(!S) return false; const j=E.jdate(), jn=_.jnum(j);
  if(S.era==='free') for(let k=0;k<D.FREE_EVENTS.length;k++){ const ev=D.FREE_EVENTS[k]; const key='fe'+k; if(S.xev[key]) continue;
    if(jn>=_.jnum(ev.d)){ S.xev[key]=1; if(ev.need && !S.xev[ev.need]) continue; E.pendingEvent={ev, hist:1}; return true; } }
  { const od=oppDemand(); if(od){ E.pendingEvent={ev:od, hist:0}; return true; } }
  if(j[1]===1 && j[2]<=7 && !S.xev['b'+j[0]] && S.day>20){ S.xev['b'+j[0]]=1; E.pendingEvent={ev:budgetEv(j[0]), hist:0}; return true; }
  return false; };
function budgetEv(y){ const st=S.stat; const inc=toT(st.inc*365), sp=toT(st.spend*365), oil=toT(st.oilInc*365);
  const ref=D.BUDGET_REF[y]; const x='درآمد سالانه حدود '+E.bigT(inc)+' (نفت '+E.bigT(oil)+' با بشکه‌ای '+fa(st.px)+' دلار)، هزینه '+E.bigT(sp)+'، '+(st.net<0?'کسری ':'مازاد ')+E.bigT(Math.abs(inc-sp))+
    '. تورم '+fa(S.infl*100)+'٪، دلار '+fa(S.rate)+' تومان، نقدینگی '+E.bigT(S.liq)+(ref?' (بودجهٔ کل رسمی آن سال حدود '+E.bigT(ref)+')':'')+'. بودجهٔ سال '+E.fy(y)+' را چطور ببندیم؟';
  return {t:'لایحهٔ بودجهٔ سال '+String(y).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]), cat:'eco', x, o:[
    {t:'بودجهٔ ریاضتی (هزینه ‎−۸٪)', e:{sat:-3}, fx2:'budget:cut'},
    {t:'بودجهٔ متعادل', e:{}, fx2:'budget:keep'},
    {t:'بودجهٔ انبساطی (هزینه ‎+۱۰٪)', e:{sat:3, sup:1}, fx2:'budget:up'},
    {t:'جبران کسری با استقراض از بانک مرکزی', e:{sat:1}, fx2:'budget:print'}]}; }
E.fxExt = function(k,a){
  if(k==='budget'){ if(a==='cut') S.baseSpend*=0.92; if(a==='up'){ S.baseSpend*=1.1; S.liq*=1.02; } if(a==='print'){ const def=Math.max(0,-S.stat.net*365); const m=Math.max(def*0.5, S.baseSpend*365*0.05); S.cash+=m; S.liq+=toT(m); S.printed+=toT(m); } }
  if(k==='mou'){ if(a==='yes'){ S.xev.mou=1; S.usBlock=0; S.cash+=24000; S.usT=clamp(S.usT-35,0,100); S.nucFreeze=S.day+730; log('تفاهم‌نامهٔ اسلام‌آباد امضا شد؛ محاصره برداشته شد و ۲۴ میلیارد دلار دارایی آزاد شد','int'); }
    else { S.usT=clamp(S.usT+20,0,100); S.usBlock=Math.max(S.usBlock||0,0.7); S.usBlockEnd=S.day+240; log('تفاهم‌نامه رد شد؛ محاصره سخت‌تر شد','int'); } }
  if(k==='oppd') oppFx(a);
  if(k==='deal'){ S.cash+=15000; S.usT=clamp(S.usT-20,0,100); S.xev.deal=1; log('توافق جامع امضا شد','int'); }
  E.recalc(); };

/* ───────── چرخه‌ها ───────── */
E.hooks.day.push(()=>{ S=E.S();
  // پژوهش
  S.rp=Math.max(0,S.rp-(S.stat.rpd||0));
  const rate=resRate(); S.rs.slice().forEach(r=>{ const cap=r.fl? E.tcost(r.id)/r.fl : 1e9; const bonus=cap>rate? Math.min(S.rp, rate*0.6, cap-rate) : 0; S.rp-=bonus; S.rprog[r.id]=(S.rprog[r.id]||0)+Math.min(cap,rate)+bonus; if(S.rprog[r.id]>=E.tcost(r.id)) finishTech(r.id); });
  // سیاست
  if(S.pol.cur){ S.pol.cur.p++; if(S.pol.cur.p>=E.POL[S.pol.cur.id].d) finishPol(S.pol.cur.id); }
  // تولید ادوات
  for(const k in S.lines){ if(!S.lines[k]) continue; const cap=E.stCap(k); if((S.st[k]||0)>=cap){ if(!(S.capLog||{})[k]){ (S.capLog=S.capLog||{})[k]=1; log('انبار '+D.EQ[k].n+' پر است؛ خط تولیدش کار نمی‌کند','mil'); } continue; } (S.capLog||{})[k]=0; S.st[k]=Math.min(cap,(S.st[k]||0)+prodRate(k)); S.leff[k]=Math.min(1,(S.leff[k]||0.3)+0.006); }
  // تحویل خرید
  for(let j=S.buys.length-1;j>=0;j--){ const b=S.buys[j]; if(--b.t<=0){ S.buys.splice(j,1); S.st[b.k]=(S.st[b.k]||0)+b.n; log(fa(b.n)+' '+D.EQ[b.k].n+' از '+E.name(b.from)+' تحویل شد','mil'); } }
  // ادوات لشکرها
  S.U.forEach(u=>{ if(u.o!=='IRN'||u.k!=='div') return; const T=D.TPL[u.tpl||'inf']; const inB=u.atk>=0||S.R[u.r]._bat>0;
    if(inB){ u.eqf=Math.max(0.2,(u.eqf==null?1:u.eqf)-0.012); return; }
    if(u.eqf<1){ let ok=true; for(const q in T.need){ if((S.st[q]||0)<T.need[q]*0.02){ ok=false; break; } } if(ok){ for(const q in T.need) S.st[q]-=T.need[q]*0.02; u.eqf=Math.min(1,u.eqf+0.02); } } });
  // اطلاعات
  const I=S.intel; if(I.up && --I.up.t<=0){ I.lv=I.up.lv; I.up=null; log('سازمان اطلاعات به «'+E.ILV().n+'» رسید','int'); alert('اطلاعات', 'سازمان اطلاعات ارتقا یافت: '+E.ILV().n); }
  // بهانه
  if(S.day%5===0) for(const t in S.C){ const c=S.C[t]; if(c.cbFab && c.cbFab<=S.day){ c.cbFab=0; c.cbUntil=S.day+365; c.cbWhy=c.cbWhyNext||'ادعای مرزی'; log('بهانهٔ جنگ علیه '+E.name(t)+' آماده است','int'); alert('بهانهٔ جنگ', 'اکنون می‌توانی به '+E.name(t)+' اعلان جنگ بدهی.'); if(rnd()<0.2){ _.relAdd(t,-10); } } }
  // نفت
  if(S.oilAct && S.oilAct.until<=S.day){ S.oilAct=null; S.oilExp=0; log('اثر سیاست نفتی پایان یافت','eco'); }
});
E.hooks.month.push(()=>{ S=E.S();
  // نقدینگی
  const base=D.ERAS[S.era].eco.infl; S.liq*=1+(base*0.9+0.08)/12*E.monMul();
  (S.bonds||[]).forEach(b=>{ if(b.due<=S.day && !b.paid){ b.paid=1; S.cash-=b.m; log('بازپرداخت اوراق: '+E.bigT(toT(b.m)),'eco'); } }); if(S.bonds) S.bonds=S.bonds.filter(b=>!b.paid);
  if(S.stat.net<0 && S.cash<0) S.liq+=toT(-S.stat.net*30)*0.6;
  S.liqH=(S.liqH||[]).concat([S.liq]); if(S.liqH.length>13) S.liqH.shift();
  const extra=clamp((E.liqG()-(base+0.08))*0.35,-0.12,0.25); S.infl=clamp(S.infl+extra,0.01,0.95); /* ارز از مسیر تورم بالا می‌رود؛ دوباره‌شماری نشود */
  // نفت جهانی پس از سال‌های داده
  S.oilW = clamp(S.oilW*Math.exp((rnd()-0.5)*0.12)+(75-S.oilW)*0.03, 25, 160);
  // ارتش پنهان کشورها
  for(const t in S.C){ const c=S.C[t]; if(!c.inv||c.dead) continue; const g=c.pow/100; c.inv.tank+=Math.round(g*6); c.inv.apc+=Math.round(g*8); c.inv.fighter+=g*0.5; c.inv.art+=Math.round(g*5); if(c.st==='war'){ for(const q in c.inv) c.inv[q]=Math.round(c.inv[q]*0.97); } }
  leadSync(); oppMonth(); cultMonth(); intelMonth(); usMonth(); cmdMods(); regMods();
});
// پس از محاسبهٔ بودجه: کارخانه‌های خط تولید جنگ‌افزار سبک نمی‌سازند و هزینهٔ مواد دارند
const recalc0=E.recalc;
E.recalc = function(){ recalc0(); S=E.S(); if(!S||!S.lines) return; const st=S.stat;
  const used=E.linesUsed(); st.eqd=Math.max(1.5, st.eqd - used*7*(1+E.mod('eqp')));
  let pc=0; for(const k in S.lines) pc+=prodRate(k)*D.EQ[k].price*0.45; st.prodC=pc; st.spend+=pc; st.net-=pc;
  const nets=Object.keys(S.intel.nets).length, ag=S.intel.ag.length; st.intC = S.intel.lv*0.4+ag*0.15+nets*0.1; st.spend+=st.intC; st.net-=st.intC;
};

/* ───── دریاها: منطقه‌های دریایی و حرکت ناوگروه ───── */
const SEA=D.SEA; E.SEA=SEA;
E.portZones = i=>(SEA&&SEA.port[i])||[];
function seaD(a,b){ const A=SEA.lab[a],B=SEA.lab[b]; let dx=Math.abs(A[0]-B[0]); dx=Math.min(dx,4000-dx); return Math.hypot(dx,A[1]-B[1]); }
E.seaLeg = (a,b)=>Math.max(1, Math.round(seaD(a,b)*8/(520*(1+E.mod('navRange')*0.5))));
// تنگه‌ها و کانال‌ها: اگر کشورِ صاحبش با ما در جنگ باشد بسته است
E.strait = (a,b)=>(SEA.str||[]).find(x=>(x[0]===a&&x[1]===b)||(x[0]===b&&x[1]===a));
E.straitShut = (a,b)=>{ const x=E.strait(a,b); if(!x) return false; const L=x[3]==='YEM'?['YEM','YMD','YAR']:[x[3]]; return L.some(o=>!!(S.C[o]&&!S.C[o].dead&&E.enemy(o))); };
E.seaPath = function(a,b){ if(a===b) return []; const N=SEA.n.length, d=new Array(N).fill(1e9), pv=new Array(N).fill(-1), done=[]; d[a]=0;
  for(;;){ let k=-1; for(let i=0;i<N;i++) if(!done[i]&&d[i]<1e9&&(k<0||d[i]<d[k])) k=i; if(k<0||k===b) break; done[k]=1;
    for(const j of SEA.adj[k]){ if(E.straitShut(k,j)) continue; const nd=d[k]+seaD(k,j); if(nd<d[j]){ d[j]=nd; pv[j]=k; } } }
  if(pv[b]<0) return null; const p=[]; for(let k=b;k!==a;k=pv[k]) p.unshift(k); return p; };
E.sail = function(u, z){ if(!SEA||u.k!=='nv'||u.o!==S.me) return 'فقط ناوگروه خودت';
  const st = u.sz!=null? u.sz : E.portZones(u.r)[0]; if(st==null) return 'این بندر به دریای آزاد راه ندارد';
  const p=E.seaPath(st,z); if(p==null) return 'از '+SEA.n[st]+' راهی به '+SEA.n[z]+' نیست'+((SEA.str||[]).some(x=>E.straitShut(x[0],x[1]))?' (تنگه‌ای در دست دشمن است)':'');
  u.sz=st; u.sp=p; u.dockAt=null; u.mis=null; if(p.length){ u.sleg=u.slegT=E.seaLeg(st,p[0]); } return null; };
E.dock = function(u, i){ const x=S.R[i]; if(x.c!==S.me) return 'بندر باید در خاک خودت باشد'; if(!x.mb.includes('nav')) return 'این استان پایگاه دریایی ندارد';
  const cap=x.mb.filter(b=>b==='nav').length*2, used=S.U.filter(v=>v.o===S.me&&v.k==='nv'&&v.home===i&&v!==u).length; if(used>=cap) return 'ظرفیت این پایگاه پر است';
  const pz=E.portZones(i); if(!pz.length) return 'این استان به دریا راه ندارد';
  if(u.sz==null && E.portZones(u.r).some(z=>pz.includes(z))){ u.home=i; u.r=i; u.mis=null; return null; }
  const st=u.sz!=null? u.sz : E.portZones(u.r)[0]; let best=null; for(const z of pz){ const p=E.seaPath(st,z); if(p&&(!best||p.length<best.length)) best=p; }
  if(!best) return 'ناوگروه از این دریا به آن بندر نمی‌رسد';
  u.sz=st; u.sp=best; u.dockAt=i; u.mis=null; if(best.length) u.sleg=u.slegT=E.seaLeg(st,best[0]); else arrive(u); return null; };
function arrive(u){ if(u.dockAt!=null){ u.home=u.dockAt; u.r=u.dockAt; u.sz=null; u.dockAt=null; log('ناوگروه در بندر '+E.REG[u.r].n+' پهلو گرفت','mil'); } }
E.navReach = function(u,i){ if(u.sz!=null){ const ok=[u.sz].concat(SEA.adj[u.sz]); return E.portZones(i).some(z=>ok.includes(z)); }
  return E.dist(u.home,i)<=D.U.nv.range*(1+E.mod('navRange')); };
// نیروی دریایی کشورهای در جنگ: در دریایی که بیشترین بندر را دارند
E.enemyFleets = function(){ const out=[]; if(!SEA) return out; const cnt={};
  S.R.forEach((x,i)=>{ const c=S.C[x.c]; if(!c||!E.enemy(x.c)||!(c.navy>=1)) return; for(const z of E.portZones(i)){ const k=x.c+'|'+z; cnt[k]=(cnt[k]||0)+1; } });
  const best={}; for(const k in cnt){ const [t,z]=k.split('|'); if(!best[t]||cnt[k]>best[t][1]) best[t]=[+z,cnt[k]]; }
  for(const t in best) out.push({t, z:best[t][0], n:S.C[t].navy}); return out; };
function seaDay(){ if(!SEA) return; const ef=E.enemyFleets();
  S.U.forEach(u=>{ if(u.k!=='nv') return;
    if(u.sz!=null && u.sp&&u.sp.length){ if(--u.sleg<=0){ u.sz=u.sp.shift(); if(u.sp.length) u.sleg=u.slegT=E.seaLeg(u.sz,u.sp[0]); else arrive(u); } }
    if(u._bat>0) u._bat--;
    if(u.o!==S.me||u.sz==null) return;
    const near=[u.sz].concat(SEA.adj[u.sz]);
    ef.forEach(f=>{ if(f.z!==u.sz && !(SEA.adj[f.z]||[]).includes(u.sz)) return; const c=S.C[f.t]; if(!c) return;
      const hit=c.navy*0.06*(0.4+rnd())/(1+E.mod('naval')); u.str=Math.max(5,u.str-hit); c.navy=Math.max(0,c.navy-0.03*u.str/100*(1+E.mod('naval'))); u._bat=2;
      if(rnd()<0.08) log('نبرد دریایی با ناوگان '+E.name(f.t)+' در '+SEA.n[u.sz],'mil'); });
    if(u.mis&&u.mis.t==='block'&&!E.navReach(u,u.mis.r)) u.mis=null; }); }
E.hooks.day.push(()=>{ S=E.S(); seaDay(); });
})();
