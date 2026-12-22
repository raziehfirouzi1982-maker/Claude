/* ایرانشهر ۱.۵ — میانه و پایان: رکود دولتِ بی‌تصمیم، جریان رقیب، سه پردهٔ بازی، میراث و رأی سرنوشت (بدون DOM) */
(function(){
const E=window.ENG, D=window.GD, _=E._, fa=E.fa, clamp=_.clamp, rnd=()=>_.rnd();
let S=null; const st=()=>(S=E.S()); const log=(t,c)=>_.log(t,c||'pol'); const alert=(a,b)=>E.onAlert&&E.onAlert(a,b);
const END={e57:[1371,1,1],e84:[1401,1,1],e01:[1405,1,1],free:[1415,1,1]};
const jn=()=>_.jnum(E.jdate());
E.eraP=function(){ st(); if(S.ends&&S.ends.length) return 1; const n=jn(); if(S.j0==null) S.j0=n-S.day; const e=_.jnum(END[S.era]||END.free); return clamp((n-S.j0)/(e-S.j0),0,1); };
E.eraLeft=function(){ st(); return Math.max(0,_.jnum(END[S.era]||END.free)-jn()); };

/* ───────── ۱. رکود: دولتی که فقط امضا می‌کند ───────── */
const ACT=['build','buildInfra','setLaw','startRes','diplo','monAct','trainT','appoint','rescue','offer','setLine','police','order'];
let auto=0; ACT.forEach(k=>{ const f=E[k]; if(!f) return; E[k]=function(){ const r=f.apply(this,arguments); if(!auto&&typeof r!=='string'){ st(); if(S&&k!=='order'&&k!=='setLine'){ S.actD=S.day; if(S.idle) S.idle=Math.max(0,S.idle-0.5); } } return r; }; });
function idleMonth(){ const q=S.day-(S.actD||0); if(q>140) S.idle=Math.min(11,(S.idle||0)+0.36*(E.hard?E.hard().pen:1)); else S.idle=Math.max(0,(S.idle||0)-0.6);
  if(S.idle>0) S.xm.idle={sat:-1.7*S.idle,tax:-0.008*S.idle,sup:-0.7*S.idle}; else delete S.xm.idle;
  if(S.idle>=2&&!(S.idleA>S.day)){ S.idleA=S.day+500; log('مردم می‌گویند دولت خوابیده است'); alert('دولت خوابیده','ماه‌هاست نه چیزی ساخته‌ای، نه قانونی، نه قراردادی. رضایت و مالیات آرام‌آرام می‌ریزد تا کاری را شروع کنی.'); } }

/* ───────── ۲. جریان رقیب: تنشی که تا پایان بالا می‌رود ───────── */
// S.riv={p:0..100, s:مرحله, cd}
E.rival=function(){ st(); const r=S.riv; if(!r||!r.on) return null; return {p:Math.round(r.p),lvl:r.p<30?'کم‌جان':r.p<45?'رو به رشد':r.p<60?'نیرومند':'آمادهٔ گرفتن قدرت'}; };
function rivalMonth(){ if(S.riv==null) S.riv={p:12,s:0,cd:0,on:0}; const r=S.riv, P=E.eraP(); if(P<0.22&&!r.on) return; if(S.ends&&S.ends.length&&r.s>=9) return;
  if(!r.on){ r.on=1; r.p=Math.max(r.p,18); log('جریانی تازه می‌گوید کشور را بهتر اداره می‌کند'); }
  const bad=(S.demNo||0)*2-(S.demOk||0)*1.5; const T=clamp(78-S.stat.sat*1.05+clamp(S.infl*28,0,18)+clamp(bad,-6,14)+P*14+(S.xm.idle?6:0),0,100); r.p+=clamp((T-r.p)*0.09,-3,4); r.p=clamp(r.p,0,100);
  if(r.cd>S.day||S.over) return; const stp=(s,e)=>{ r.s=s; r.cd=S.day+200; E.queueEv(e); };
  if(r.s<1&&r.p>=30) stp(1,{t:'رقیب از سایه بیرون آمد',cat:'pol',x:'جریان رقیب سالن‌ها را پر می‌کند. در شعارهایش وعده‌های تو را یکی‌یکی می‌خواند.',o:[
    {t:'مناظرهٔ زنده',e:{pp:-15},tg:'open',fx2:'rv:debate',note:'اگر رضایت بالای ۴۵ باشد رقیب ضعیف می‌شود، وگرنه قوی‌تر'},{t:'محدود کردن گردهمایی‌ها',e:{sup:2},tg:'firm',fx2:'rv:ban',note:'حالا ضعیف‌تر، بعد خشمگین‌تر'},{t:'جوابش را با کار بده',e:{cash:-0.8,sat:2},tg:'build',fx2:'rv:cut:5',note:'کمی از هوادارانش برمی‌گردند'}]});
  else if(r.s<2&&r.p>=44) stp(2,{t:'اعتصاب بزرگ به دعوت رقیب',cat:'pol',big:1,x:'بازار بسته و پالایشگاه نیمه‌کار است. رقیب می‌گوید تا سه خواسته پذیرفته نشود، اعتصاب ادامه دارد.',o:[
    {t:'پذیرش خواسته‌ها',e:{cash:-2,sat:4,sup:-3},tg:'bread',fx2:'rv:cut:12',note:'رقیب بهانه‌اش را از دست می‌دهد'},{t:'دو وزیر برای رقیب',e:{pp:-35,sup:-5},tg:'open',fx2:'rv:cut:18',note:'قدرت را تقسیم می‌کنی'},{t:'شکستن اعتصاب',e:{sat:-5,sup:3},tg:'firm',fx2:'rv:ban',note:'خیابان ساکت، خانه‌ها خشمگین'}]});
  else if(r.s<3&&r.p>=62) stp(3,{t:'اولتیماتوم رقیب',cat:'pol',big:1,x:'«یا انتخابات زودهنگام، یا میلیون‌ها نفر در خیابان.» بخشی از دولت خودت هم در سکوت با آن‌هاست.',o:[
    {t:'انتخابات زودهنگام',e:{},tg:'open',fx2:'rv:vote',note:'شانس بردن '+fa(Math.round(winP()*100))+'٪؛ باخت یعنی پایان دولت'},{t:'دولت ائتلافی',e:{pp:-50,sup:-8,sat:3},tg:'deal',fx2:'rv:cut:25',note:'می‌مانی، ولی با نصف قدرت'},{t:'ایستادگی',e:{sup:4},tg:'firm',fx2:'rv:stand',note:'خطر فروپاشی جلو می‌افتد'}]}); }
function winP(){ const r=S.riv||{p:20}; return clamp(0.5+(S.stat.sat-r.p*0.75)/60,0.04,0.96); }
E.voteP=()=>{ st(); return winP(); };
/* ───────── ۳. میراث و رأی سرنوشت ───────── */
const LEG={
 bread:{t:'سفره‌های امن',g:'تورم زیر ۲۵٪ و خدمات بالای ۱۰۰٪',p:()=>[(S.infl<0.25?1:0)+((E.svc?E.svc():1)>=1?1:0),2]},
 build:{t:'کشور ساخته‌شده',g:'۱۰ کارخانهٔ تازه از امروز',p:q=>[S.R.reduce((a,x)=>a+(x.c===S.me?x.eb.filter(b=>b==='civ').length:0),0)-q.b0,10]},
 peace:{t:'مرزهای آرام',g:'بدون جنگ، با چهار کشور دوست بالای ۴۰',p:()=>[(Object.keys(S.C).some(t=>S.C[t].st==='war'&&!S.C[t].noLand)?0:1)+Math.min(4,Object.keys(S.C).filter(t=>!S.C[t].dead&&S.C[t].rel>=40).length),5]},
 power:{t:'کشوری که کسی تهدیدش نمی‌کند',g:'۴۵ لشکر و ۱۰ پدافند',p:()=>[Math.min(45,S.U.filter(u=>u.o===S.me&&u.k==='div').length)+Math.min(10,S.R.reduce((a,x)=>a+(x.c===S.me?x.mb.filter(b=>b==='ad').length:0),0)),55]},
 know:{t:'نسل دانا',g:'۸ فناوری تازه از امروز',p:q=>[Object.keys(S.techs||S.tech||{}).length-q.t0,8]}};
E.legacy=function(){ st(); const q=S.leg; if(!q||!LEG[q.k]) return null; let p=[0,1]; try{ p=LEG[q.k].p(q); }catch(e){} return {t:LEG[q.k].t,g:LEG[q.k].g,p:clamp(p[0]/p[1],0,1),st:q.st||'open'}; };
function act3(){ if(S.legA||E.eraP()<0.66||(S.ends&&S.ends.length)) return; S.legA=1; const ks=Object.keys(LEG).sort(()=>rnd()-0.5).slice(0,3); E.queueEv({t:'پردهٔ آخر: میراث تو چیست؟',cat:'pol',big:1,x:'یک‌سوم راه مانده است. مورخی می‌پرسد: «بعد از شما چه می‌ماند؟» یکی را انتخاب کن و تا پایان به آن برس.',o:ks.map(k=>({t:LEG[k].t,e:{sat:1},tg:{bread:'bread',build:'build',peace:'deal',power:'arms',know:'sci'}[k],fx2:'rv:leg:'+k,note:LEG[k].g+'؛ ‎+۱۰ امتیاز کارنامه'}))}); }
function finale(){ if(S.finA||E.eraLeft()>230||E.eraP()>=1||(S.ends&&S.ends.length)) return; S.finA=1; const p=Math.round(winP()*100); E.queueEv({t:'رأی سرنوشت',cat:'pol',big:1,x:'پیش از نوروز آخر، کشور دربارهٔ این سال‌ها داوری می‌کند. جریان رقیب '+fa(Math.round((S.riv||{p:20}).p))+'٪ نیرو دارد و رضایت مردم '+fa(S.stat.sat)+'٪ است.',o:[
    {t:'رأی‌گیری آزاد',e:{},tg:'open',fx2:'rv:vote',note:'شانس بردن '+fa(p)+'٪؛ باخت یعنی پایان دولت'},{t:'ائتلاف پیش از رأی',e:{pp:-60,sup:-6},tg:'deal',fx2:'rv:coal',note:'می‌مانی، ولی ۸ امتیاز کارنامه را می‌دهی'},{t:'لغو رأی‌گیری',e:{sat:-14,sup:3},tg:'firm',fx2:'rv:nov',note:'خطر فروپاشی خیلی جلو می‌افتد'}]}); }
const fx5=E.fxExt; E.fxExt=function(k,a,b,c){ st(); if(k!=='rv') return fx5(k,a,b,c); const r=S.riv||(S.riv={p:20,s:0,cd:0,on:1}); const rev=n=>{ S.dg=S.dg||{}; const d=S.dg.rev=S.dg.rev||{t:0,on:0}; d.t=Math.min(148,d.t+n); };
  if(a==='debate'){ const w=S.stat.sat>=45; r.p=clamp(r.p+(w?-14:9),0,100); alert(w?'مناظره را بردی':'مناظره را باختی',w?'مردم کارنامه‌ات را از وعده‌های رقیب بیشتر پسندیدند.':'رقیب عددهای خودت را به رخت کشید.'); }
  if(a==='ban'){ r.p=clamp(r.p-8,0,100); (S.rvB=S.rvB||[]).push(S.day+300); }
  if(a==='cut') r.p=clamp(r.p-(+b||5),0,100);
  if(a==='stand') rev(45);
  if(a==='coal'){ r.p*=0.6; S.finC=1; if(S.pp<0) S.pp=0; }
  if(a==='nov'){ rev(90); S.finN=1; }
  if(a==='leg'){ const q={k:b,d:S.day,b0:S.R.reduce((x,y)=>x+(y.c===S.me?y.eb.filter(z=>z==='civ').length:0),0),t0:Object.keys(S.techs||S.tech||{}).length}; S.leg=q; }
  if(a==='vote'){ const p=winP(); if(rnd()<p){ r.p*=0.45; S.satAdj+=5; S.supAdj+=4; S.pp=Math.min(999,S.pp+40); S.voteW=1; log('رأی مردم با دولت بود'); alert('بردی','مردم به ماندن تو رأی دادند.'); } else { S.voteL=1; log('رأی مردم با رقیب بود'); if(E.lose) E.lose('vote'); else { rev(140); S.satAdj-=25; } } } };
/* ───────── ۴. قدرت سیاسی انبارشدنی نیست ───────── */
E.hooks.day.push(()=>{ st(); if(S.over) return; if(S.pp>220) S.pp-=(S.pp-220)*0.006; if(S.rvB&&S.rvB.length){ S.rvB=S.rvB.filter(d=>{ if(d>S.day) return true; if(S.riv) S.riv.p=clamp(S.riv.p+16,0,100); log('خشم فروخورده به جریان رقیب پیوست'); return false; }); }
  if(S.day%10===0){ act3(); finale(); const q=S.leg; if(q&&!q.st){ const L=E.legacy(); if(q.k!=='bread'&&q.k!=='peace'&&L.p>=1){ q.st='done'; log('میراث به سرانجام رسید: '+L.t); alert('میراث تو',L.t+' به سرانجام رسید.'); S.satAdj+=2; } } } });
E.hooks.month.push(()=>{ st(); if(S.over) return; idleMonth(); rivalMonth(); });
const sc5=E.score; E.score=function(){ const r=sc5(); st(); const L=E.legacy(); let x=0; if(L&&(L.st==='done'||L.p>=1)) x+=10; if(S.finC) x-=8; if(S.finN) x-=12; if(S.over&&S.over.k==='lose') x*=0.4; r.total=clamp(Math.round(r.total*0.93+x),0,100); return r; };
const rp5=E.report; E.report=function(){ const r=rp5(); r.leg=E.legacy(); r.riv=E.rival(); r.score=E.score(); return r; };
const ld5=E.load; E.load=function(o){ const s=ld5(o); S=s; if(s.actD==null) s.actD=s.day; return s; };
})();
