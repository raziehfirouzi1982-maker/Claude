/* ایرانشهر — قلب بازی (۱.۴): خطر و راه نجات، باخت، هدف‌های هر دوره، پایان و کارنامه،
   تصمیم روز اول و پژواک آن، خدمات عمومی، بهای بدهی و چاپ پول، رقابت بر سر نفوذ.
   بعد از build3d.js بارگذاری شود. بدون DOM است و در Node هم اجرا می‌شود. */
(function(){
const E=window.ENG, D=window.GD, _=E._, REG=E.REG, fa=E.fa, IR=_.IRIDX; const clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S());
const log=(t,c,i)=>_.log(t,c||'pol',i); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const jn=()=>_.jnum(E.jdate()), jd=a=>_.jnum(a);
const mine=x=>x.c===S.me&&x.o===S.me;
const ownN=()=>S.R.reduce((a,x)=>a+(mine(x)?1:0),0);
const cnt=k=>S.R.reduce((a,x)=>a+(x.c===S.me?x.eb.concat(x.mb).filter(b=>b===k).length:0),0);
const wars=()=>Object.keys(S.C).filter(t=>S.C[t].st==='war'&&t!=='REB'&&t!=='ISIS');
const yearly=()=>Math.max(1,S.stat.spend*365);
const has=n=>{ const x=S.R[IR[n]]; return !!x&&x.c===S.me; };
const TEH=IR['تهران'];

/* ───────── ۱. اقتصاد: خدمات عمومی، بدهی، چاپ پول ─────────
   need هزینه‌ای است که کشور برای خدمات عادی لازم دارد و با جمعیت، فرسودگی و مطالبهٔ مردم بالا می‌رود.
   اگر بودجهٔ جاری از آن عقب بماند، رضایت می‌ریزد. */
const FLOOR=0.72;
E.svc=()=>{ st(); return S.need? S.baseSpend/S.need : 1; };
E.debtR=()=>{ st(); return S.cash<0? -S.cash/Math.max(1,(S.need||S.baseSpend)*365) : 0; };
D.MON_ACTS.cut.d='هزینهٔ دولت ۵٪ کم می‌شود، ولی خدمات عمومی عقب می‌ماند و رضایت پایین می‌آید. سالی یک بار؛ پایین‌تر از '+fa(FLOOR*100)+'٪ نیاز کشور ممکن نیست.';
D.MON_ACTS.up={n:'افزایش بودجهٔ خدمات عمومی', d:'هزینهٔ دولت ۵٪ بیشتر می‌شود و خدمات به نیاز مردم نزدیک‌تر؛ رضایت آرام‌آرام بالا می‌آید. هر سه ماه یک بار.', pp:10, days:90};
const mon0=E.monAct;
E.monAct=function(k){ st(); S.monT=S.monT||{};
  if(k==='cut'){ if((S.monT.cut||0)>S.day) return 'انضباط بودجه سالی یک بار ممکن است ('+fa(S.monT.cut-S.day)+' روز دیگر)';
    if(E.svc()*0.95<FLOOR) return 'بودجهٔ خدمات به کف رسیده؛ کمتر از این کشور نمی‌چرخد';
    const e=mon0(k); if(!e){ S.monT.cut=S.day+365; S.satAdj-=2; } return e; }
  if(k==='bond'){ if((S.monT.bond||0)>S.day) return 'بازار اوراق تازه خریده؛ '+fa(S.monT.bond-S.day)+' روز دیگر'; if(E.debtR()>0.4) return 'با این بدهی کسی اوراق دولت را نمی‌خرد'; const e=mon0(k); if(!e) S.monT.bond=S.day+90; return e; }
  if(k==='up'){ const e=mon0(k); if(!e){ S.baseSpend*=1.05; S.satAdj+=1; E.recalc(); } return e; }
  return mon0(k); };
// چاپ پول: پول امروز، تورم سه ماه بعد
function inflPush(v,days){ (S.inflQ=S.inflQ||[]).push({d:S.day+days,v}); }
const print0=E.printMoney;
E.printMoney=function(p){ st(); if((S.prT||0)>S.day) return 'چاپ تازه '+fa(S.prT-S.day)+' روز دیگر ممکن است'; const e=print0(p); if(e) return e;
  S.prT=S.day+30; S.rate*=1+p*0.6; S.satAdj-=p*25; inflPush(p*1.1,60); inflPush(p*0.9,150); return null; };
const fx0=E.fxExt;
E.fxExt=function(k,a,b,c){ st();
  if(k==='budget'){ if(a==='cut'&&E.svc()*0.92<FLOOR){ log('بودجه به کف خدمات رسیده بود؛ کاهش تازه ممکن نشد','eco'); return; } if(a==='print') { inflPush(0.05,60); inflPush(0.05,150); } }
  if(k==='rescue'){ E.rescue(a,true); return; }
  if(k==='first'){ firstPick(+a); return; }
  if(k==='echo'){ echoPick(+a,+b); return; }
  return fx0&&fx0(k,a,b,c); };
E.hooks.month.push(()=>{ st(); if(!S.need) S.need=S.baseSpend/Math.max(0.85,Math.min(1.1,E.svc()||1));
  const w=wars().some(t=>!S.C[t].noLand), sr=Math.max(0,S.stat.net/Math.max(1,S.stat.inc)), h=S.cash/yearly();
  // نیاز کشور: پایه، مطالبه از مازاد بودجه و از خزانهٔ انباشته
  const g=(w?0.0008:0.0022)+0.0045*sr+(h>0.35?Math.min(0.0045,(h-0.35)*0.004):0);
  S.need*=1+g; S.baseSpend*=1+g*0.45; // دستمزدها خودبه‌خود بالا می‌روند، ولی نه به اندازهٔ نیاز
  const r=E.svc(); S.xm.svc={sat:clamp((r-1)*62,-24,5)};
  if(r<0.88 && (S.svcLog||-999)<S.day-300){ S.svcLog=S.day; log('خدمات عمومی از نیاز کشور عقب مانده است ('+fa(r*100)+'٪)','eco'); alert('خدمات عمومی عقب افتاده','مدرسه و درمان و حقوق‌ها پول کم دارند و رضایت پایین می‌آید. در برگهٔ اقتصاد بودجهٔ خدمات را بیشتر کن.'); }
  // خزانهٔ انباشته نشت می‌کند
  if(h>0.7){ const lk=(S.cash-yearly()*0.7)*0.025; S.cash-=lk; if((S.lkLog||-999)<S.day-365){ S.lkLog=S.day; log('خزانهٔ انباشته و بی‌برنامه: بخشی از پول در رانت و هدررفت گم می‌شود','eco'); } }
  // بدهی: سود، تورم، نارضایتی
  const db=E.debtR(); if(S.cash<0){ S.cash*=1.012; }
  S.xm.debt={sat:-Math.min(16,db*22), unrest:Math.min(0.4,db*0.4)};
  if(db>0.12) S.inflX=(S.inflX||0)+Math.min(0.02,db*0.022);
  // انبارهٔ تورم: از چاپ پول و بدهی، با فروکش آهسته
  (S.inflQ||[]).forEach(q=>{ if(q.d<=S.day&&!q.x){ q.x=1; S.inflX=(S.inflX||0)+q.v; } }); if(S.inflQ) S.inflQ=S.inflQ.filter(q=>!q.x);
  S.inflX=(S.inflX||0)*(E.monMul()<1?0.92:0.955);
  // اعتبار پول ملی: بودجهٔ بی‌کسری و سیاست انقباضی، تورم پایه را ماه‌به‌ماه تا نصف کم می‌کند؛ کسری و چاپ پول خرابش می‌کند
  const cl=S.stat.net>=0&&S.cash>=0&&!((S.prT||-999)>S.day-330); S.disc=clamp((S.disc||0)+(cl?(E.monMul()<1?0.02:0.005):-0.02),0,0.5);
  S.infl=clamp(S.infl+S.inflX-S.eraInfl*S.disc,0.02,1.8);
  const hi=Math.max(0,S.infl-S.eraInfl-0.12); S.xm.hinf={sat:-Math.min(20,hi*26), tax:-Math.min(0.4,hi*0.45)}; if(S.inflX>0.04) S.rate*=1+S.inflX/12;
  if(S.infl>0.9&&(S.hiLog||-999)<S.day-365){ S.hiLog=S.day; alert('ابرتورم','پول ملی ارزشش را از دست می‌دهد؛ درآمد مالیات و رضایت مردم سقوط می‌کند. چاپ پول را قطع کن و نرخ بهره را بالا ببر.'); }
  E.recalc();
});

/* ───────── ۲. رقابت بر سر نفوذ ───────── */
const RIV={IRQ:['USA','SAU','TUR'],SYR:['TUR','USA','SAU'],LBN:['SAU','USA'],YEM:['SAU','ARE'],HTH:['SAU'],AFG:['PAK','USA'],PAK:['SAU','CHN'],AZE:['TUR','RUS'],ARM:['RUS','USA'],TKM:['TUR','RUS'],BHR:['SAU','USA'],KWT:['USA','SAU'],QAT:['USA','TUR'],OMN:['GBR','SAU'],ARE:['USA'],SAU:['USA'],TUR:['USA','RUS'],GEO:['USA','RUS'],TJK:['RUS','CHN'],UZB:['RUS','TUR'],JOR:['USA','SAU'],EGY:['SAU','USA']};
E.rivalsOf=t=>(RIV[t]||['USA','RUS']).map(r=>S.C[r]&&!S.C[r].dead?r:(r==='RUS'&&S.C.SUN?'SUN':null)).filter(r=>r&&r!==t&&S.C[r]&&S.C[r].st!=='ally');
E.hooks.month.push(()=>{ st(); for(const t in S.C){ const c=S.C[t]; if(!(c.inf>12)||c.st==='war'||c.dead) continue; if(rnd()>0.13) continue;
    const L=E.rivalsOf(t); if(!L.length) continue; const r=L[Math.floor(rnd()*L.length)]; const d=4+rnd()*6; c.inf=Math.max(0,c.inf-d);
    log(E.name(r)+' در '+E.name(t)+' نفوذ کرد؛ نفوذ ایران '+fa(d)+' واحد کم شد','int'); } });

/* ───────── ۳. موشک: سهم روزانه برای پایگاه و ناوگان هم حساب شود ───────── */
function lim(fn,min){ return function(a,k){ st(); const isM=(k==='msl'); if(!isM) return fn(a,k); const lf=E.mslLeft(); if(lf<min) return 'سکوهای موشکی امروز سهمشان را شلیک کرده‌اند؛ هر پایگاه روزی ۸ پرتاب';
    const all=S.msl, use=Math.min(all,lf); S.msl=use; const r=fn(a,k); const used=use-S.msl; S.msl+=all-use; if(used>0) E.mslUse(used); return r; }; }
if(E.strikeBase) E.strikeBase=lim(E.strikeBase,6); if(E.strikeFleet) E.strikeFleet=lim(E.strikeFleet,6);

/* ───────── ۴. چه کسی با اعلان جنگ وارد می‌شود (برای پنجرهٔ تأیید) ───────── */
E.warJoiners=function(tag){ st(); const near=t=>S.R.some((x,i)=>x.c===t&&REG[i].nb.some(j=>{ const c=S.R[j].c; return c===S.me||c===tag; }));
  return E.allies(tag).filter(t=>{ const z=S.C[t]; return z&&z.st!=='war'&&z.st!=='ally'&&z.rel<25&&z.pow>=8&&(near(t)||z.pow>=60); }); };

/* ───────── ۵. صف رویدادهای مهم (خطر، تصمیم اول، پژواک) ───────── */
E.queueEv=ev=>{ st(); (S.evq=S.evq||[]).push(ev); };
const ext0=E.extEvents;
E.extEvents=function(){ st(); if(S.evq&&S.evq.length){ E.pendingEvent={ev:S.evq.shift(), hist:0}; return true; } return ext0(); };

/* ───────── ۶. خطر، راه نجات و باخت ───────── */
const DG={
 cap:{n:'سقوط پایتخت', lim:150,
   on:()=>S.R[TEH].c!==S.me||ownN()<=8, off:()=>S.R[TEH].c===S.me&&ownN()>8, rate:()=>1,
   why:()=>S.R[TEH].c!==S.me?'تهران به دست '+E.name(S.R[TEH].c)+' افتاده است.':'فقط '+fa(ownN())+' استان در دست دولت مانده است.',
   fix:'تهران را پس بگیر یا صلح کن.', cost:'۴۰ قدرت سیاسی، ۵ واحد از حامیان',
   res:'دولت موقت در مشهد و بسیج برای آزادی تهران', resd:'۲۱۰ روز وقت بیشتر و سه لشکر تازه', once:900,
   can:()=>S.pp<40?'۴۰ قدرت سیاسی لازم است':null,
   do(){ S.pp-=40; S.supAdj-=5; S.dg.cap.t-=210; const nb=REG[TEH].nb.filter(j=>S.R[j].c===S.me); const L=nb.length?nb:S.R.map((x,i)=>i).filter(i=>mine(S.R[i])); for(let k=0;k<3&&L.length;k++){ const u=_.addUnit('div',S.me,L[k%L.length],85); u.tpl='inf'; u.eqf=0.8; } log('دولت موقت تشکیل شد و بسیج برای آزادی پایتخت آغاز شد','mil'); },
   lose:'پایتخت از دست رفت و دولتی نماند که کشور را پس بگیرد.'},
 bank:{n:'ورشکستگی', lim:365,
   on:()=>E.debtR()>0.25, off:()=>E.debtR()<0.14, rate:()=>E.debtR()>0.6?2:1,
   why:()=>'بدهی دولت به '+fa(E.debtR()*100)+'٪ بودجهٔ یک سال رسیده و طلبکارها صبر نمی‌کنند.',
   fix:'هزینه را کم کن، مالیات و صادرات را بالا ببر یا جنگ را تمام کن.', cost:'۴۰ قدرت سیاسی، افت رضایت و دو سال ریاضت',
   res:'برنامهٔ نجات مالی', resd:'نیمی از بدهی تقسیط می‌شود', once:1095,
   can:()=>S.pp<40?'۴۰ قدرت سیاسی لازم است':null,
   do(){ S.pp-=40; S.cash*=0.5; S.satAdj-=6; S.xm.imf={sat:-4,tax:0.06}; S.imfEnd=S.day+730; if(E.svc()*0.93>=FLOOR) S.baseSpend*=0.93; S.dg.bank.t=Math.max(0,S.dg.bank.t-150); log('برنامهٔ نجات مالی آغاز شد: بدهی نصف شد و دو سال ریاضت در پیش است','eco'); },
   lose:'خزانه یک سال تمام زیر بار بدهی ماند؛ حقوق‌ها پرداخت نشد و دولت از کار افتاد.'},
 rev:{n:'فروپاشی از درون', lim:150,
   on:()=>S.stat.sat<20, off:()=>S.stat.sat>24, rate:()=>S.stat.sat<14?1.3:0.6,
   why:()=>'رضایت مردم به '+fa(S.stat.sat)+'٪ رسیده و شهرها ناآرام‌اند.',
   fix:'خدمات و یارانه را بیشتر کن، تورم را پایین بیاور و جنگ را تمام کن.', cost:'۵۰ قدرت سیاسی، ۶ واحد از حامیان',
   res:'دولت آشتی ملی و انتخابات زودهنگام', resd:'رضایت ۱۴ واحد بالا می‌آید و ناآرامی کم می‌شود', once:900,
   can:()=>S.pp<50?'۵۰ قدرت سیاسی لازم است':null,
   do(){ S.pp-=50; S.supAdj-=6; S.satAdj+=14; S.R.forEach(x=>{ if(x.o===S.me){ x.un=clamp(x.un-18,0,100); x.sat=clamp(x.sat+6,0,100); } }); S.dg.rev.t=Math.max(0,S.dg.rev.t-80); log('دولت آشتی ملی روی کار آمد و انتخابات زودهنگام اعلام شد','pol'); },
   lose:'نارضایتی همه‌جا را گرفت و دولت بی‌پشتوانه فروریخت.'}
};
E.DANGER=DG;
E.dangers=function(){ st(); const o=[]; for(const k in DG){ const s=S.dg&&S.dg[k]; if(!s||!s.on) continue; const d=DG[k]; const left=Math.max(0,Math.ceil((d.lim-s.t)/d.rate())); o.push({k,n:d.n,why:d.why(),fix:d.fix,left,p:clamp(s.t/d.lim,0,1),res:d.res,resd:d.resd,cost:d.cost,no:rescNo(k)}); } return o.sort((a,b)=>a.left-b.left); };
function rescNo(k){ const s=S.dg[k], d=DG[k]; if((s.rt||0)>S.day) return 'این راه تازه به کار رفته ('+fa(s.rt-S.day)+' روز دیگر)'; return d.can(); }
E.rescue=function(k,fromEv){ st(); const s=S.dg&&S.dg[k]; if(!s||!s.on) return 'خطری در جریان نیست'; const e=rescNo(k); if(e){ if(fromEv) alert('راه نجات انجام نشد',e); return e; }
  s.rt=S.day+DG[k].once; DG[k].do(); E.recalc(); E.onMapChange&&E.onMapChange(); return null; };
function dangerEv(k,last){ const d=DG[k], s=S.dg[k]; const left=Math.max(0,Math.ceil((d.lim-s.t)/d.rate())); const o=[]; const no=rescNo(k);
  if(!no) o.push({t:d.res, e:{}, note:d.resd+' · بها: '+d.cost, fx2:'rescue:'+k}); o.push({t:'خودم حلش می‌کنم', e:{}, note:d.fix});
  return {t:(last?'آخرین هشدار: ':'هشدار: ')+d.n, cat:'dg', x:d.why()+' اگر وضع همین بماند، حدود '+fa(left)+' روز دیگر بازی را می‌بازی. '+d.fix, o}; }
function dangerDay(){ S.dg=S.dg||{};
  for(const k in DG){ const d=DG[k], s=S.dg[k]=S.dg[k]||{t:0,on:0};
    if(d.on()){ if(!s.on){ s.on=1; s.w2=0; E.onDanger&&E.onDanger(k); if(s.t<d.lim*0.6||!s.said||S.day-s.said>200){ s.said=S.day; E.queueEv(dangerEv(k)); } log('خطر: '+d.n+'. '+d.why(),'mil'); }
      s.t+=d.rate(); if(!s.w2&&(d.lim-s.t)/d.rate()<=35){ s.w2=1; E.queueEv(dangerEv(k,true)); }
      if(s.t>=d.lim){ finish('lose',k); return; } }
    else { if(s.on&&d.off()){ s.on=0; log('خطر «'+d.n+'» برطرف شد','pol'); alert('خطر گذشت','«'+d.n+'» برطرف شد.'); } if(!s.on||!d.on()) s.t=Math.max(0,s.t-(s.on?0.3:0.8)); } }
  if(S.imfEnd&&S.imfEnd<=S.day){ S.imfEnd=0; delete S.xm.imf; log('دورهٔ ریاضت مالی تمام شد','eco'); }
  // دشمن پشت دروازهٔ پایتخت
  if(S.R[TEH].c===S.me){ const near=REG[TEH].nb.some(j=>E.enemy(S.R[j].c)); if(near&&!S.gate){ S.gate=1; E.queueEv({t:'دشمن پشت دروازهٔ تهران', cat:'dg', x:'استانی چسبیده به تهران به دست دشمن افتاده است. اگر پایتخت سقوط کند و پس گرفته نشود، بازی را می‌بازی.', o:[
        {t:'لشکرها را به تهران می‌آورم', e:{}, note:'روی نقشهٔ نظامی لشکر را بزن و تهران را لمس کن'},{t:'بسیج فوری پایتخت', e:{mp:-30,sup:-2}, note:'دو لشکر داوطلب در تهران', fx2:'levy'}]}); } if(!near) S.gate=0; } }
const fx1=E.fxExt; E.fxExt=function(k,a,b,c){ if(k==='levy'){ st(); for(let q=0;q<2;q++){ const u=_.addUnit('div',S.me,TEH,75); u.tpl='inf'; u.eqf=0.7; } log('دو لشکر داوطلب در تهران بسیج شد','mil'); return; } return fx1(k,a,b,c); };

/* ───────── ۷. هدف‌های هر دوره ─────────
   at: فقط در همان روز سنجیده می‌شود؛ وگرنه هر وقت رسید انجام شده است. */
const WEST=['خوزستان','ایلام','کرمانشاه','کردستان','آذربایجان غربی'];
const westDiv=()=>S.U.filter(u=>u.o===S.me&&u.k==='div'&&WEST.some(n=>IR[n]===u.r)).length;
const pct=v=>fa(v*100)+'٪', g0=()=>S.gs||{};
const noWar=()=>wars().length===0, whole=()=>ownN()>=(g0().own||31);
const G={
 e57:[
  {id:'west', t:'مرز غربی را آماده کن', d:'پیش از پاییز ۱۳۵۹ دوازده لشکر در پنج استان مرزی غرب داشته باش.', by:[1359,6,30], p:()=>[westDiv(),12,fa(westDiv())+' از ۱۲ لشکر'], ok:()=>westDiv()>=12, real:'در تاریخ، ارتش غافلگیر شد.'},
  {id:'khz', t:'خوزستان را نگه دار', d:'سوم خرداد ۱۳۶۱ خوزستان باید در دست ایران باشد.', by:[1361,3,3], at:1, p:()=>[has('خوزستان')?1:0,1,has('خوزستان')?'در دست ایران':'از دست رفته'], ok:()=>has('خوزستان'), real:'در تاریخ، خرمشهر همین روز آزاد شد.'},
  {id:'peace', t:'جنگ را زودتر از تاریخ تمام کن', d:'پیش از تابستان ۱۳۶۷ با عراق صلح کن، بی‌آنکه خاکی از دست بدهی.', by:[1367,4,26], p:()=>[S.gs.war&&!E.enemy('IRQ')?1:0,1,!S.gs.war?'جنگ هنوز آغاز نشده':E.enemy('IRQ')?'جنگ ادامه دارد':'صلح'], ok:()=>S.gs.war&&!E.enemy('IRQ')&&whole(), real:'در تاریخ، جنگ در تابستان ۱۳۶۷ تمام شد.'},
  {id:'build', t:'کشور را بساز', d:'تا پایان ۱۳۷۰ هشت کارخانهٔ اقتصادی تازه بساز.', by:[1370,12,29], p:()=>[Math.max(0,cnt('civ')-g0().civ),8,fa(Math.max(0,cnt('civ')-g0().civ))+' از ۸'], ok:()=>cnt('civ')-g0().civ>=8},
  {id:'big', big:1, t:'از طوفان سالم بیرون بیا', d:'نوروز ۱۳۷۱: خاک کامل، بدون جنگ، بدون بدهی و رضایت دست‌کم ۵۰.', by:[1371,1,1], at:1, p:()=>[(whole()?1:0)+(noWar()?1:0)+(S.cash>=0?1:0)+(S.stat.sat>=50?1:0),4,'خاک '+(whole()?'✓':'✗')+' · صلح '+(noWar()?'✓':'✗')+' · خزانه '+(S.cash>=0?'✓':'✗')+' · رضایت '+fa(S.stat.sat)+' از ۵۰'], ok:()=>whole()&&noWar()&&S.cash>=0&&S.stat.sat>=50}],
 e84:[
  {id:'fund', t:'برای روز تحریم پس‌انداز کن', d:'پیش از ۱۳۹۱ خزانه را به نصف هزینهٔ یک سال برسان.', by:[1390,12,29], p:()=>[Math.max(0,S.cash/yearly()),0.5,pct(Math.max(0,S.cash/yearly()))+' از ۵۰٪'], ok:()=>S.cash>=yearly()*0.5, real:'در تاریخ، بیشتر درآمد نفت همان سال‌ها خرج شد.'},
  {id:'infl', t:'موج تورم را مهار کن', d:'پایان ۱۳۹۲ تورم زیر ۲۵٪ باشد.', by:[1392,12,29], at:1, p:()=>[S.infl<=0.25?1:0.25/S.infl,1,pct(S.infl)+'؛ باید زیر ۲۵٪'], ok:()=>S.infl<0.25, real:'در تاریخ، تورم ۱۳۹۲ حدود ۳۵٪ شد.'},
  {id:'deal', t:'گره تحریم را باز کن', d:'تا پایان ۱۳۹۵ سطح تحریم را به ۱ یا کمتر برسان.', from:[1389,3,20], by:[1395,12,29], p:()=>[3-S.sanc,2,'سطح تحریم '+fa(S.sanc)+' از ۳'], ok:()=>S.sanc<=1, real:'در تاریخ، برجام در ۱۳۹۴ امضا شد.'},
  {id:'build', t:'کمتر نفت، بیشتر کارخانه', d:'تا پایان ۱۳۹۸ دوازده کارخانهٔ اقتصادی تازه بساز.', by:[1398,12,29], p:()=>[Math.max(0,cnt('civ')-g0().civ),12,fa(Math.max(0,cnt('civ')-g0().civ))+' از ۱۲'], ok:()=>cnt('civ')-g0().civ>=12},
  {id:'big', big:1, t:'قرن را سربلند تمام کن', d:'نوروز ۱۴۰۱: خاک کامل، بدون بدهی، تورم زیر ۴۰٪ و رضایت دست‌کم ۵۰.', by:[1401,1,1], at:1, p:()=>[(whole()?1:0)+(S.cash>=0?1:0)+(S.infl<0.4?1:0)+(S.stat.sat>=50?1:0),4,'خاک '+(whole()?'✓':'✗')+' · خزانه '+(S.cash>=0?'✓':'✗')+' · تورم '+pct(S.infl)+' · رضایت '+fa(S.stat.sat)+' از ۵۰'], ok:()=>whole()&&S.cash>=0&&S.infl<0.4&&S.stat.sat>=50}],
 e01:[
  {id:'calm', t:'پاییز را آرام بگذران', d:'نوروز ۱۴۰۲ رضایت دست‌کم ۴۰ باشد و هیچ استانی در شورش نباشد.', by:[1402,1,1], at:1, p:()=>[Math.min(S.stat.sat,40),40,'رضایت '+fa(S.stat.sat)+' از ۴۰'], ok:()=>S.stat.sat>=40&&!S.R.some(x=>x.c==='REB'&&x.o===S.me)},
  {id:'ad', t:'آسمان را ببند', d:'پیش از خرداد ۱۴۰۴ چهار پدافند هوایی تازه بساز.', by:[1404,3,20], p:()=>[Math.max(0,cnt('ad')-g0().ad),4,fa(Math.max(0,cnt('ad')-g0().ad))+' از ۴'], ok:()=>cnt('ad')-g0().ad>=4, real:'در تاریخ، جنگ دوازده‌روزه در خرداد ۱۴۰۴ آغاز شد.'},
  {id:'infl', t:'تورم را پایین بیاور', d:'پایان ۱۴۰۳ تورم زیر ۳۵٪ باشد.', by:[1403,12,29], at:1, p:()=>[S.infl<=0.35?1:0.35/S.infl,1,pct(S.infl)+'؛ باید زیر ۳۵٪'], ok:()=>S.infl<0.35},
  {id:'build', t:'کار بساز', d:'تا پایان ۱۴۰۴ شش کارخانهٔ اقتصادی تازه بساز.', by:[1404,12,28], p:()=>[Math.max(0,cnt('civ')-g0().civ),6,fa(Math.max(0,cnt('civ')-g0().civ))+' از ۶'], ok:()=>cnt('civ')-g0().civ>=6},
  {id:'big', big:1, t:'از چهار سال آتش بگذر', d:'نوروز ۱۴۰۵: خاک کامل، بدون بدهی و رضایت دست‌کم ۴۵.', by:[1405,1,1], at:1, p:()=>[(whole()?1:0)+(S.cash>=0?1:0)+(S.stat.sat>=45?1:0),3,'خاک '+(whole()?'✓':'✗')+' · خزانه '+(S.cash>=0?'✓':'✗')+' · رضایت '+fa(S.stat.sat)+' از ۴۵'], ok:()=>whole()&&S.cash>=0&&S.stat.sat>=45}],
 free:[
  {id:'block', t:'محاصره را بشکن', d:'تا پایان ۱۴۰۵ محاصرهٔ دریایی را بردار.', by:[1405,12,29], p:()=>[S.usBlock>0?0:1,1,S.usBlock>0?'محاصره '+pct(S.usBlock)+' صادرات را بسته':'محاصره نیست'], ok:()=>S.day>20&&!(S.usBlock>0)},
  {id:'infl', t:'پول ملی را نجات بده', d:'پایان ۱۴۰۷ تورم زیر ۴۰٪ باشد.', by:[1407,12,29], at:1, p:()=>[S.infl<=0.4?1:0.4/S.infl,1,pct(S.infl)+'؛ باید زیر ۴۰٪'], ok:()=>S.infl<0.4},
  {id:'ally', t:'تنها نمان', d:'تا پایان ۱۴۱۰ سه متحد یا دولت همسو داشته باش.', by:[1410,12,29], p:()=>{ const n=Object.keys(S.C).filter(t=>['ally','aligned'].includes(S.C[t].st)).length; return [n,3,fa(n)+' از ۳']; }, ok:()=>Object.keys(S.C).filter(t=>['ally','aligned'].includes(S.C[t].st)).length>=3},
  {id:'build', t:'از ویرانی بساز', d:'تا پایان ۱۴۱۲ پانزده کارخانهٔ اقتصادی تازه بساز.', by:[1412,12,29], p:()=>[Math.max(0,cnt('civ')-g0().civ),15,fa(Math.max(0,cnt('civ')-g0().civ))+' از ۱۵'], ok:()=>cnt('civ')-g0().civ>=15},
  {id:'big', big:1, t:'دههٔ بازگشت', d:'نوروز ۱۴۱۵: خاک کامل، بدون بدهی، درآمد ۴۰٪ بیشتر از روز اول و رضایت دست‌کم ۵۵.', by:[1415,1,1], at:1, p:()=>{ const r=S.stat.inc/Math.max(1,g0().inc)-1; return [(whole()?1:0)+(S.cash>=0?1:0)+(r>=0.4?1:0)+(S.stat.sat>=55?1:0),4,'خاک '+(whole()?'✓':'✗')+' · خزانه '+(S.cash>=0?'✓':'✗')+' · درآمد '+(r>=0?'+':'−')+pct(Math.abs(r))+' از ۴۰٪ · رضایت '+fa(S.stat.sat)+' از ۵۵']; }, ok:()=>whole()&&S.cash>=0&&S.stat.inc>=g0().inc*1.4&&S.stat.sat>=55}]
};
// ده سال بعدی، پس از پایان هر دوره
const NEXT=y=>[
  {id:'n1_'+y, t:'خزانهٔ امن', d:'پنج سال دیگر خزانه دست‌کم ۲۰٪ هزینهٔ یک سال باشد.', by:[y-5,1,1], at:1, p:()=>[Math.max(0,S.cash/yearly()),0.2,pct(Math.max(0,S.cash/yearly()))+' از ۲۰٪'], ok:()=>S.cash>=yearly()*0.2},
  {id:'n2_'+y, t:'ده کارخانهٔ تازه', d:'در این ده سال ده کارخانهٔ اقتصادی دیگر بساز.', by:[y,1,1], p:()=>[Math.max(0,cnt('civ')-(S.gs.civN||0)),10,fa(Math.max(0,cnt('civ')-(S.gs.civN||0)))+' از ۱۰'], ok:()=>cnt('civ')-(S.gs.civN||0)>=10},
  {id:'big', big:1, t:'دههٔ آرام', d:'نوروز '+E.fy(y)+': خاک کامل، بدون بدهی و رضایت دست‌کم ۵۵.', by:[y,1,1], at:1, p:()=>[(whole()?1:0)+(S.cash>=0?1:0)+(S.stat.sat>=55?1:0),3,'خاک '+(whole()?'✓':'✗')+' · خزانه '+(S.cash>=0?'✓':'✗')+' · رضایت '+fa(S.stat.sat)+' از ۵۵'], ok:()=>whole()&&S.cash>=0&&S.stat.sat>=55}];
const defs=()=>S.decY? NEXT(S.decY) : G[S.era];
const endJ=()=>S.decY? [S.decY,1,1] : S.era==='free'? [1415,1,1] : D.STORY_END[S.era];
E.endJ=()=>{ st(); return endJ(); };
E.goalList=function(){ st(); if(!S.goals) return []; return defs().map(g=>{ const s=S.goals[g.id]||{st:'open'}; let p=[0,1,'']; try{ p=g.p(); }catch(e){} const wait=g.from&&jn()<jd(g.from);
  return {id:g.id,t:g.t,d:g.d,big:!!g.big,by:g.by,at:!!g.at,st:s.st,p:s.st==='done'?1:clamp(p[0]/p[1],0,1),txt:wait?'هنوز زمانش نرسیده':p[2],real:g.real||''}; }); };
E.goalNow=()=>{ const L=E.goalList().filter(g=>g.st==='open'); return L.sort((a,b)=>jd(a.by)-jd(b.by))[0]||null; };
function goalDay(){ if(!S.goals) return; const j=jn();
  if(E.enemy('IRQ')) S.gs.war=1; const own=ownN(); S.gs.lost=Math.max(S.gs.lost||0,S.gs.own-own); S.gs.minSat=Math.min(S.gs.minSat==null?100:S.gs.minSat,S.stat.sat);
  if(wars().some(t=>!S.C[t].noLand)) S.gs.warD=(S.gs.warD||0)+1;
  for(const g of defs()){ const s=S.goals[g.id]=S.goals[g.id]||{st:'open'}; if(s.st!=='open') continue; if(g.from&&j<jd(g.from)) continue; const due=j>=jd(g.by);
    if((!g.at||due)&&(S.day%3===0||due)&&g.ok()){ s.st='done'; s.day=S.day; if(g.big) S.gs.big=1; S.pp+=30; S.satAdj+=2; S.supAdj+=2; log('هدف انجام شد: '+g.t,'pol'); alert('هدف انجام شد', g.t+' (۳۰ قدرت سیاسی و رضایت بیشتر)'); E.onGoal&&E.onGoal(g.id,1); }
    else if(due){ s.st='fail'; s.day=S.day; log('هدف از دست رفت: '+g.t,'pol'); if(!g.big) alert('هدف از دست رفت', g.t); E.onGoal&&E.onGoal(g.id,0); } } }

/* ───────── ۸. پایان و کارنامه ───────── */
const REAL={
 e57:{y:'پایان ۱۳۷۰', infl:'حدود ۲۱٪', war:'نزدیک ۸ سال جنگ', land:'همهٔ استان‌ها', sanc:'تحریم آمریکا'},
 e84:{y:'پایان ۱۴۰۰', infl:'حدود ۴۰٪', rate:'حدود ۲۶ هزار تومان', land:'همهٔ استان‌ها', sanc:'سطح ۳ از ۳'},
 e01:{y:'پایان ۱۴۰۴', infl:'حدود ۶۰٪', rate:'حدود ۱۵۰ هزار تومان', land:'همهٔ استان‌ها', sanc:'سطح ۳ از ۳'}};
E.score=function(){ st(); const L=E.goalList(), sh=L.filter(g=>!g.big), big=L.find(g=>g.big);
  const p={people:clamp((S.stat.sat-15)/50,0,1)*25, eco:clamp(1-(S.infl-0.08)/0.55,0,1)*12+(S.cash>=0?8:clamp(1-E.debtR()*3,0,1)*6), land:clamp(ownN()/(S.gs.own||31),0,1)*14+clamp(1-(S.gs.lost||0)/20,0,1)*6, goals:sh.filter(g=>g.st==='done').length/Math.max(1,sh.length)*20, big:big&&big.st==='done'?15:0};
  let t=p.people+p.eco+p.land+p.goals+p.big; if(S.over&&S.over.k==='lose') t*=0.45; t=Math.round(t);
  const r=t>=82?['دولت ماندگار','نام این دولت در کتاب‌های تاریخ می‌ماند.']:t>=66?['دولت موفق','کشور را بهتر از آنچه گرفتی تحویل دادی.']:t>=50?['دولت نیمه‌کاره','بعضی کارها شد و بعضی زخم‌ها ماند.']:t>=28?['دولت ناکام','مردم سال‌های سختی را به یاد می‌آورند.']:['دولت فروپاشیده','از این سال‌ها فقط درسش می‌ماند.'];
  return {total:t, part:p, rank:r[0], say:r[1]}; };
E.report=function(){ st(); const R=S.decY?null:REAL[S.era], o=ownN(); const rows=[
   ['رضایت مردم', fa(S.stat.sat)+'٪', 'روز اول '+fa(S.gs.sat)+'٪'],
   ['تورم', pct(S.infl), R?R.infl:'روز اول '+pct(S.gs.infl)],
   ['دلار', fa(S.rate)+' تومان', R&&R.rate?R.rate:'روز اول '+fa(S.gs.rate)+' تومان'],
   ['خاک ایران', fa(o)+' از '+fa(S.gs.own)+' منطقه', R?R.land:'روز اول '+fa(S.gs.own)],
   ['سال‌های جنگ زمینی', (S.gs.warD||0)>36?fa(S.gs.warD/365,1)+' سال':'بدون جنگ', R&&R.war?R.war:'—'],
   ['تحریم', 'سطح '+fa(S.sanc)+' از ۳', R?R.sanc:'روز اول سطح '+fa(S.gs.sanc)]];
  return {over:S.over, score:E.score(), rows, real:R?R.y:null, goals:E.goalList(), hist:S.hist, days:S.day}; };
const LOSE2={vote:'مردم در رأی سرنوشت، جریان رقیب را انتخاب کردند. کلید دفتر را تحویل دادی.'};
E.lose=w=>finish('lose',w); E.whyN=w=>(DG[w]||{n:'شکست در رأی مردم'}).n;
function finish(k,why){ if(S.over&&!S.over.cont) return; S.over={k, why:why||null, d:S.day, j:E.jdate(), txt:k==='lose'?(DG[why]||{lose:LOSE2[why]}).lose:k==='world'?'همهٔ کشورهای جهان زیر پرچم ایران درآمدند.':null}; S.evq=[]; E.pendingEvent=null;
  log(k==='lose'?'پایان بازی: '+E.whyN(why):'پایان دوره','pol'); E.onOver&&E.onOver(S.over); }
E.cont=function(){ st(); if(!S.over||S.over.k==='lose') return 'این بازی تمام شده است'; const wasWorld=S.over.k==='world'; S.ends=(S.ends||[]).concat([{k:S.over.k,d:S.over.d,s:E.score().total}]); S.over=null; if(wasWorld) return null;
  S.decY=E.jdate()[0]+10; S.gs.civN=cnt('civ'); S.goals={}; return null; };
const tick0=E.tick;
E.tick=function(){ st(); if(S&&S.over) return false; return tick0(); };
E.hooks.day.push(()=>{ st(); if(S.over||!S.gs) return; S.stat&&goalDay(); dangerDay(); if(S.over) return;
  if(S.won&&!S.wonEnd){ S.wonEnd=1; finish('world'); return; }
  if(jn()>=jd(endJ())) finish('end'); });

/* ───────── ۹. تصمیم روز اول و پژواک آن ───────── */
const FIRST={
 e57:{t:'اولویت صد روز اول', x:'انقلاب تازه پیروز شده است. ارتش از هم پاشیده، کارخانه‌ها نیمه‌تعطیل‌اند و همه از تو می‌خواهند بگویی اول کدام. این تصمیم تا سال‌ها اثر می‌گذارد.', o:[
   ['ارتش را سر پا نگه دار','دفاع ‎+۱۰٪ و سه لشکر آماده؛ رضایت ۳ واحد کمتر',{def:0.1,sat:-3},'div','ارتشی که نگه داشتی'],
   ['نان و کار برای مردم','رضایت ‎+۵؛ هزینهٔ دولت ‎+۵٪',{sat:5,spend:0.05},'','وعدهٔ نان و کار'],
   ['چرخ نفت و کارخانه را بچرخان','درآمد نفت ‎+۸٪ و مالیات ‎+۴٪؛ حامیان ۳ واحد کمتر',{oil:0.08,tax:0.04,sup:-3},'','اولویت نفت و کارخانه']]},
 e84:{t:'پول نفت را چه کنیم؟', x:'قیمت نفت بالا می‌رود و خزانه پر است. وزیران سه پیشنهاد روی میز گذاشته‌اند. این تصمیم تا سال‌ها اثر می‌گذارد.', o:[
   ['صندوق ذخیره و انضباط','تورم کمتر و هزینه ‎−۴٪؛ رضایت ۲ واحد کمتر',{infl:-0.12,spend:-0.04,sat:-2},'','صندوق ذخیره'],
   ['پول نفت سر سفرهٔ مردم','رضایت ‎+۵؛ تورم بیشتر و هزینه ‎+۴٪',{sat:5,infl:0.18,spend:0.04},'','پول نفت سر سفره'],
   ['صنعت و پژوهش','پژوهش ‎+۲۰٪ و ساخت ‎+۱۰٪؛ هزینه ‎+۳٪',{research:0.2,build:0.1,spend:0.03},'','سرمایه‌گذاری در صنعت و پژوهش']]},
 e01:{t:'سال نو، کدام گره اول؟', x:'تورم ۴۰ درصد است، تحریم‌ها پابرجا و جامعه بی‌حوصله. توان دولت فقط به یکی می‌رسد. این تصمیم تا سال‌ها اثر می‌گذارد.', o:[
   ['مهار تورم','تورم پایه کمتر و هزینه ‎−۴٪؛ رضایت ۲ واحد کمتر',{infl:-0.2,spend:-0.04,sat:-2},'','قول مهار تورم'],
   ['گشایش اجتماعی','رضایت ‎+۵؛ حامیان ۴ واحد کمتر',{sat:5,sup:-4},'','گشایش اجتماعی'],
   ['آمادگی دفاعی','پدافند ‎+۱۵٪ و دفاع ‎+۱۰٪؛ هزینه ‎+۳٪',{ad:0.15,def:0.1,spend:0.03},'','آمادگی دفاعی']]},
 free:{t:'کشور پس از جنگ', x:'آتش‌بس برقرار است، بندرها در محاصره‌اند و مردم خسته. دولت تازه باید بگوید از کجا شروع می‌کند. این تصمیم تا سال‌ها اثر می‌گذارد.', o:[
   ['اول بازسازی','ساخت ‎+۱۵٪ و مالیات ‎+۴٪؛ هزینه ‎+۴٪',{build:0.15,tax:0.04,spend:0.04},'','اولویت بازسازی'],
   ['اول آرامش خیابان','رضایت ‎+۵؛ حامیان ۳ واحد کمتر',{sat:5,sup:-3},'','آرامش خیابان'],
   ['اول بازدارندگی','پدافند ‎+۱۵٪ و دفاع ‎+۱۰٪؛ رضایت ۲ واحد کمتر',{ad:0.15,def:0.1,sat:-2},'','اولویت بازدارندگی']]}};
function firstEv(){ const F=FIRST[S.era]; return {t:F.t, cat:'pol', x:F.x, o:F.o.map((o,k)=>({t:o[0], e:{}, note:o[1], fx2:'first:'+k}))}; }
function firstPick(k){ const o=FIRST[S.era].o[k]; if(!o) return; S.first=k; S.xm.first=Object.assign({},o[2]); if(o[3]==='div') for(let q=0;q<3;q++){ const u=_.addUnit('div',S.me,IR[['خوزستان','کرمانشاه','تهران'][q]],80); u.tpl='inf'; u.eqf=0.8; }
  S.echoD=S.day+170+Math.floor(rnd()*40); E.recalc(); }
const ECHO={ // [متن، ادامه‌دادن، عوض‌کردن]
 def:['فرماندهان می‌گویند نتیجهٔ آن تصمیم دیده می‌شود، ولی خانواده‌ها از هزینه‌اش گله دارند.'],
 other:['نتیجه‌اش حالا پیداست: همان بخش جان گرفته، ولی بقیه می‌گویند فراموش شده‌اند.']};
function echoEv(){ const o=FIRST[S.era].o[S.first]; return {t:'پژواک یک تصمیم: '+o[4], cat:'pol', x:'روز اول گفتی «'+o[0]+'». '+(o[2].def?ECHO.def:ECHO.other)[0]+' حالا چه می‌کنی؟', o:[
   {t:'پای حرفم می‌مانم', e:{sup:2,pp:-10}, note:'اثرش یک‌چهارم بیشتر می‌شود', fx2:'echo:1:0'},
   {t:'تعادل برقرار می‌کنم', e:{sat:2}, note:'اثرش نصف می‌شود', fx2:'echo:0:0'}]}; }
function echoPick(a){ const m=S.xm.first; if(!m) return; for(const k in m) m[k]*=a?1.25:0.5; E.recalc(); }
E.hooks.day.push(()=>{ st(); if(S.echoD&&S.day>=S.echoD&&!S.over){ S.echoD=0; E.queueEv(echoEv()); } });

/* ───────── ۱۰. آغاز و بازی‌های ذخیره‌شدهٔ قدیمی ───────── */
function base(s){ S=s; S.gs={own:ownN(), civ:cnt('civ'), ad:cnt('ad'), inc:S.stat.inc, sat:S.stat.sat, infl:S.infl, rate:S.rate, sanc:S.sanc, lost:0}; S.goals={}; S.dg={}; }
const ng0=E.newGame;
E.newGame=function(era,sd){ const s=ng0(era,sd); base(s); s.need=s.baseSpend; s.v=4; s.evq=[firstEv()]; return s; };
const ld0=E.load;
E.load=function(o){ const s=ld0(o); S=s; s.xm=s.xm||{};
  if(!s.gs){ // بازی پیش از ۱.۴: هدف‌هایی که زمانشان گذشته کنار می‌روند و دوره‌ای که تمام شده وارد دههٔ بعد می‌شود
    base(s); s.need=s.baseSpend; const tot=S.R.filter(x=>x.o===s.me).length; s.gs.own=Math.max(s.gs.own,Math.min(31,tot)); s.gs.old=1;
    if(jn()>=jd(endJ())){ s.decY=E.jdate()[0]+10; s.gs.civN=cnt('civ'); }
    defs().forEach(g=>{ if(jn()>=jd(g.by)) s.goals[g.id]={st:'skip'}; }); }
  E.recalc(); return s; };
})();
