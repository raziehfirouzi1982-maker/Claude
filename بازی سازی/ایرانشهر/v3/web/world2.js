/* ایرانشهر — جهان زنده ۲: زمان واقعی فناوری‌ها، حمله به پایگاه‌های آمریکا، بستن تنگهٔ هرمز،
   ناوگان کشورهای بزرگ در دریاها، نشان «در حال ساخت» روی استان‌ها و حرکت زندهٔ نشان‌ها */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa, M=window.MAPDATA, SEA=D.SEA;
const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S());
const log=(t,c)=>_.log(t,c||'int'); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const yf=()=>{ const j=E.jdate(); return j[0]+(j[1]-1)/12+(j[2]-1)/365; };

/* ───── تصویر میلر: طول و عرض جغرافیایی به مختصات نقشه ───── */
const W=M.w, R=W/(2*Math.PI), my=l=>1.25*Math.log(Math.tan(Math.PI/4+0.4*l*Math.PI/180)), Y0=my(84);
E.proj=(lon,lat)=>[(lon+180)*Math.PI/180*R, (Y0-my(Math.max(-57,Math.min(84,lat))))*R];

/* ───── ۱. زمان واقعی فناوری‌ها ─────
   هر فناوری سال پیدایش واقعی دارد. تا ۴۲ سال جلوتر از آن می‌شود شروعش کرد، ولی زودتر از نزدیکی همان سال تمام نمی‌شود.
   مثلاً هوش مصنوعی اگر در ۱۳۵۷ شروع شود، نزدیک ۱۳۹۸ تمام می‌شود. */
D.TYEAR=Object.assign(D.TYEAR||{},{s4:1370,s5:1375,s6:1381,s7:1385,s10:1380,i4:1390,i5:1395,md4:1382,n5:1390,a4:1388,a5:1395,ms3:1375,ms5:1398,
  nv3:1388,en4:1390,m6:1365,x_s4:1390,x_s6:1400,x_m8:1400,x_n3:1395,x_n7:1405,x_i7:1400,x_i9:1400,x_e5:1385,x_e8:1400,x_c7:1392,x_c10:1398,
  x_d9:1400,x_l6:1385,x_a3:1385,x_a4:1385,x_a6:1395,x_r1:1385,x_r2:1394,x_r4:1395,x_v1:1388,x_sp0:1383,x_sp3:1390,x_sp4:1400,x_y2:1395,
  x_y8:1400,x_ml6:1400,x_o9:1402,x_p9:1405,x_i2:1380,x_d6:1395,x_d8:1400});
E.techLock=T=>{ const Y=E.techYear(T); if(Y-yf()>46) return 'هنوز زود است؛ از سال '+E.fy(Math.ceil(Y-46))+' شروع می‌شود'; return null; };
E.techFloor=id=>{ const T=E.TECH[id]; if(!T) return 0; const g=E.techYear(T)-yf(); return g>1? Math.round((g-0.5)*365) : 0; };
E.resLabel=id=>{ const d=E.resDays(id); return d>500? 'حدود '+fa(Math.round(d/365))+' سال' : fa(d)+' روز'; };
// شروع دوره‌های بعدی: فناوری‌هایی که پیش از آن سال در ایران به دست آمده بودند، از اول انجام‌شده‌اند
E.hooks.newGame.push(s=>{ S=s; if(s.era==='e57') return; const y0=E.jdate()[0]; let ch=1;
  while(ch){ ch=0; D.TECH.forEach(T=>{ if(s.techs[T.id]||T.g||T.fx||T.us||T.sanc||T.t==='pol') return; if(E.techYear(T)>y0-4) return;
    if(T.q){ const ok=T.any? T.q.some(q=>s.techs[q]) : T.q.every(q=>s.techs[q]); if(!ok) return; } s.techs[T.id]=1; ch=1; }); } });

/* ───── ۲. حمله به پایگاه‌های آمریکا ───── */
E.baseInfo=function(id){ st(); const b=E.BASES[id]; const rng=E.mslRange? E.mslRange() : 0;
  const msl=!!rng && S.msl>=6 && S.R.some((x,i)=>x.c===S.me && x.mb.includes('msl') && E.dist(i,b.r)<=rng);
  const sq=S.U.filter(u=>u.o===S.me && u.k==='sq' && E.dist(u.home,b.r)<=D.U.sq.range*(1+(E.mod?E.mod('airRange')||0:0)));
  const sf=S.U.filter(u=>u.o===S.me && u.k==='div' && u.tpl==='sf' && u.atk<0 && !(u.path&&u.path.length) && (u.r===b.r || (REG[b.r].nb||[]).includes(u.r)));
  const hostile=[b.t,'USA'].some(t=>S.C[t]&&S.C[t].st==='war');
  return {msl, sq, sf, hostile, hp:E.baseHp(id), dead:!!(S.baseDead&&S.baseDead[id]), off:!!(S.baseOff&&S.baseOff[id]>S.day)}; };
/* حمله به پایگاه فقط در جنگ با آمریکا یا با کشور میزبان */
E.baseWhy=id=>'فقط هنگام جنگ با آمریکا'+(E.BASES[id].t!=='USA'?' یا '+E.name(E.BASES[id].t):'')+' ممکن است';
E.baseHp=id=>{ S.baseHp=S.baseHp||{}; return S.baseHp[id]==null?100:S.baseHp[id]; };
function baseKill(id, how){ const b=E.BASES[id]; S.baseDead=S.baseDead||{}; S.baseDead[id]=how; S.baseHp[id]=0;
  log('پایگاه آمریکایی «'+b.n+'» '+(how==='cap'?'به دست نیروی ویژهٔ ایران افتاد':'به‌کلی نابود شد'),'mil'); }
// تصرف پایگاه با تیپ تکاور (نیروی ویژه)
E.raidBase=function(id){ st(); const b=E.BASES[id], I=E.baseInfo(id); if(I.dead) return 'این پایگاه دیگر وجود ندارد';
  if(!I.hostile) return E.baseWhy(id);
  if(!I.sf.length) return 'تیپ تکاور آماده‌ای در همان منطقه یا منطقهٔ کنار پایگاه نیست';
  if(S.pp<25) return 'قدرت سیاسی کافی نیست (۲۵)';
  S.pp-=25; const u=I.sf[0]; const ch=clamp(0.3+(100-I.hp)/160+(u.xp||0)/400+(I.off?0.15:0),0.1,0.9);
  if(rnd()<ch){ baseKill(id,'cap'); S.eq+=4000; S.st=S.st||{}; S.st.truck=(S.st.truck||0)+150; S.st.heli=(S.st.heli||0)+4; S.msl=(S.msl||0)+10;
    S.supAdj+=1; _.relAdd('USA',-25); S.usT=clamp((S.usT||0)+25,0,100); u.org=Math.max(0,u.org-30); E.onFx&&E.onFx('bomb',{to:b.r,side:S.me,hit:3,n:3}); return {ok:1}; }
  u.str=Math.max(5,u.str-45); u.org=Math.max(0,u.org-60); S.baseHp[id]=Math.max(0,E.baseHp(id)-8);
  log('یورش تکاوران به پایگاه «'+b.n+'» شکست خورد','mil'); return {ok:0}; };
E.hooks.day.push(()=>{ st(); if(!S.baseHp) return; for(const k in S.baseHp){ if(!(S.baseDead&&S.baseDead[k]) && S.baseHp[k]<100) S.baseHp[k]=Math.min(100,S.baseHp[k]+0.25); } });
E.strikeBase=function(id,k){ st(); const b=E.BASES[id], I=E.baseInfo(id);
  if(I.dead) return 'این پایگاه دیگر وجود ندارد';
  if(!I.hostile) return E.baseWhy(id);
  if(S.pp<30) return 'قدرت سیاسی کافی نیست (۳۰)';
  let hit=0, n=0, lost=0;
  if(k==='dr'){ const q=E.drSpend(b.r); if(typeof q==='string') return q; n=q; const p=E.drMiss(.6,n); let h=0; for(let z=0;z<n;z++) if(rnd()>p) h++; hit=Math.round(h*.45); }
  else if(k==='msl'){ if(!I.msl) return 'پایگاه بیرون از برد موشک‌هاست یا موشک کافی نداری'; n=Math.min(S.msl,20); S.msl-=n; for(let q=0;q<n;q++) if(rnd()>0.55) hit++; }
  else { if(!I.sq.length) return 'هیچ اسکادرانی در برد این پایگاه نیست'; n=I.sq.length; I.sq.forEach(u=>{ if(rnd()>0.45) hit+=3; else { u.str-=30; u.org=Math.max(0,u.org-30); } });
    const before=S.U.length; S.U=S.U.filter(u=>u.str>3); lost=before-S.U.length; }
  S.pp-=30; const dmg=hit>=(k==='msl'?6:5);
  S.baseOff=S.baseOff||{}; if(dmg) S.baseOff[id]=Math.max(S.baseOff[id]||0,S.day)+90+hit*8;
  S.baseHp=S.baseHp||{}; S.baseHp[id]=Math.max(0,E.baseHp(id)-hit*(k==='msl'?4.5:3.5)); const killed=S.baseHp[id]<=0; if(killed) baseKill(id,'kill');
  S.usT=clamp((S.usT||0)+30,0,100); _.relAdd('USA',-30); _.relAdd(b.t,-20); _.relSpec({west:-8});
  const us=S.C.USA; if(us && us.st==='war'){ us.pow=Math.max(1,us.pow-hit*0.04); us.air=Math.max(0,(us.air||0)-hit*0.02); }
  if(!killed) log('حمله به پایگاه آمریکایی «'+b.n+'» در '+E.name(b.t)+(dmg?'؛ پایگاه از کار افتاد':'؛ پایگاه آسیب کمی دید'),'mil');
  E.onFx&&E.onFx(k==='air'?'bomb':'msl',{to:b.r, side:S.me, hit, n, dr:k==='dr'});
  // پاسخ آمریکا
  let resp=null; if(us && us.st!=='war' && !us.dead){ const pr=0.35+(dmg?0.3:0)+S.usT/400; if(rnd()<pr){ E.applyFx('airWar:USA:'+(dmg?45:25)); resp='آمریکا در پاسخ، حملهٔ هوایی به ایران را آغاز کرد.'; } }
  if(resp) alert('پاسخ آمریکا', resp);
  return {hit, n, dmg, lost, killed}; };

