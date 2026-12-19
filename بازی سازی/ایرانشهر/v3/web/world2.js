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
  return {msl, sq, off:!!(S.baseOff&&S.baseOff[id]>S.day)}; };
E.strikeBase=function(id,k){ st(); const b=E.BASES[id], I=E.baseInfo(id);
  if(I.off) return 'این پایگاه فعلاً از کار افتاده است';
  if(S.pp<30) return 'قدرت سیاسی کافی نیست (۳۰)';
  let hit=0, n=0, lost=0;
  if(k==='msl'){ if(!I.msl) return 'پایگاه بیرون از برد موشک‌هاست یا موشک کافی نداری'; n=Math.min(S.msl,20); S.msl-=n; for(let q=0;q<n;q++) if(rnd()>0.55) hit++; }
  else { if(!I.sq.length) return 'هیچ اسکادرانی در برد این پایگاه نیست'; n=I.sq.length; I.sq.forEach(u=>{ if(rnd()>0.45) hit+=3; else { u.str-=30; u.org=Math.max(0,u.org-30); } });
    const before=S.U.length; S.U=S.U.filter(u=>u.str>3); lost=before-S.U.length; }
  S.pp-=30; const dmg=hit>=(k==='msl'?6:5);
  S.baseOff=S.baseOff||{}; if(dmg) S.baseOff[id]=S.day+90+hit*8;
  S.usT=clamp((S.usT||0)+30,0,100); _.relAdd('USA',-30); _.relAdd(b.t,-20); _.relSpec({west:-8});
  const us=S.C.USA; if(us && us.st==='war'){ us.pow=Math.max(1,us.pow-hit*0.04); us.air=Math.max(0,(us.air||0)-hit*0.02); }
  log('حمله به پایگاه آمریکایی «'+b.n+'» در '+E.name(b.t)+(dmg?'؛ پایگاه از کار افتاد':'؛ پایگاه آسیب کمی دید'),'mil');
  E.onFx&&E.onFx(k==='msl'?'msl':'bomb',{to:b.r, side:S.me, hit, n});
  // پاسخ آمریکا
  let resp=null; if(us && us.st!=='war' && !us.dead){ const pr=0.35+(dmg?0.3:0)+S.usT/400; if(rnd()<pr){ E.applyFx('airWar:USA:'+(dmg?45:25)); resp='آمریکا در پاسخ، حملهٔ هوایی به ایران را آغاز کرد.'; } }
  if(resp) alert('پاسخ آمریکا', resp);
  return {hit, n, dmg, lost}; };

/* ───── ۳. بستن تنگهٔ هرمز ───── */
const GULF=['SAU','ARE','QAT','KWT','BHR','OMN','IRQ'], BUY=['CHN','IND','JPN','KOR'];
const HRM=REG.findIndex(r=>r.o0==='IRN' && r.n==='هرمزگان');
E.hzReal=()=>{ st(); return !!(S.hzFull && E.hormuzClosed()); };
E.hzCan=function(){ st(); if(E.hormuzClosed()) return 'تنگه همین حالا بسته است';
  if(HRM>=0 && S.R[HRM].c!==S.me) return 'هرمزگان باید در دست تو باشد';
  const nav=S.U.some(u=>u.o===S.me && u.k==='nv'), msl=S.R.some(x=>x.c===S.me && x.mb.includes('msl')) || S.techs.ms3;
  if(!nav && !msl) return 'برای بستن تنگه ناوگروه یا موشک ضدکشتی لازم است';
  if(S.pp<80) return 'قدرت سیاسی کافی نیست (۸۰)'; return null; };
E.closeHormuz=function(){ const e=E.hzCan(); if(e) return e;
  S.pp-=80; S.hzUntil=S.day+99999; S.hzFull=1; S.hzDay=S.day;
  GULF.forEach(t=>_.relAdd(t,-25)); BUY.forEach(t=>_.relAdd(t,-10)); _.relSpec({west:-25}); S.usT=clamp((S.usT||0)+35,0,100);
  log('ایران تنگهٔ هرمز را بست؛ قیمت نفت جهش کرد و صادرات خلیج فارس متوقف شد','mil');
  alert('تنگهٔ هرمز بسته شد','قیمت جهانی نفت بالا رفت، ولی صادرات نفت خود ایران هم بیشترش متوقف می‌شود. کشورهای خلیج فارس، غرب و خریداران آسیایی ناراضی‌اند و احتمال حملهٔ آمریکا برای بازگشایی تنگه بالاست.');
  E.recalc(); return null; };