/* ───── ۳. بستن تنگهٔ هرمز ───── */
const GULF=['SAU','ARE','QAT','KWT','BHR','OMN','IRQ'], BUY=['CHN','IND','JPN','KOR'];
const HRM=REG.findIndex(r=>r.o0==='IRN' && r.n==='هرمزگان');
E.hzReal=()=>{ st(); return !!(S.hzFull && E.hormuzClosed()); };
E.hzCan=function(){ st(); if(E.hormuzClosed()) return 'تنگه همین حالا بسته است';
  if(HRM>=0 && S.R[HRM].c!==S.me) return 'هرمزگان باید در دست تو باشد';
  const nav=S.U.some(u=>u.o===S.me && u.k==='nv'), msl=S.R.some(x=>x.c===S.me && x.mb.includes('msl')) || S.techs.ms3;
  if(!nav && !msl) return 'برای بستن تنگه ناوگروه یا موشک ضدکشتی لازم است';
  const c=E.hzCost('full'); if(S.pp<c) return 'قدرت سیاسی کافی نیست ('+fa(c)+')'; return null; };
/* هزینهٔ سیاسی: در صلح سنگین، در جنگ سبک. محدود کردن نفت دشمن فقط در جنگ */
E.hzWar=()=>{ st(); return Object.keys(S.C).some(t=>S.C[t].st==='war'&&t!=='REB'&&t!=='ISIS'); };
E.hzCost=k=>k==='lim'?10:E.hzWar()?25:120;
E.hzTargets=()=>{ st(); return Object.keys(S.C).filter(t=>{ const c=S.C[t]; if(c.dead||t==='REB'||t==='ISIS') return false; return c.st==='war'||((GULF.includes(t)||IMP.includes(t))&&(E.status(t)==='hostile'||(c.rel||0)<=-60)); }); };
E.hzLimCan=()=>{ st(); if(S.hzLim) return 'محدودیت همین حالا برقرار است'; if(E.hormuzClosed()) return 'تنگه کامل بسته است'; if(!E.hzWar()) return 'فقط هنگام جنگ ممکن است'; const p0=S.pp; S.pp=1e6; const e=E.hzCan0(); S.pp=p0; if(e) return e; if(S.pp<10) return 'قدرت سیاسی کافی نیست (۱۰)'; return null; };
E.limitHormuz=()=>{ const e=E.hzLimCan(); if(e) return e; S.pp-=10; S.hzLim=1; S.hzLimD=S.day; const T=E.hzTargets(); T.forEach(t=>_.relAdd(t,-6)); S.usT=clamp((S.usT||0)+8,0,100);
  log('ایران صادرات و خرید نفت '+T.slice(0,4).map(E.name).join('، ')+(T.length>4?' و چند کشور دیگر':'')+' از تنگهٔ هرمز را محدود کرد','mil'); E.recalc(); return null; };
E.freeHormuz=w=>{ st(); if(!S.hzLim) return 'محدودیتی برقرار نیست'; S.hzLim=0; log('محدودیت نفت در تنگهٔ هرمز برداشته شد'+(w?'؛ جنگ تمام شده است':''),'mil'); E.recalc(); return null; };
E.hzCan0=E.hzCan;
E.closeHormuz=function(){ const e=E.hzCan0(); if(e) return e;
  const w=E.hzWar(); S.pp-=E.hzCost('full'); S.hzWarC=w?1:0; S.hzLim=0; S.hzUntil=S.day+99999; S.hzFull=1; S.hzDay=S.day;
  GULF.forEach(t=>_.relAdd(t,-25)); BUY.forEach(t=>_.relAdd(t,-10)); _.relSpec({west:-25}); S.usT=clamp((S.usT||0)+35,0,100);
  log('ایران تنگهٔ هرمز را بست؛ قیمت نفت جهش کرد و صادرات خلیج فارس متوقف شد','mil');
  alert('تنگهٔ هرمز بسته شد','قیمت جهانی نفت در چند هفته تا حدود دو برابر بالا می‌رود، ولی صادرات نفت خود ایران هم نزدیک نصف می‌شود. کشورهای خلیج فارس، غرب و خریداران آسیایی ناراضی‌اند و احتمال حملهٔ آمریکا برای بازگشایی تنگه بالاست.');
  E.recalc(); return null; };
E.openHormuz=function(){ st(); if(!E.hormuzClosed()) return 'تنگه باز است'; const was=S.hzFull;
  S.hzUntil=0; S.hzFull=0; if(S.oilAct&&S.oilAct.k==='hormuz') S.oilAct.until=S.day;
  GULF.forEach(t=>_.relAdd(t,8)); S.usT=clamp((S.usT||0)-10,0,100);
  log('تنگهٔ هرمز بازگشایی شد'+(was?'':' و کشتیرانی از سر گرفته شد'),'mil'); E.recalc(); return null; };
// قیمت نفت هنگام بسته بودن تنگه
// قیمت نفت: با بستن تنگه کم‌کم تا حدود دو برابر بالا می‌رود و با بازگشایی کم‌کم برمی‌گردد
const op=E.oilPx; E.oilPx=function(yr){ const p=op(yr); return p*((S&&S.hzPx)||1); };
E.hooks.day.push(()=>{ st(); const tg=E.hzReal()? 2.0 : S.hzLim? 1.2 : 1; S.hzPx=(S.hzPx||1)+(tg-(S.hzPx||1))*(tg>1?0.06:0.04); if(Math.abs(S.hzPx-tg)<0.003) S.hzPx=tg; });
E.hooks.newGame.push(s=>{ S=s; s.hzPx=1; if(s.era==='free'){ s.hzFull=1; s.hzDay=s.day; s.hzCalm=s.day+150; s.hzPx=1.7; } });
E.hooks.week.push(()=>{ st(); if(!S.hzFull) return;
  if(!E.hormuzClosed() || (HRM>=0 && S.R[HRM].c!==S.me)){ S.hzFull=0; S.hzUntil=0; S.hzMonths=0; log('تنگهٔ هرمز دوباره باز شد','mil'); E.recalc(); return; }
  S.usT=clamp(S.usT+3,0,100); GULF.forEach(t=>_.relAdd(t,-2)); BUY.forEach(t=>_.relAdd(t,-1));
  const wk=(S.day-S.hzDay)/7, pr=Math.min(0.2, 0.03+wk*0.006);
  const us=S.C.USA; if(us && us.st!=='war' && !us.dead && S.day-S.hzDay>14 && !(S.hzCalm>S.day) && rnd()<pr){
    E.applyFx('airWar:USA:40'); alert('آمریکا برای بازگشایی هرمز حمله کرد','نیروی دریایی و هوایی آمریکا به سواحل جنوب ایران حمله کرد تا تنگه را باز کند.'); } });
/* با پایان جنگ، محدودیت برداشته و تنگه‌ای که در جنگ بسته شده باز می‌شود */
E.hooks.day.push(()=>{ st(); if(!S.hzLim&&!S.hzWarC) return; if(!E.hormuzClosed()) S.hzWarC=0; if(!E.hzWar()){ if(S.hzLim) E.freeHormuz(1); if(S.hzWarC){ S.hzWarC=0; E.openHormuz(); alert('تنگهٔ هرمز باز شد','جنگ تمام شد و کشتیرانی از سر گرفته شد.'); } return; } if(S.hzLim&&HRM>=0&&S.R[HRM].c!==S.me) E.freeHormuz(); });
E.hooks.week.push(()=>{ st(); if(!S.hzLim) return; S.usT=clamp((S.usT||0)+.6,0,100); E.hzTargets().forEach(t=>{ const c=S.C[t], g=GULF.includes(t); if(c.gdp0==null) c.gdp0=c.gdp; c.gdp*=g?.993:.997; if(c.st==='war'){ c.pow=Math.max(1,c.pow*(g?.995:.998)); c.weary=(c.weary||0)+(g?1.2:.6); } _.relAdd(t,-.5); }); });
// ضربه به اقتصاد جهان: خریداران نفت و صادرکنندگان خلیج فارس هر ماه آسیب می‌بینند
const IMP=['USA','CHN','JPN','KOR','IND','DEU','FRA','GBR','ITA','TUR','PAK'];
E.hooks.month.push(()=>{ st(); for(const t in S.C){ const c=S.C[t]; if(c.gdp0==null) c.gdp0=c.gdp; }
  if(E.hzReal()){ S.hzMonths=(S.hzMonths||0)+1;
    IMP.forEach(t=>{ const c=S.C[t]; if(!c||c.dead) return; c.gdp*=0.985; c.stab=clamp((c.stab||60)-1,0,100); });
    GULF.forEach(t=>{ const c=S.C[t]; if(!c||c.dead||t==='IRQ') return; c.gdp*=0.96; c.pow=Math.max(1,c.pow*0.99); });
    if(S.C.USA) S.C.USA.pow=Math.max(1,S.C.USA.pow*0.995);
    if(S.hzMonths===2){ log('بسته ماندن هرمز اقتصاد جهان را به رکود کشاند','eco'); alert('رکود جهانی','دو ماه بسته ماندن تنگهٔ هرمز اقتصاد آمریکا، چین، اروپا و همسایه‌های جنوبی را زمین زده است. فشار برای بازگشایی تنگه بالا رفته.'); } }
  else { const LT=S.hzLim?E.hzTargets():[]; for(const t in S.C){ const c=S.C[t]; if(LT.includes(t)) continue; if(c.gdp0 && c.gdp<c.gdp0) c.gdp=Math.min(c.gdp0, c.gdp*1.02); } } });

/* ───── ۴. ناوگان کشورهای بزرگ در دریاها ───── */
const FL=[['USA','ناوگان پنجم آمریکا',[0,1,2,3,4,5,55],3],['USA','ناوگان ششم آمریکا',[11,12,13,14],2],['USA','ناوگان هفتم آمریکا',[22,23,25,26,29],3],
  ['USA','ناوگان دوم آمریکا',[35,39,36,37],2],['USA','ناوگان سوم آمریکا',[30,31,33],2],
  ['RUS','ناوگان دریای سیاه',[15,14,11],2],['RUS','ناوگان شمال',[44,45,52,36],2],['RUS','ناوگان اقیانوس آرام',[47,25,29],2],['RUS','ناوگان خزر',[9,10],1],
  ['CHN','ناوگان دریای جنوبی چین',[22,21,27],2],['CHN','ناوگان دریای شرقی چین',[23,24,26],2],['CHN','ناوگروه اسکورت خلیج عدن',[6,5,4,7],1,1394],
  ['GBR','نیروی دریایی بریتانیا',[42,36,44,11],2],['FRA','نیروی دریایی فرانسه',[12,13,36,16],2],['IND','نیروی دریایی هند',[19,17,20,4],2],
  ['JPN','نیروی دفاع دریایی ژاپن',[25,23,26],1],['TUR','نیروی دریایی ترکیه',[14,11,15],1],['SAU','نیروی دریایی عربستان',[7,8,1],1],
  ['PAK','نیروی دریایی پاکستان',[4,3,5],1],['ISR','نیروی دریایی اسرائیل',[11,8],1],['ITA','نیروی دریایی ایتالیا',[12,11],1],['AUS','نیروی دریایی استرالیا',[28,34,18],1]];
const tagOf=t=>{ if(t==='RUS' && S.C.SUN && !S.C.SUN.dead && !(S.C.RUS&&S.R.some(x=>x.c==='RUS'))) return 'SUN'; return t; };
function initFleets(){ S.wf=[]; const y=E.jdate()[0];
  FL.forEach(f=>{ if(f[4] && y<f[4]) return; const t=tagOf(f[0]); if(!S.C[t]||S.C[t].dead) return; const zs=f[2].filter(z=>SEA.n[z]);
    S.wf.push({t, n:f[1].replace('روسیه','شوروی'), zs, sz:f[3], z:zs[Math.floor(rnd()*zs.length)], to:null, lg:0, lt:1}); }); }
function fleetDay(){ if(!SEA) return; if(!S.wf) initFleets();
  S.wf.forEach(f=>{ const c=S.C[f.t]; if(!c||c.dead||!S.R.some(x=>x.c===f.t)){ f.gone=1; return; }
    if(f.to!=null){ if(--f.lg<=0){ f.z=f.to; f.to=null; } return; }
    if(rnd()<0.12){ const nb=(SEA.adj[f.z]||[]).filter(z=>f.zs.includes(z) && !(E.straitShut&&E.straitShut(f.z,z))); if(nb.length){ f.to=nb[Math.floor(rnd()*nb.length)]; f.lt=f.lg=6+Math.floor(rnd()*7); } } });
  S.wf=S.wf.filter(f=>!f.gone);
  // آمریکا هنگام بسته بودن هرمز ناوگان پنجم را به نزدیک تنگه می‌برد
  if(E.hzReal()){ const f5=S.wf.find(f=>f.t==='USA'&&f.zs.includes(2)); if(f5 && f5.to==null && f5.z!==3){ f5.to=(SEA.adj[f5.z]||[]).includes(3)?3:(SEA.adj[f5.z]||[]).find(z=>f5.zs.includes(z)); if(f5.to==null) f5.to=undefined; else f5.lt=f5.lg=5; } } }
E.hooks.day.push(()=>{ st(); fleetDay(); });
E.hooks.newGame.push(s=>{ S=s; initFleets(); });
E.hooks.load&&E.hooks.load.push(s=>{ S=s; if(!s.wf) initFleets(); });
E.worldFleets=()=>{ st(); return (S.wf||[]); };

/* ───── ۷. نبرد با ناوگان کشورهای در جنگ ───── */
const unproj=(x,y)=>{ const m=Y0-y/R; return [x/R*180/Math.PI-180, (Math.atan(Math.exp(m/1.25))-Math.PI/4)/0.4*180/Math.PI]; };
const km=(lon1,lat1,lon2,lat2)=>{ const r=Math.PI/180, a=Math.sin((lat2-lat1)*r/2)**2+Math.cos(lat1*r)*Math.cos(lat2*r)*Math.sin((lon2-lon1)*r/2)**2; return 12742*Math.asin(Math.sqrt(a)); };
const fPos=f=>SEA.lab[f.z];
const fKm=(f,i)=>{ const L=fPos(f), [lo,la]=unproj(L[0],L[1]); return km(lo,la,REG[i].lon,REG[i].lat); };
const hpOf=f=>{ if(f.hp==null) f.hp=f.sz*100; return f.hp; };
E.fleetAD=f=>f.t==='USA'?0.6:['GBR','FRA','RUS','SUN','CHN'].includes(f.t)?0.45:0.3;
E.fleetInfo=function(k){ st(); const f=S.wf[k]; if(!f) return null; const rng=E.mslRange?E.mslRange():0;
  const ship=!!(S.techs.ms3||S.techs.x_r6||S.techs.m7);
  const msl=ship && rng>0 && S.msl>=6 && S.R.some((x,i)=>x.c===S.me && x.mb.includes('msl') && fKm(f,i)<=rng);
  const sq=S.U.filter(u=>u.o===S.me && u.k==='sq' && fKm(f,u.home)<=D.U.sq.range);
  const nv=S.U.filter(u=>u.o===S.me && u.k==='nv' && u.sz!=null && (u.sz===f.z || (SEA.adj[f.z]||[]).includes(u.sz)));
  return {f, msl, ship, sq, nv, hp:hpOf(f)}; };
function hitFleet(f, dmg){ hpOf(f); f.hp=Math.max(0,f.hp-dmg); const c=S.C[f.t];
  if(f.hp<=0){ S.wf.splice(S.wf.indexOf(f),1); if(c){ c.pow=Math.max(1,c.pow-3); c.navy=Math.max(0,(c.navy||0)-1); c.weary=(c.weary||0)+3; }
    log(f.n+' در '+SEA.n[f.z]+' در هم شکست','mil'); alert('پیروزی دریایی', f.n+' نابود شد.'); return true; }
  f.sz=Math.max(1,Math.ceil(f.hp/100)); return false; }