E.openHormuz=function(){ st(); if(!E.hormuzClosed()) return 'تنگه باز است'; const was=S.hzFull;
  S.hzUntil=0; S.hzFull=0; if(S.oilAct&&S.oilAct.k==='hormuz') S.oilAct.until=S.day;
  GULF.forEach(t=>_.relAdd(t,8)); S.usT=clamp((S.usT||0)-10,0,100);
  log('تنگهٔ هرمز بازگشایی شد'+(was?'':' و کشتیرانی از سر گرفته شد'),'mil'); E.recalc(); return null; };
// قیمت نفت هنگام بسته بودن تنگه
const op=E.oilPx; E.oilPx=function(yr){ const p=op(yr); return E.hzReal&&S&&S.hzFull&&E.hormuzClosed()? p*1.8 : p; };
E.hooks.week.push(()=>{ st(); if(!S.hzFull) return;
  if(!E.hormuzClosed() || (HRM>=0 && S.R[HRM].c!==S.me)){ S.hzFull=0; S.hzUntil=0; log('تنگهٔ هرمز دوباره باز شد','mil'); E.recalc(); return; }
  S.usT=clamp(S.usT+3,0,100); GULF.forEach(t=>_.relAdd(t,-2)); BUY.forEach(t=>_.relAdd(t,-1));
  const us=S.C.USA; if(us && us.st!=='war' && !us.dead && S.day-S.hzDay>14 && rnd()<0.2){
    E.applyFx('airWar:USA:40'); alert('آمریکا برای بازگشایی هرمز حمله کرد','نیروی دریایی و هوایی آمریکا به سواحل جنوب ایران حمله کرد تا تنگه را باز کند.'); } });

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
  S.wf.forEach(f=>{ const c=S.C[f.t]; if(!c||c.dead){ f.gone=1; return; }
    if(f.to!=null){ if(--f.lg<=0){ f.z=f.to; f.to=null; } return; }
    if(rnd()<0.12){ const nb=(SEA.adj[f.z]||[]).filter(z=>f.zs.includes(z) && !(E.straitShut&&E.straitShut(f.z,z))); if(nb.length){ f.to=nb[Math.floor(rnd()*nb.length)]; f.lt=f.lg=6+Math.floor(rnd()*7); } } });
  S.wf=S.wf.filter(f=>!f.gone);
  // آمریکا هنگام بسته بودن هرمز ناوگان پنجم را به نزدیک تنگه می‌برد
  if(E.hzReal()){ const f5=S.wf.find(f=>f.t==='USA'&&f.zs.includes(2)); if(f5 && f5.to==null && f5.z!==3){ f5.to=(SEA.adj[f5.z]||[]).includes(3)?3:(SEA.adj[f5.z]||[]).find(z=>f5.zs.includes(z)); if(f5.to==null) f5.to=undefined; else f5.lt=f5.lg=5; } } }
E.hooks.day.push(()=>{ st(); fleetDay(); });
E.hooks.newGame.push(s=>{ S=s; initFleets(); });
E.hooks.load&&E.hooks.load.push(s=>{ S=s; if(!s.wf) initFleets(); });
E.worldFleets=()=>{ st(); return (S.wf||[]).filter(f=>!E.enemy(f.t)); };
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
  let h='<div class="card"><div class="row"><b>'+b.n+'</b><span>'+E.name(b.t)+'</span></div><div class="mut">پایگاه نظامی آمریکا · سطح '+fa(lv)+(I.off?' · <b>از کار افتاده؛ '+fa(s.baseOff[id]-s.day)+' روز دیگر</b>':'')+'</div>';
  h+='<div class="actc">'+U.btn('usb:msl:'+id,'🚀 حملهٔ موشکی (تا ۲۰ موشک · ۳۰ قدرت)','danger',!I.msl||I.off)+'<div class="ad">'+(I.msl?'موشک‌های بالستیک به باند، آشیانه‌ها و انبارهای پایگاه شلیک می‌شوند. پدافند آمریکا حدود نیمی را می‌زند.':'پایگاه بیرون از برد موشک‌هاست یا کمتر از ۶ موشک داری.')+'</div></div>';
  h+='<div class="actc">'+U.btn('usb:air:'+id,'✈ حملهٔ هوایی ('+fa(I.sq.length)+' اسکادران · ۳۰ قدرت)','danger',!I.sq.length||I.off)+'<div class="ad">'+(I.sq.length?'جنگنده‌ها پایگاه را بمباران می‌کنند؛ بخشی از آن‌ها ممکن است آسیب ببینند.':'هیچ اسکادرانی در برد این پایگاه نیست.')+'</div></div>';
  h+='<div class="mut">حمله به پایگاه آمریکا تنش با آمریکا را بسیار بالا می‌برد، رابطه با '+E.name(b.t)+' و غرب را خراب می‌کند و ممکن است آمریکا فوراً حملهٔ تلافی‌جویانه کند. پایگاه آسیب‌دیده چند ماه از کار می‌افتد.</div></div>';
  return ['پایگاه آمریکایی «'+b.n+'»', h]; }