E.strikeFleet=function(k,how){ st(); const I=E.fleetInfo(k); if(!I) return 'این ناوگان دیگر نیست'; const f=I.f;
  if(!E.enemy(f.t)) return 'فقط ناوگان کشوری که با آن در جنگی'; if(S.pp<15) return 'قدرت سیاسی کافی نیست (۱۵)';
  let hit=0,n=0,lost=0; const ad=E.fleetAD(f);
  if(how==='dr'){ if(!E.drFleetIn(f)) return 'ناوگان بیرون از برد پهپادهاست'; const q=E.drSpend(null); if(typeof q==='string') return q; n=q; const p=E.drMiss(ad+.1,n); let h=0; for(let z=0;z<n;z++) if(rnd()>p) h++; hit=h; hitFleet(f,h*3); }
  else if(how==='msl'){ if(!I.msl) return I.ship? 'ناوگان بیرون از برد موشک‌هاست یا موشک کم داری' : 'اول پژوهش موشک ضدکشتی لازم است'; n=Math.min(S.msl,12); S.msl-=n; for(let q=0;q<n;q++) if(rnd()>ad) hit++; hitFleet(f,hit*9); }
  else if(how==='air'){ if(!I.sq.length) return 'هیچ اسکادرانی در برد این ناوگان نیست'; n=I.sq.length; I.sq.forEach(u=>{ if(rnd()>ad) hit++; else { u.str-=30; u.org=Math.max(0,u.org-25); } }); const b=S.U.length; S.U=S.U.filter(u=>u.str>3); lost=b-S.U.length; hitFleet(f,hit*12); }
  else { if(!I.nv.length) return 'ناوگروهی در همین دریا یا دریای کنارش نداری'; n=I.nv.length; I.nv.forEach(u=>{ const p=u.str/100*(1+(E.mod('naval')||0)); if(rnd()<0.55+p*0.2) hit++; u.str=Math.max(5,u.str-(10+f.sz*8)*(0.6+rnd()*0.6)); u._bat=2; }); hitFleet(f,hit*15); }
  S.pp-=15; log('حمله به '+f.n+': '+fa(hit)+' اصابت','mil'); E.onFx&&E.onFx(how==='msl'?'msl':'naval',{to:null,side:S.me,hit,n});
  return {hit,n,lost,sunk:!S.wf.includes(f)}; };
// پاسخ ناوگان دشمن: به ساحل و ناوگروه‌های ایران حمله می‌کند
let _ftAlert=-99;
E.hooks.day.push(()=>{ st(); if(!S.wf) return; const near=new Set(); S.R.forEach((x,i)=>{ if(x.c===S.me) (SEA.port[i]||[]).forEach(z=>near.add(z)); });
  S.wf.forEach(f=>{ if(f.gone||!E.enemy(f.t)||!S.R.some(x=>x.c===f.t)) return; const nz=[f.z].concat(SEA.adj[f.z]||[]); if(!nz.some(z=>near.has(z))) return;
    if(rnd()>(f.t==='USA'?0.12:0.07)*f.sz/2) return;
    const myN=S.U.filter(u=>u.o===S.me&&u.k==='nv'&&u.sz!=null&&nz.includes(u.sz));
    if(myN.length && rnd()<0.5){ const u=myN[Math.floor(rnd()*myN.length)]; const ar=(E.adCover?0:0); u.str=Math.max(5,u.str-(8+f.sz*6)*(0.6+rnd()*0.6)); u._bat=2; log(f.n+' به ناوگروه ایران در '+SEA.n[u.sz]+' حمله کرد','mil'); return; }
    const cs=[]; S.R.forEach((x,i)=>{ if(x.c===S.me && (SEA.port[i]||[]).some(z=>nz.includes(z))) cs.push(i); }); if(!cs.length) return;
    const i=cs[Math.floor(rnd()*cs.length)], x=S.R[i]; x.dmg=Math.min(1,x.dmg+0.04*f.sz); x.un=clamp(x.un+3,0,100);
    if(x.mb.length && rnd()<0.15){ const j=Math.floor(rnd()*x.mb.length), b=x.mb[j]; const dm=E.damageB? E.damageB(i,'m',j,(35+rnd()*55)*(1-(E.regDef?E.regDef(i).red:0))) : 0; log(f.n+' به '+D.B[b].n+' در '+REG[i].n+' '+fa(Math.round(dm))+'٪ آسیب زد','mil',i); }
    else log(f.n+' سواحل '+REG[i].n+' را با موشک و جنگنده زد','mil',i);
    E.onFx&&E.onFx('bomb',{to:i,side:f.t,hit:2,n:2});
    if(S.day-_ftAlert>12){ _ftAlert=S.day; alert('حملهٔ دریایی دشمن', f.n+' سواحل جنوب را هدف گرفته است. با موشک ضدکشتی، جنگنده یا ناوگروه می‌توانی به آن حمله کنی.'); } }); });

/* ───── ۸. رقابت‌های واقعی هر دوره: جنگ میان کشورها فقط میان رقیبان همان سال ───── */
D.RIVAL_Y={'IRQ|KWT':[1340,1370],'GRC|TUR':[1350,1354],'RUS|UKR':[1392,9999],'ARM|AZE':[1366,1403],'ETH|ERI':[1376,1380],'SDN|SSD':[1390,9999],'SAU|YEM':[1393,9999],
  'SRB|XKX':[1376,1378],'CHN|TWN':[1395,9999],'AFG|PAK':[1395,9999],'RWA|COD':[1375,9999],'EGY|ETH':[1399,9999],'VEN|COL':[1394,1402],'IND|CHN':[1398,9999]};
E.rivalOk=(a,b)=>{ const k=[a,b].sort().join('|'); const r=D.RIVAL_Y[k]; if(!r) return true; const y=E.jdate()[0]; return y>=r[0]&&y<=r[1]; };
E.isRival=(a,b)=>(D.RIVALS||[]).some(p=>(p[0]===a&&p[1]===b)||(p[0]===b&&p[1]===a)) && E.rivalOk(a,b);
/* ───── ۵. گذر زمان در بخش اطلاعات ─────
   سازمان اطلاعات در هر دوره به اندازهٔ همان سال ساخته شده است؛ عملیات‌ها زمان می‌برند؛ مأموران با گذر زمان کارکشته‌تر می‌شوند. */
const INT0={e57:{lv:0,nets:{}}, e84:{lv:2,nets:{IRQ:2,LBN:2,AFG:1}}, e01:{lv:3,nets:{IRQ:3,SYR:3,LBN:3,YEM:2,AFG:2,ISR:1}}, free:{lv:3,nets:{IRQ:3,LBN:3,YEM:2,AFG:2,ISR:1,SYR:1}}};
E.hooks.newGame.push(s=>{ S=s; const I=s.intel, P=INT0[s.era]; if(!I||!P) return; I.lv=P.lv; I.ops=[];
  for(const t in P.nets) if(s.C[t] && !s.C[t].dead) I.nets[t]={lv:P.nets[t], p:Math.floor(rnd()*40)}; });
const OPD={reveal:10, cyber:20, cb:25, steal:40, sabot:45, unrest:60, coup:90};
const agB=tag=>((S.intel.ag||[]).reduce((a,g)=>a+(g.tag===tag?g.sk*0.04:0),0));
E.opDays=(k,tag)=>Math.max(5, Math.round((OPD[k]||30)*(1-Math.min(0.4,agB(tag)))*(1-Math.min(0.3,(E.mod('spy')||0)))));
E.opBusy=tag=>((S&&S.intel&&S.intel.ops)||[]).find(o=>o.tag===tag);
const op0=E.op;
E.op=function(k,tag){ st(); const O=D.OPS[k], c=S.C[tag], I=S.intel; if(!O||!c) return 'نامعتبر'; const n=I.nets[tag];
  if(!n||n.lv<O.net) return 'شبکهٔ سطح '+fa(O.net)+' در '+E.name(tag)+' لازم است';
  if(E.opBusy(tag)) return 'یک عملیات در '+E.name(tag)+' در جریان است';
  if(S.pp<O.pp||S.cash<O.cost) return 'قدرت سیاسی ('+fa(O.pp)+') یا خزانه کافی نیست';
  S.pp-=O.pp; S.cash-=O.cost; const d=E.opDays(k,tag); (I.ops=I.ops||[]).push({k,tag,t:d,t0:d});
  log('عملیات «'+O.n+'» در '+E.name(tag)+' آغاز شد؛ حدود '+fa(d)+' روز طول می‌کشد'); return null; };
E.hooks.day.push(()=>{ st(); const I=S.intel; if(!I||!I.ops||!I.ops.length) return;
  I.ops.slice().forEach(o=>{ if(--o.t>0) return; I.ops.splice(I.ops.indexOf(o),1); const O=D.OPS[o.k];
    S.pp+=O.pp; S.cash+=O.cost; const r=op0(o.k,o.tag); // اثر و خطر لو رفتن در پایان عملیات
    if(typeof r==='string'){ S.pp-=0; log('عملیات «'+O.n+'» در '+E.name(o.tag)+' انجام نشد: '+r); } }); });
// مأموران با گذر زمان کارکشته‌تر می‌شوند (هر ۶ ماه یک درجه، تا ۶)
E.hooks.month.push(()=>{ st(); (S.intel&&S.intel.ag||[]).forEach(a=>{ a.d=(a.d||0)+30; if(a.d>=180 && a.sk<6){ a.d=0; a.sk++; log('مأمور «'+a.n+'» کارکشته‌تر شد؛ مهارت '+fa(a.sk)); } }); });
// زمان تقریبی رسیدن شبکه به سطح بعد
E.netEta=tag=>{ st(); const n=S.intel.nets[tag], c=S.C[tag]; if(!n||!c||n.lv>=5) return 0; const g=20*(1+S.intel.lv*0.15)*(1+(E.mod('netSp')||0))*(1+((S.intel.ag||[]).reduce((s2,a)=>s2+(a.tag===tag?a.sk*0.05:0),0))*3)/(1+c.pow/60);
  return Math.ceil((100-n.p)/Math.max(1,g))*30; };

})();

/* ───── ۶. استان‌بندی هر دوره: ۲۳ استان در ۱۳۵۷، ۳۰ در ۱۳۸۴، ۳۱ در ۱۴۰۱ ─────
   استان‌های امروزی که در آن سال بخشی از استانی بزرگ‌تر بودند، زیر نام همان استان می‌آیند (نام شهر مرکزشان در پرانتز). */
(function(){ const E=window.ENG, REG=E.REG;
const PG={e57:{'آذربایجان شرقی':{'آذربایجان شرقی':'تبریز','اردبیل':'اردبیل'}, 'مازندران':{'مازندران':'ساری','گلستان':'گرگان'},
    'خراسان':{'خراسان رضوی':'مشهد','خراسان شمالی':'بجنورد','خراسان جنوبی':'بیرجند'}, 'مرکزی':{'تهران':'تهران','البرز':'کرج','قم':'قم','مرکزی':'اراک','قزوین':'قزوین'}},
  e84:{'تهران':{'تهران':'تهران','البرز':'کرج'}}};
const RN={e57:{'کرمانشاه':'کرمانشاهان'}};
REG.forEach(r=>{ if(r.n0==null) r.n0=r.n; });
const idx={}; REG.forEach((r,i)=>{ if(r.o0==='IRN') idx[r.n0]=i; });
E.provGroups=function(era){ REG.forEach(r=>{ if(r.o0!=='IRN') return; r.n=r.n0; r.lab=null; r.grp=null; });
  const G=PG[era]||{}, ren=RN[era]||{}; let gi=0;
  for(const g in G){ const parts=G[g]; const names=Object.keys(parts); const prim=names[0]; gi++;
    names.forEach((nm,k)=>{ const i=idx[nm]; if(i==null) return; const r=REG[i]; r.grp=gi; r.n= parts[nm]===g? g : g+' ('+parts[nm]+')'; r.lab= k===0? g : ''; }); }
  for(const nm in ren){ const i=idx[nm]; if(i!=null){ REG[i].n=ren[nm]; } }
  const cnt=new Set(REG.filter(r=>r.o0==='IRN').map(r=>r.grp?('g'+r.grp):r.n0)).size; E.provCount=cnt;
  if(window.UI && window.UI.rebuildProvBorders) window.UI.rebuildProvBorders(); return cnt; };
E.hooks.newGame.push(s=>E.provGroups(s.era==='free'?'e01':s.era));
E.hooks.load.push(s=>E.provGroups(s.era==='free'?'e01':s.era));
})();