U.openBase=id=>U.openSheet('usb', ()=>shBase(id));
U.acts.usb=p=>{ const r=E.strikeBase(+p[2],p[1]); if(typeof r==='string') return r;
  U.toast((p[1]==='msl'?fa(r.hit)+' از '+fa(r.n)+' موشک به هدف خورد':'بمباران انجام شد')+(r.dmg?'؛ پایگاه از کار افتاد':'')+(r.lost?' · '+fa(r.lost)+' اسکادران از دست رفت':''));
  if(U.fxStrike && p[1]==='air'){ const b=E.BASES[+p[2]]; U.fxStrike('air', b.r, []); }
  U.closeSheet(); U.topbar(); U.setDirty(); return true; };

// کارت تنگهٔ هرمز در برگهٔ نظامی
U.acts.hzc=()=>{ const e=E.closeHormuz(); if(!e) U.toast('تنگهٔ هرمز بسته شد'); return e; };
U.acts.hzo=()=>{ const e=E.openHormuz(); if(!e) U.toast('تنگهٔ هرمز باز شد'); return e; };
const om=U.sheets.mil; if(om) U.sheets.mil=function(){ const r=om(); const s=S(); if(!s) return r; const cl=E.hormuzClosed();
  const can=E.hzCan(); const px=E.oilPx? E.oilPx(E.gyear()) : 0;
  const card='<div class="card"><div class="row"><b>تنگهٔ هرمز</b><span>'+(cl?'<b style="color:#ff8a6a">بسته</b>':'باز')+' · نفت '+fa(Math.round(px))+' دلار</span></div>'+
    (cl? '<div class="actc">'+U.btn('hzo','بازگشایی تنگه','')+'<div class="ad">کشتیرانی از سر گرفته می‌شود، صادرات نفت برمی‌گردد و تنش با آمریکا و همسایه‌های جنوبی کمتر می‌شود.</div></div>'
       : '<div class="actc">'+U.btn('hzc','بستن تنگهٔ هرمز (۸۰ قدرت)','danger',!!can)+'<div class="ad">'+(can?can+'. ':'')+'قیمت جهانی نفت حدود ۸۰٪ بالا می‌رود، ولی بیشتر صادرات نفت خود ایران هم متوقف می‌شود. رابطه با کشورهای خلیج فارس، غرب و خریداران آسیایی افت می‌کند، تنش با آمریکا تند بالا می‌رود و احتمال حملهٔ آمریکا برای بازگشایی تنگه زیاد است.</div></div>')+'</div>';
  const h=r[1], i=h.indexOf('<div class="seg'); if(i>=0){ const j=h.indexOf('</div>',i)+6; return [r[0], h.slice(0,j)+card+h.slice(j)]; }
  return [r[0], h+card]; };

// انیمیشن ناوگان‌ها در نقشهٔ نظامی
const a0=U.anim; U.anim=()=>{ if(a0()) return true; const s=S(); return !!(s && U.getMode()===3 && s.wf && s.wf.length); };
function fleetPos(f){ const L=SEA.lab, a=L[f.z]; if(f.to==null) return [a[0],a[1],0];
  const b=L[f.to]; let bx=b[0]; if(Math.abs(bx-a[0])>2000) bx+= bx<a[0]?4000:-4000;
  const t=Math.min(1,1-(Math.max(0,f.lg-(U.dayFrac?U.dayFrac():0)))/Math.max(1,f.lt)); const e=ez(Math.max(0,t));
  return [a[0]+(bx-a[0])*e, a[1]+(b[1]-a[1])*e, Math.atan2(b[1]-a[1],bx-a[0])]; }