/* ───── بخش نمایش ───── */
(function(){ const E=window.ENG, D=window.GD, U=window.UI, fa=E.fa, REG=E.REG, SEA=D.SEA; const S=()=>U.getS();
const ez=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;

// برگهٔ پایگاه آمریکا
function shBase(id){ const s=S(), b=E.BASES[id], I=E.baseInfo(id); const lv=Math.min(3,1+Math.floor((E.jdate()[0]-b.a)/6));
  let h='<div class="card"><div class="row"><b>'+b.n+'</b><span>'+E.name(b.t)+'</span></div><div class="mut">'+(k=>k.n+' آمریکا'+(k.ad?' با آتشبار پاتریوت':''))(E.baseKind(b))+' · سطح '+fa(lv)+(I.off?' · <b>از کار افتاده؛ '+fa(s.baseOff[id]-s.day)+' روز دیگر</b>':'')+'</div>';
  h+=U.bar(I.hp,'#e0433a')+'<div class="mut">استحکام پایگاه '+fa(Math.round(I.hp))+' از ۱۰۰؛ با رسیدن به صفر به‌کلی نابود می‌شود.</div>';
  const no=!I.hostile, why='<b>'+E.baseWhy(id)+'.</b>'; if(no) h+='<div class="lockn">🔒 '+why+'</div>';
  h+='<div class="actc">'+U.btn('usb:msl:'+id,'🚀 حملهٔ موشکی (تا ۲۰ موشک · ۳۰ قدرت)','danger',no||!I.msl)+'<div class="ad">'+(I.msl?'موشک‌های بالستیک به باند، آشیانه‌ها و انبارهای پایگاه شلیک می‌شوند. پدافند آمریکا حدود نیمی را می‌زند.':'پایگاه بیرون از برد موشک‌هاست یا کمتر از ۶ موشک داری.')+'</div></div>';
  h+='<div class="actc">'+U.btn('usb:air:'+id,'✈ حملهٔ هوایی ('+fa(I.sq.length)+' اسکادران · ۳۰ قدرت)','danger',no||!I.sq.length)+'<div class="ad">'+(I.sq.length?'جنگنده‌ها پایگاه را بمباران می‌کنند؛ بخشی از آن‌ها ممکن است آسیب ببینند.':'هیچ اسکادرانی در برد این پایگاه نیست.')+'</div></div>';
  { const de=E.drErr(b.r,1), dn=E.drNow(); h+='<div class="actc">'+U.btn('usb:dr:'+id,'<img class="ic" src="ic/shahed.webp" alt=""> پهپاد انتحاری ('+fa(dn)+' فروند · ۱ قدرت)','danger',no||!!de)+'<div class="ad">'+(de?de+'.':'ارزان و پرشمار؛ بیشترشان رهگیری می‌شوند ولی پدافند پایگاه را خسته می‌کنند.')+'</div></div>'; }
  h+='<div class="actc">'+U.btn('usb:sf:'+id,'🪂 تصرف با نیروی ویژه ('+fa(I.sf.length)+' تیپ تکاور · ۲۵ قدرت)','danger',!I.sf.length||!I.hostile)+'<div class="ad">'+(!I.sf.length?'یک تیپ تکاور و هوابرد را به همان منطقه یا منطقهٔ کنار پایگاه ببر.':no?E.baseWhy(id)+'.':'هرچه پایگاه آسیب‌دیده‌تر باشد، شانس تصرف بیشتر است. غنیمت: سلاح، کامیون، بالگرد و موشک.')+'</div></div>';
  h+='<div class="mut">حمله به پایگاه آمریکا تنش با آمریکا را بسیار بالا می‌برد، رابطه با '+E.name(b.t)+' و غرب را خراب می‌کند و ممکن است آمریکا فوراً حملهٔ تلافی‌جویانه کند. پایگاه آسیب‌دیده چند ماه از کار می‌افتد.</div></div>';
  return ['پایگاه آمریکایی «'+b.n+'»', h]; }
U.openBase=id=>U.openSheet('usb', ()=>shBase(id));
// برگهٔ حمله به ناوگان دشمن
function shFleet(k){ const I=E.fleetInfo(k); if(!I) return ['ناوگان','<div class="card mut">این ناوگان دیگر در دریا نیست.</div>']; const f=I.f;
  let h='<div class="card"><div class="row"><b>'+f.n+'</b><span>'+E.name(f.t)+' · '+SEA.n[f.z]+'</span></div>'+U.bar(I.hp/Math.max(1,f.sz*100)*100,'#e0433a')+'<div class="mut">توان باقی‌مانده '+fa(Math.round(I.hp))+' · پدافند '+fa(Math.round(E.fleetAD(f)*100))+'٪</div>';
  h+='<div class="actc">'+U.btn('flt:msl:'+k,'🚀 موشک ضدکشتی (۱۲ موشک · ۱۵ قدرت)','danger',!I.msl)+'<div class="ad">'+(I.msl?'موشک‌های ضدکشتی از پایگاه‌های ساحلی شلیک می‌شوند؛ پدافند ناوها بخشی را می‌زند.':!I.ship?'اول پژوهش موشک ضدکشتی یا نیروی دریایی ساحلی لازم است.':'ناوگان بیرون از برد موشک‌هاست یا کمتر از ۶ موشک داری.')+'</div></div>';
  h+='<div class="actc">'+U.btn('flt:air:'+k,'✈ حملهٔ هوایی ('+fa(I.sq.length)+' اسکادران · ۱۵ قدرت)','danger',!I.sq.length)+'<div class="ad">'+(I.sq.length?'جنگنده‌ها ناوها را هدف می‌گیرند؛ پدافند ناوگان ممکن است چند فروند را بزند.':'هیچ اسکادرانی در برد ۱۵۰۰ کیلومتری این ناوگان نیست.')+'</div></div>';
  { const de=E.drFleetIn(f)?E.drErr(null,1):'ناوگان بیرون از برد پهپادهاست'; h+='<div class="actc">'+U.btn('flt:dr:'+k,'<img class="ic" src="ic/shahed.webp" alt=""> پهپاد انتحاری ('+fa(E.drNow())+' فروند · ۱ قدرت)','danger',!!de)+'<div class="ad">'+(de?de+'.':'دستهٔ پهپاد از ساحل به سوی ناوها پرواز می‌کند.')+'</div></div>'; }
  h+='<div class="actc">'+U.btn('flt:nav:'+k,'⚓ نبرد دریایی ('+fa(I.nv.length)+' ناوگروه · ۱۵ قدرت)','danger',!I.nv.length)+'<div class="ad">'+(I.nv.length?'ناوگروه‌های تو در همین دریا یا دریای کنارش درگیر می‌شوند و خودشان هم آسیب می‌بینند.':'ناوگروهی در همین دریا یا دریای کنارش نداری؛ از برگهٔ نظامی آن‌ها را به این دریا بفرست.')+'</div></div>';
  h+='<div class="mut">ناوگان دشمن تا وقتی نزدیک سواحل ایران است، به بندرها، پایگاه‌ها و ناوگروه‌های تو حمله می‌کند.</div></div>';
  return ['حمله به '+f.n, h]; }
U.openFleet=k=>U.openSheet('flt', ()=>shFleet(k));
U.acts.flt=p=>{ const r=E.strikeFleet(+p[2],p[1]); if(typeof r==='string') return r;
  U.toast(r.sunk? 'ناوگان دشمن نابود شد' : fa(r.hit)+' اصابت به ناوگان دشمن'+(r.lost?' · '+fa(r.lost)+' اسکادران از دست رفت':'')); U.topbar(); U.setDirty(); if(r.sunk){ U.closeSheet(); return true; } };
U.acts.usb=p=>{ if(p[1]==='sf'){ const r=E.raidBase(+p[2]); if(typeof r==='string') return r; U.toast(r.ok?'پایگاه تصرف شد و غنیمت به انبار آمد':'یورش تکاوران شکست خورد'); U.closeSheet(); U.topbar(); U.setDirty(); return true; }
  const r=E.strikeBase(+p[2],p[1]); if(typeof r==='string') return r;
  U.toast((p[1]==='dr'?'پهپادها به پایگاه رسیدند':p[1]==='msl'?fa(r.hit)+' از '+fa(r.n)+' موشک به هدف خورد':'بمباران انجام شد')+(r.killed?'؛ پایگاه به‌کلی نابود شد':r.dmg?'؛ پایگاه از کار افتاد':'')+(r.lost?' · '+fa(r.lost)+' اسکادران از دست رفت':''));
  if(U.fxStrike && p[1]==='air'){ const b=E.BASES[+p[2]]; U.fxStrike('air', b.r, []); }
  U.closeSheet(); U.topbar(); U.setDirty(); return true; };

// کارت تنگهٔ هرمز در برگهٔ نظامی
U.acts.hzc=()=>{ const e=E.closeHormuz(); if(!e) U.toast('تنگهٔ هرمز بسته شد'); return e; };
U.acts.hzl=()=>{ const e=E.limitHormuz(); if(!e) U.toast('نفت دشمن در تنگه محدود شد'); return e; };
U.acts.hzu=()=>{ const e=E.freeHormuz(); if(!e) U.toast('محدودیت نفت برداشته شد'); return e; };
U.acts.hzo=()=>{ const e=E.openHormuz(); if(!e) U.toast('تنگهٔ هرمز باز شد'); return e; };
const om=U.sheets.mil; if(om) U.sheets.mil=function(){ const r=om(); const s=S(); if(!s) return r; const cl=E.hormuzClosed();
  const can=E.hzCan(); const px=s.stat&&s.stat.px? s.stat.px : 0;
  const war=E.hzWar(), lim=s.hzLim, le=E.hzLimCan(), T=war?E.hzTargets():[], cf=fa(E.hzCost('full')), nm=T.slice(0,5).map(E.name).join('، ')+(T.length>5?' و…':'');
  const act=(a,t,c,d,x)=>'<div class="actc">'+U.btn(a,t,c,d)+'<div class="ad">'+x+'</div></div>';
  const card='<div class="card"><div class="row"><b>تنگهٔ هرمز</b><span>'+(cl?'<b style="color:#ff8a6a">بسته</b>':lim?'<b style="color:#ffc857">محدود برای دشمن</b>':'باز')+' · نفت '+fa(Math.round(px))+' دلار</span></div>'+
    (cl? act('hzo','بازگشایی تنگه','',false,'کشتیرانی از سر گرفته می‌شود، صادرات نفت برمی‌گردد و تنش با آمریکا و همسایه‌های جنوبی کمتر می‌شود.')
       : (war? (lim? act('hzu','برداشتن محدودیت نفت','',false,'نفت '+nm+' هر هفته کمتر می‌شود و توان جنگی‌شان افت می‌کند. با پایان جنگ خودش برداشته می‌شود.')
                  : act('hzl','محدود کردن نفت دشمن ('+fa(10)+' قدرت)','danger',!!le,(le?le+'. ':'')+'نفتکش‌های کشورهای در جنگ یا متخاصم رد نمی‌شوند'+(nm?': '+nm:'')+'. اقتصاد و توان جنگی‌شان هفته‌به‌هفته افت می‌کند، نفت حدود ۲۰٪ گران می‌شود و صادرات خود ایران ادامه دارد.')) : '')
         + act('hzc','بستن کامل تنگه ('+cf+' قدرت)','danger',!!can,(can?can+'. ':'')+(war?'در جنگ هزینهٔ سیاسی کم است و با پایان جنگ تنگه باز می‌شود. ':'در زمان صلح جهان این کار را نمی‌پذیرد و هزینهٔ سیاسی‌اش سنگین است؛ هنگام جنگ '+fa(25)+' قدرت می‌برد. ')+'قیمت نفت در چند هفته تا حدود دو برابر بالا می‌رود، ولی صادرات خود ایران هم نزدیک نصف می‌شود. رابطه با کشورهای خلیج فارس، غرب و خریداران آسیایی افت می‌کند و احتمال حملهٔ آمریکا زیاد است.'))+'</div>';
  const h=r[1], i=h.indexOf('<div class="seg'); if(i>=0){ const j=h.indexOf('</div>',i)+6; return [r[0], h.slice(0,j)+card+h.slice(j)]; }
  return [r[0], h+card]; };

// انیمیشن ناوگان‌ها در نقشهٔ نظامی
const a0=U.anim; U.anim=()=>{ if(a0()) return true; const s=S(); return !!(s && U.getMode()===3 && s.wf && s.wf.length); };
U.drawHooks.push(function(c){ const s=S(); if(!s) return; const mode=U.getMode(), t=performance.now(), z=U.cam.z;
  // نشان «در حال ساخت» بالای استان
  if(mode===1||mode===3){ c.save(); c.textAlign='center'; c.textBaseline='middle';
    s.R.forEach((x,i)=>{ if(!x.q||!x.q.length||x.c!==s.me) return; const r=REG[i]; let [sx,sy]=U.toS(r.lx,r.ly); { const q=U.sitePos&&U.sitePos('q'+i+'_0'), f=q?U.ss(8.2,9.8,z):0; if(f){ const [a,b]=U.toS(q[0],q[1]); sx+=(a-sx)*f; sy+=(b-Math.max(4,q[2]*z*.35)-sy)*f; } } if(sx<-60||sy<-60||sx>innerWidth+60||sy>innerHeight+60) return;
      if(z<1.2 && !(r.o0==='IRN')) return; const q=x.q[0]; const B=D.B[q.k]; const t0=q.t0||Math.max(q.t,(q.k==='inf'?(D.INFRA&&D.INFRA.t):(B&&B.t))||q.t); const pr=1-q.t/Math.max(1,t0);
      const y=sy-24, rr=10; c.fillStyle='rgba(20,18,8,.92)'; c.beginPath(); c.arc(sx,y,rr,0,7); c.fill();
      c.strokeStyle='rgba(255,255,255,.18)'; c.lineWidth=2.4; c.beginPath(); c.arc(sx,y,rr,0,7); c.stroke();
      c.strokeStyle='#ffc934'; c.beginPath(); c.arc(sx,y,rr,-Math.PI/2,-Math.PI/2+pr*Math.PI*2); c.stroke();
      c.strokeStyle='#ffc934'; c.lineWidth=1.6; c.lineCap='round'; c.beginPath(); c.moveTo(sx-3,y+6); c.lineTo(sx-3,y-5); c.moveTo(sx-6,y-4.5); c.lineTo(sx+6,y-4.5); c.moveTo(sx-3,y-1); c.lineTo(sx+1,y-4.5); c.moveTo(sx+4,y-4.5); c.lineTo(sx+4,y+1); c.moveTo(sx-6,y+6); c.lineTo(sx+1,y+6); c.stroke(); c.fillStyle='#ffc934'; c.fillRect(sx+2.5,y+1,3,2.6); if(x.q.length>1){ c.font='700 9px Vazirmatn, Tahoma'; c.fillStyle='#ffc934'; c.fillText('+'+fa(x.q.length-1),sx+rr+6,y-6); } });
    c.restore(); }
  // ناوگان کشورهای بزرگ
  if(mode!==3 || !s.wf || !SEA) return; c.save(); c.textAlign='center'; c.textBaseline='middle';
  E.worldFleets().forEach((f,k)=>{ if(E.seaSee && !E.seaSee(f.to!=null&&f.lg<f.lt/2?f.to:f.z) && s.C[f.t].st!=='ally') return;
    const [wx,wy,ang]=U.wfPos?U.wfPos(f,k):SEA.lab[f.z], pq=U.m3&&U.m3.plate&&U.m3.plate({key:'wf|'+f.t+'|'+f.n}), nr=pq?U.ss(6,7.4,z):0; let [sx0,sy0]=U.toS(wx,wy); if(nr){ sx0+=(pq[0]-sx0)*nr; sy0+=(pq[1]+4-sy0)*nr; } if(sx0<-40||sy0<-40||sx0>innerWidth+40||sy0>innerHeight+40) return; if(U.free) [sx0,sy0]=U.free('wf|'+f.t+'|'+f.n,sx0,sy0,1);
    const bob=Math.sin(t/420+k)*1.6, sx=sx0, sy=sy0+bob; const ally=s.C[f.t].st==='ally', hos=E.enemy(f.t); const col=hos?'#e0433a':ally?'#2f7fe0':(U.tagColor?U.tagColor(f.t):'#8a8f98');
    if(hos){ c.globalAlpha=0.35+0.25*Math.sin(t/260); c.strokeStyle='#ff5a46'; c.lineWidth=2; c.beginPath(); c.arc(sx,sy,19,0,7); c.stroke(); c.globalAlpha=1; }
    // ردّ موج پشت کشتی
    if(f.to!=null&&nr<1){ const dx=Math.cos(ang), dy=Math.sin(ang); for(let w=1;w<=4;w++){ const ph=((t/300)+w*0.25)%1; c.globalAlpha=0.45*(1-ph)*(1-nr); c.strokeStyle='#cfe8ff'; c.lineWidth=1.2;
      c.beginPath(); const bx=sx-dx*(10+ph*18), by=sy-dy*(10+ph*18); c.moveTo(bx-dy*(3+ph*6),by+dx*(3+ph*6)); c.lineTo(sx-dx*8,sy-dy*8); c.lineTo(bx+dy*(3+ph*6),by-dx*(3+ph*6)); c.stroke(); } c.globalAlpha=1; }
    /* نزدیک که می‌شویم خود کشتی دیده می‌شود و نشان به پلاک کوچک زیر آن تبدیل می‌شود */
    const known=!E.seaCnt||E.seaCnt(f.z)||ally; U.plate(c,'nv','nv',sx,sy,31-5*nr,{tint:U.tintOf(hos?'#e0433a':ally?'#2f7fe0':'x'),col,n:known?(f.sz>1?fa(f.sz):null):'؟'});
    U.extraTaps.push({x:sx,y:sy,msg:f.n+' · '+E.name(f.t)+(known?' · '+fa(f.sz)+' ناوگروه':'')+' · '+SEA.n[f.z], fn: hos? ()=>U.openFleet(k) : null}); });
  c.restore(); });
})();