U.drawHooks.push(function(c){ const s=S(); if(!s) return; const mode=U.getMode(), t=performance.now(), z=U.cam.z;
  // نشان «در حال ساخت» بالای استان
  if(mode===1||mode===3){ c.save(); c.textAlign='center'; c.textBaseline='middle';
    s.R.forEach((x,i)=>{ if(!x.q||!x.q.length||x.c!==s.me) return; const r=REG[i]; const [sx,sy]=U.toS(r.lx,r.ly); if(sx<-20||sy<-20||sx>innerWidth+20||sy>innerHeight+20) return;
      if(z<1.2 && !(r.o0==='IRN')) return; const q=x.q[0]; const B=D.B[q.k]; const t0=q.t0||Math.max(q.t,(q.k==='inf'?(D.INFRA&&D.INFRA.t):(B&&B.t))||q.t); const pr=1-q.t/Math.max(1,t0);
      const y=sy-24, rr=10; c.fillStyle='rgba(20,18,8,.92)'; c.beginPath(); c.arc(sx,y,rr,0,7); c.fill();
      c.strokeStyle='rgba(255,255,255,.18)'; c.lineWidth=2.4; c.beginPath(); c.arc(sx,y,rr,0,7); c.stroke();
      c.strokeStyle='#ffc934'; c.beginPath(); c.arc(sx,y,rr,-Math.PI/2,-Math.PI/2+pr*Math.PI*2); c.stroke();
      c.strokeStyle='#ffc934'; c.lineWidth=1.6; c.lineCap='round'; c.beginPath(); c.moveTo(sx-3,y+6); c.lineTo(sx-3,y-5); c.moveTo(sx-6,y-4.5); c.lineTo(sx+6,y-4.5); c.moveTo(sx-3,y-1); c.lineTo(sx+1,y-4.5); c.moveTo(sx+4,y-4.5); c.lineTo(sx+4,y+1); c.moveTo(sx-6,y+6); c.lineTo(sx+1,y+6); c.stroke(); c.fillStyle='#ffc934'; c.fillRect(sx+2.5,y+1,3,2.6); if(x.q.length>1){ c.font='700 9px Vazirmatn, Tahoma'; c.fillStyle='#ffc934'; c.fillText('+'+fa(x.q.length-1),sx+rr+6,y-6); } });
    c.restore(); }
  // ناوگان کشورهای بزرگ
  if(mode!==3 || !s.wf || !SEA) return; c.save(); c.textAlign='center'; c.textBaseline='middle';
  E.worldFleets().forEach((f,k)=>{ if(E.seaSee && !E.seaSee(f.to!=null&&f.lg<f.lt/2?f.to:f.z) && s.C[f.t].st!=='ally') return;
    let [wx,wy,ang]=fleetPos(f); if(U.seaAt && U.seaAt(wx,wy)<0){ const L=SEA.lab[f.to!=null&&f.lg<f.lt/2?f.to:f.z]; wx=L[0]; wy=L[1]; } const ox=((k%3)-1)*10, oy=10+((k>>1)%2)*8; const [sx0,sy0]=U.toS(U.seaAt&&U.seaAt(wx+ox,wy+oy)>=0?wx+ox:wx, U.seaAt&&U.seaAt(wx+ox,wy+oy)>=0?wy+oy:wy); if(sx0<-40||sy0<-40||sx0>innerWidth+40||sy0>innerHeight+40) return;
    const bob=Math.sin(t/420+k)*1.6, sx=sx0, sy=sy0+bob; const ally=s.C[f.t].st==='ally'; const col=ally?'#2f7fe0':(U.tagColor?U.tagColor(f.t):'#8a8f98');
    // ردّ موج پشت کشتی
    if(f.to!=null){ const dx=Math.cos(ang), dy=Math.sin(ang); for(let w=1;w<=4;w++){ const ph=((t/300)+w*0.25)%1; c.globalAlpha=0.45*(1-ph); c.strokeStyle='#cfe8ff'; c.lineWidth=1.2;
      c.beginPath(); const bx=sx-dx*(10+ph*18), by=sy-dy*(10+ph*18); c.moveTo(bx-dy*(3+ph*6),by+dx*(3+ph*6)); c.lineTo(sx-dx*8,sy-dy*8); c.lineTo(bx+dy*(3+ph*6),by-dx*(3+ph*6)); c.stroke(); } c.globalAlpha=1; }
    c.fillStyle='rgba(8,22,38,.9)'; c.beginPath(); c.arc(sx,sy,14,0,7); c.fill(); c.lineWidth=2; c.strokeStyle=col; c.stroke();
    if(U.drawIcon){ c.save(); c.translate(sx,sy); c.scale(0.9,0.9); U.drawIcon(c,'nv',0,0,col,false); c.restore(); }
    const known=!E.seaCnt||E.seaCnt(f.z)||ally; c.fillStyle=col; c.beginPath(); c.arc(sx+12,sy+10,7,0,7); c.fill(); c.font='700 9.5px Vazirmatn, Tahoma'; c.fillStyle='#fff'; c.fillText(known?fa(f.sz):'؟',sx+12,sy+10.5);
    U.extraTaps.push({x:sx,y:sy,msg:f.n+' · '+E.name(f.t)+(known?' · '+fa(f.sz)+' ناوگروه':'')+' · '+SEA.n[f.z]}); });
  c.restore(); });
})();