/* ───── ۸. بندرهای جاافتاده (۱.۲) ───── */
(function(){ const D=window.GD; if(!D.SEA||!D.SEA.port) return;
  const add={879:[29,25], 426:[8], 16:[11], 303:[13], 17:[11], 130:[15], 1:[40], 503:[41]};
  for(const i in add) if(!(D.SEA.port[i]||[]).length) D.SEA.port[i]=add[i]; })();

/* ───── ۹. دشمنی همیشگی آمریکا و اسرائیل (۱.۲) ─────
   آمریکا و اسرائیل در همهٔ دوره‌ها دنبال ضربه زدن به ایران‌اند؛ مگر حکومتی وابسته به آمریکا روی کار بیاید.
   در آن صورت دشمنی می‌خوابد، ولی ایران استقلالش را می‌بازد: سهم نفت به آمریکا می‌رود، جنگ با متحدان آمریکا،
   برنامهٔ هسته‌ای و پایگاه موشکی بسته می‌شود و حامیان نظام آب می‌روند. */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG; const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c)=>_.log(t,c||'int'); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const US_FRIENDS=['ISR','SAU','ARE','KWT','QAT','BHR','JOR','GBR','FRA','DEU','TUR','EGY'];
E.isClient=()=>{ st(); return !!(S.regime && ['sec','cmon'].includes(S.regime) && S.C.USA && !S.C.USA.dead && S.C.USA.rel>=40); };
const decW0=E.declareWar; E.declareWar=function(a,b,cb){ st(); if(a===S.me && E.isClient && E.isClient() && (b==='USA'||US_FRIENDS.includes(b))){ log('آمریکا اجازهٔ جنگ با '+E.name(b)+' را نداد','int'); alert('دولت وابسته','حکومت وابسته به آمریکا نمی‌تواند با آمریکا و متحدانش بجنگد.'); return; } return decW0(a,b,cb); };
const canB0=E.canBuild; E.canBuild=function(i,k){ st(); if(k==='msl' && E.isClient()) return 'آمریکا ساخت پایگاه موشکی را ممنوع کرده است'; return canB0(i,k); };
const canS0=E.canStart; E.canStart=function(id){ st(); const T=E.TECH[id]; if(T && T.t==='nuc' && E.isClient()) return 'آمریکا برنامهٔ هسته‌ای را متوقف کرده است'; return canS0(id); };
const HOSTILE=[
 {k:'sab', n:'خرابکاری', f(){ const c=[]; S.R.forEach((x,i)=>{ if(x.c===S.me && x.o===S.me) x.eb.concat(x.mb).forEach(b=>{ if(['milf','uni','msl','ad','ref'].includes(b)) c.push([i,b]); }); }); if(!c.length) return null;
   const [i,b]=c[Math.floor(rnd()*c.length)], x=S.R[i]; const mil=D.B[b].k==='mil', arr=mil?x.mb:x.eb; const dm=E.damageB? E.damageB(i,mil?'m':'e',arr.indexOf(b),45+rnd()*45) : 0; return 'انفجار مشکوک به '+D.B[b].n+' '+REG[i].n+' '+E.fa(Math.round(dm))+'٪ آسیب زد'; }},
 {k:'ass', n:'ترور', f(){ const r=S.rs[Math.floor(rnd()*S.rs.length)]; if(!r) return null; S.rprog[r.id]=(S.rprog[r.id]||0)*0.7; S.satAdj-=0.5; return 'یک دانشمند ترور شد؛ پژوهش «'+E.TECH[r.id].n+'» عقب افتاد'; }},
 {k:'cyb', n:'حملهٔ سایبری', f(){ for(const k in (S.leff||{})) S.leff[k]=Math.min(S.leff[k],0.35); S.cash-=Math.abs(S.stat&&S.stat.inc||0)*6; return 'حملهٔ سایبری زیرساخت صنعتی و بانکی را مختل کرد'; }},
 {k:'unr', n:'تحریک ناآرامی', f(){ const c=S.R.map((x,i)=>i).filter(i=>S.R[i].c===S.me && S.R[i].o===S.me); if(!c.length) return null; const i=c[Math.floor(rnd()*c.length)]; S.R[i].un=clamp(S.R[i].un+20,0,100); return 'شبکه‌های وابسته به بیگانه در '+REG[i].n+' ناآرامی به راه انداختند'; }},
 {k:'air', n:'حملهٔ هوایی', f(){ const t=rnd()<0.6?'ISR':'USA'; if(!S.C[t]||S.C[t].st==='war'||!S.R.some(x=>x.c===t)) return null; E.applyFx('airWar:'+t+':'+(15+Math.floor(rnd()*15))); return E.name(t)+' به تأسیسات ایران حملهٔ هوایی کرد'; }}
];
E.hooks.month.push(()=>{ st(); if(!S.C.USA) return;
  const cl=E.isClient();
  if(cl){ // بهای وابستگی
    if(!S.clientSince){ S.clientSince=S.day; ['USA','ISR'].forEach(t=>{ const c=S.C[t]; if(c&&c.st==='war') E.endWar(t,'white',true); });
      log('حکومت وابسته روی کار آمد؛ آمریکا دست از دشمنی کشید، اما استقلال ایران از دست رفت','int'); alert('دولت وابسته','آمریکا دیگر به ایران حمله نمی‌کند، اما بخشی از درآمد نفت را برمی‌دارد و ارتش و دیپلماسی ایران را محدود می‌کند.'); }
    const take=Math.max(0,(S.stat&&S.stat.oilInc||0)*30*0.35); S.cash-=take; S.cTaken=(S.cTaken||0)+take;
    S.supAdj-=0.6; S.pp=Math.max(0,S.pp-4); S.usT=Math.min(S.usT,30); _.relSpec({east:-2, shia:-2});
    for(const t of ['USA','ISR']) if(S.C[t]) S.C[t].rel=Math.max(S.C[t].rel,20);
    return; }
  if(S.clientSince){ S.clientSince=0; log('ایران از وابستگی به آمریکا بیرون آمد؛ دشمنی آمریکا و اسرائیل دوباره آغاز شد','int'); }
  // دشمنی پایدار
  for(const t of ['USA','ISR']){ const c=S.C[t]; if(c && !c.dead) c.rel=Math.min(c.rel,-50); }
  S.usT=Math.max(S.usT||0,58);
  if(!S.R.some(x=>x.c==='ISR'||x.c==='USA')) return;
  S.hostNext=S.hostNext||S.day+45+Math.floor(rnd()*60); if(S.day<S.hostNext) return;
  S.hostNext=S.day+50+Math.floor(rnd()*70);
  const w=HOSTILE.filter(h=>(h.k!=='cyb'||E.gYear()>=2005) && (h.k!=='air' || (!(S.hzCalm>S.day) && (S.usT>=75 || rnd()<0.2))));
  const h=w[Math.floor(rnd()*w.length)];
  const def=Math.min(0.7,(E.mod('counter')||0)+((S.intel&&S.intel.lv)||0)*0.05);
  if(rnd()<def){ log('ضداطلاعات ایران یک '+h.n+' دشمن را خنثی کرد','int'); return; }
  const m=h.f(); if(m){ log(m,'int'); alert(h.n+' دشمن', m); }
});
})();

/* ───── ۱۰. اقتصاد زندهٔ کشورهای دیگر و رویدادهای تصادفی آن‌ها (۱.۲) ─────
   هر کشور خزانه و بودجهٔ محدود دارد و آن را میان توسعهٔ اقتصاد، ارتش و لجستیک تقسیم می‌کند.
   اقتصاد با سرمایه‌گذاری و ثبات رشد می‌کند؛ ارتش فقط تا جایی که خزانه اجازه دهد بازسازی و بزرگ می‌شود.
   زمین از دست‌رفته، درآمد را هم کم می‌کند. کشورها گرفتار زلزله، رکود، کودتا، اعتراض و رونق هم می‌شوند. */
(function(){
const E=window.ENG, D=window.GD, _=E._; const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c)=>_.log(t,c||'int'); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const live=t=>t!==S.me && t!=='REB' && t!=='ISIS' && S.C[t] && !S.C[t].dead;
function init(){ const n={}; S.R.forEach(x=>{ n[x.c]=(n[x.c]||0)+1; });
  for(const t in S.C){ const c=S.C[t]; if(c.tr!=null) continue; c.tr=c.gdp*0.04; c.gdp0=c.gdp0||c.gdp; c.pb=c.pow0; c.lg=clamp(Math.round(Math.log10(c.gdp+1)),1,5); c.nR=n[t]||0; c.gr=0.02; } }
E.ctyEco=t=>{ st(); const c=S.C[t]; if(!c||c.tr==null) return null; return {gdp:c.gdp, tr:c.tr, gr:c.gr, lg:c.lg, sh:shares(c)}; };
function shares(c){ if(c.st==='war'||c.war) return {e:0.25,m:0.55,l:0.2}; if((c.stab||60)<40) return {e:0.3,m:0.4,l:0.3}; return c.bloc==='W'? {e:0.5,m:0.3,l:0.2} : {e:0.45,m:0.35,l:0.2}; }
const EV=[
 {w:3, n:'زلزله', f:c=>{ c.gdp*=0.97; c.tr-=c.gdp*0.01; c.stab-=3; }, m:t=>'زلزلهٔ ویرانگر در '+E.name(t)},
 {w:3, n:'سیل', f:c=>{ c.gdp*=0.985; c.tr-=c.gdp*0.006; c.stab-=2; }, m:t=>'سیل گسترده در '+E.name(t)},
 {w:4, n:'رکود', f:c=>{ c.gdp*=0.96; c.stab-=4; c.gr-=0.01; }, m:t=>'رکود اقتصادی در '+E.name(t)},
 {w:3, n:'رونق', f:c=>{ c.gdp*=1.03; c.tr+=c.gdp*0.02; c.gr+=0.008; }, m:t=>'رونق اقتصادی در '+E.name(t)},
 {w:2, n:'کشف منابع', f:c=>{ c.gdp*=1.05; c.tr+=c.gdp*0.03; }, m:t=>'کشف ذخایر بزرگ نفت و گاز در '+E.name(t)},
 {w:3, n:'اعتراض', f:c=>{ c.stab-=10; c.gdp*=0.99; }, m:t=>'اعتراض‌های گسترده در '+E.name(t)},
 {w:1, n:'کودتا', f:c=>{ c.stab=Math.min(c.stab,40)-10; c.pow*=0.85; c.pow0*=0.95; c.rel=Math.round(c.rel*0.5); c.tr*=0.8; }, m:t=>'کودتای نظامی در '+E.name(t), big:1},
 {w:2, n:'همه‌گیری', f:c=>{ c.gdp*=0.97; c.stab-=3; }, m:t=>'همه‌گیری بیماری در '+E.name(t)},
 {w:3, n:'اصلاحات', f:c=>{ c.stab+=5; c.gr+=0.005; }, m:t=>'اصلاحات اقتصادی در '+E.name(t)},
 {w:2, n:'انتخابات', f:c=>{ c.rel=clamp(c.rel+Math.round((rnd()-0.5)*24),-100,100); c.stab+=2; }, m:t=>'دولت تازه در '+E.name(t)+' روی کار آمد'}
];
const EVW=EV.reduce((a,e)=>a+e.w,0);
function notable(t){ const c=S.C[t]; if(c.st==='war'||c.st==='ally'||c.st==='aligned'||c.gdp>1500) return true;
  return S.R.some((x,i)=>x.c===t && E.REG[i].nb.some(j=>S.R[j].c===S.me)); }
function month(){ st(); if(!S||!S.C) return; init();
  const n={}; S.R.forEach(x=>{ n[x.c]=(n[x.c]||0)+1; });
  for(const t in S.C){ if(!live(t)) continue; const c=S.C[t]; const nr=n[t]||0;
    if(!nr){ c.nR=0; continue; }
    if(c.nR && nr!==c.nR){ c.gdp*=Math.max(0.2,nr/c.nR); c.tr*=Math.max(0.2,nr/c.nR); } c.nR=nr; // زمین کمتر، درآمد کمتر
    const sh=shares(c), rev=c.gdp*0.22/12, stab=clamp(c.stab||60,0,100);
    // خزانه: پس‌انداز سهم توسعه منهای هزینهٔ جنگ و بازسازی
    let cost=0; if(c.st==='war'||c.war) cost+=c.gdp*0.004; if(c.pow<c.pow0) cost+=(c.pow0-c.pow)/Math.max(1,c.pow0)*rev*0.6;
    c.tr+=rev*0.1-cost; const broke=c.tr<0;
    if(c.tr>c.gdp*0.15){ const ex=c.tr-c.gdp*0.15; c.tr-=ex; c.gdp+=ex*0.25; } // مازاد خزانه به سرمایه‌گذاری می‌رود
    // رشد اقتصاد
    const tg=0.012+0.03*sh.e*(stab/80)-(c.st==='war'||c.war?0.03:0)-(broke?0.02:0); c.gr+=(tg-c.gr)*0.15;
    c.gdp=Math.min(Math.max(1,c.gdp0||c.gdp)*6, c.gdp*(1+c.gr/12));
    // ارتش: فقط با پول بزرگ می‌شود؛ ورشکسته نمی‌تواند ارتشش را نگه دارد
    c.pb=c.pb||c.pow0||1; if(!isFinite(c.pow0)) c.pow0=c.pb; if(!isFinite(c.gr)) c.gr=0.01; const tgt=Math.min(100, c.pb*Math.sqrt(Math.max(0.1,c.gdp)/Math.max(0.1,c.gdp0||c.gdp||1))*(0.75+sh.m*0.8));
    if(broke){ c.pow0=Math.max(1,c.pow0*0.985); c.stab=clamp(stab-1,0,100); }
    else c.pow0+= (tgt-c.pow0)*0.03;
    // لجستیک
    if(!broke) c.lg=Math.min(5, c.lg+sh.l*0.015); else c.lg=Math.max(1,c.lg-0.01);
    c.stab=clamp(stab+(stab<60?0.4:-0.1),0,100);
    // رویداد تصادفی
    if(rnd()<0.012){ let r=rnd()*EVW, e=EV[0]; for(const v of EV){ r-=v.w; if(r<=0){ e=v; break; } }
      e.f(c); c.stab=clamp(c.stab,0,100); c.gdp=Math.max((c.gdp0||1)*0.2,c.gdp);
      if(notable(t)){ log(e.m(t),'int'); if(e.big && S.R.some((x,i)=>x.c===t && E.REG[i].nb.some(j=>S.R[j].c===S.me))) alert('رویداد جهانی', e.m(t)); } }
  } }
E.hooks.month.push(month);
E.hooks.newGame.push(s=>{ S=s; init(); });
E.hooks.load.push(s=>{ S=s; init(); });
})();
