/* ایرانشهر ۱.۴ — نمایش هدف، خطر، پایان و کارنامه؛ پنجرهٔ تأیید، خانه‌های ذخیره، دکمهٔ برگشت و آموزش کوتاه */
(function(){
const E=window.ENG, D=window.GD, U=window.UI, REG=E.REG, fa=E.fa; const S=()=>U.getS();
const $=q=>document.querySelector(q), btn=U.btn;
const T=v=>E.money(v);
const mk=(id,cls,html)=>{ const d=document.createElement('div'); d.id=id; d.className=cls; d.hidden=true; d.innerHTML=html||''; document.body.appendChild(d); return d; };
const ls={get:k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:(k,v)=>{ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } }, del:k=>{ try{ localStorage.removeItem(k); }catch(e){} }};

/* ───── پنجرهٔ تأیید ───── */
const dlg=mk('dlg','ov','<div class="box" role="dialog" aria-modal="true"><h2></h2><p></p><div class="ex"></div><div class="bt"></div></div>');
let dst=null;
function ask(o){ const was=!S()||U.isPaused(); if(S()) U.pause(true); dst={o,was}; dlg.querySelector('h2').textContent=o.t; dlg.querySelector('p').textContent=o.x||''; dlg.querySelector('.ex').innerHTML=o.html||'';
  dlg.querySelector('.bt').innerHTML=o.b.map((b,i)=>'<button class="b '+(b[1]||'')+'" data-d="'+i+'">'+b[0]+'</button>').join(''); dlg.hidden=false; }
function dClose(){ if(!dst) return; const w=dst.was; dst=null; dlg.hidden=true; if(S()&&!w&&$('#ev').hidden) U.pause(false); }
dlg.addEventListener('click',e=>{ const b=e.target.closest('[data-d]'); if(!b){ if(e.target===dlg) dClose(); return; } const f=dst&&dst.o.b[+b.dataset.d][2]; dClose(); if(f) f(); });
U.ask=ask;
U.guard=function(a,go){ const p=a.split(':'), s=S(); if(!s) return false; let d=null;
  if(p[0]==='demo'){ const B=D.B[p[2]]; if(!B) return false; d=['تخریب '+B.n+'؟','این ساختمان در '+REG[+p[1]].n+' برای همیشه از بین می‌رود و پولش برنمی‌گردد. ساختن دوباره '+T(B.cost)+' و '+fa(B.t)+' روز می‌خواهد.','تخریب کن']; }
  else if(p[0]==='dip'&&p[2]==='war'){ const J=E.warJoiners(p[1]), c=s.C[p[1]], why=E.cbWhy&&E.cbWhy(p[1]);
    d=['اعلان جنگ به '+E.name(p[1])+'؟','جنگ با یک دکمه تمام نمی‌شود: صلح به رضایت هر دو طرف نیاز دارد.','اعلان جنگ',
      '<ul>'+(J.length?'<li class="neg">احتمالاً کنار او وارد جنگ می‌شوند: <b>'+J.map(E.name).join('، ')+'</b></li>':'<li>هم‌پیمانی که وارد جنگ شود دیده نمی‌شود.</li>')+
      '<li>'+(why?'بهانهٔ جنگ داری: '+why:'<span class="neg">بهانهٔ جنگ نداری؛ رضایت مردم و روابط جهانی افت می‌کند.</span>')+'</li>'+
      '<li>قدرت نظامی او '+fa(c.pow)+(c.trade?' · قرارداد تجاری‌ات قطع می‌شود':'')+'</li></ul>']; }
  else if(p[0]==='hzc') d=['بستن تنگهٔ هرمز؟',E.fa(E.hzCost('full'))+' قدرت سیاسی می‌برد. نفت گران می‌شود، ولی صادرات خود ایران هم نزدیک نصف می‌شود و آمریکا ممکن است برای باز کردن تنگه حمله کند.','تنگه را ببند'];
  else if(p[0]==='usb'){ const b=E.BASES&&E.BASES[+p[2]]; d=['حمله به پایگاه آمریکا؟',(b?'پایگاه «'+b.n+'» در '+E.name(b.t)+'. ':'')+'آمریکا ممکن است همان روز تلافی کند و تنش تا مرز جنگ بالا برود.','حمله کن']; }
  if(!d) return false; ask({t:d[0],x:d[1],html:d[3],b:[[d[2],'danger',go],['برگرد','ghost']]}); return true; };

/* ───── نشان هدف و خطر در نوار بالا ───── */
const pill=document.createElement('button'); pill.id='goal'; pill.type='button'; pill.setAttribute('aria-label','هدف‌ها و خطرها'); $('#speed').before(pill);
pill.innerHTML='<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15"/><circle class="v" cx="18" cy="18" r="15" pathLength="100"/></svg><span><b></b><small></small></span>';
const pv=pill.querySelector('.v'), pb=pill.querySelector('b'), ps=pill.querySelector('small'); let psig='';
const by=j=>E.jstr(j);
U.goalPill=function(){ const s=S(); if(!s||!s.goals) return; const dg=E.dangers()[0]; let sg,t,x,p,c='';
  if(dg){ t='خطر: '+dg.n; x=fa(dg.left)+' روز تا باخت'; p=dg.p; c='bad'; }
  else { const g=E.goalNow(); if(!g){ t='هدف‌ها'; x='همه بسته شده‌اند'; p=1; } else { t=(g.big?'هدف بزرگ: ':'هدف: ')+g.t; x='تا '+by(g.by)+' · '+g.txt; p=g.p; } }
  sg=t+x+p.toFixed(2)+c; if(sg===psig) return; psig=sg; pb.textContent=t; ps.textContent=x; pv.style.strokeDashoffset=100-p*100; pill.className=c; };
pill.addEventListener('click',()=>{ if(!S()) return; if(U.sheetKey()==='goals'){ U.closeSheet(); return; } U.openSheet('goals',U.sheets.goals); tourDid('goals'); });
const ICN={done:'✓',fail:'✗',skip:'–',open:''};
const goalRow=g=>'<div class="gl2 '+g.st+(g.big?' big':'')+'"><i>'+ICN[g.st]+'</i><div><b>'+g.t+'</b><em>'+g.d+'</em>'+(g.st==='open'?'<span class="bar"><i style="width:'+Math.round(g.p*100)+'%;background:#d6a72c"></i></span><small>'+g.txt+'</small>':'<small>'+(g.st==='done'?'انجام شد':g.st==='fail'?'از دست رفت':'پیش از این نسخه گذشته است')+(g.real?' · '+g.real:'')+'</small>')+'</div></div>';
U.sheets.goals=function(){ const L=E.goalList(), sc=E.score(); let h='';
  E.dangers().forEach(d=>{ h+='<div class="card dg"><div class="row"><b>خطر: '+d.n+'</b><span class="neg">'+fa(d.left)+' روز تا باخت</span></div><span class="bar"><i style="width:'+Math.round(d.p*100)+'%;background:#d23b3b"></i></span><p class="mut">'+d.why+' '+d.fix+'</p>'+
    btn('rescue:'+d.k,d.res,'',!!d.no)+'<div class="ad2">'+(d.no?'<span class="neg">'+d.no+'</span>':d.resd+'. هزینه: '+d.cost)+'</div></div>'; });
  h+='<div class="card">'+L.filter(g=>g.big).map(goalRow).join('')+'</div><h3>هدف‌های نزدیک (هر کدام ۳۰ قدرت سیاسی و رضایت بیشتر)</h3><div class="card">'+L.filter(g=>!g.big).map(goalRow).join('')+'</div>'+
    '<div class="card">'+U.row('اگر همین امروز تمام شود',fa(sc.total)+' از ۱۰۰ · '+sc.rank)+U.row('پایان این دوره',by(E.endJ()))+'<p class="mut">باخت سه راه دارد: سقوط تهران، بدهی سنگین یک‌ساله، یا رضایت زیر ۲۰٪ برای چند ماه. پیش از هر کدام هشدار و راه نجات می‌آید.</p></div>';
  return ['هدف‌ها و خطرها',h]; };
U.acts.goals=()=>{ U.openSheet('goals',U.sheets.goals); return true; };
U.acts.rescue=p=>{ const e=E.rescue(p[1]); if(!e){ U.toast('راه نجات اجرا شد'); U.mapChanged(); } return e; };

/* ───── خانه‌های ذخیره ───── */
const K=U.KEY, MK=K+'-meta', SL=['s1','s2','s3']; const key=k=>k==='a'?K:K+'-'+k;
const meta=()=>{ try{ return JSON.parse(ls.get(MK))||{}; }catch(e){ return {}; } };
const NM={a:'ذخیرهٔ خودکار',s1:'خانهٔ ۱',s2:'خانهٔ ۲',s3:'خانهٔ ۳',cp:'آغاز آخرین بحران'};
const mOf=s=>({e:s.era, d:E.jstr(E.jdate()), n:s.day, sat:Math.round(s.stat?s.stat.sat:0), o:s.over?s.over.k:'' });
U.saveMeta=k=>{ const m=meta(); m[k]=mOf(S()); ls.set(MK,JSON.stringify(m)); };
function put(k){ if(!S()) return false; if(!ls.set(key(k),JSON.stringify(E.save()))){ U.toast('ذخیره نشد: حافظهٔ دستگاه پر است. یک خانه را پاک کن.'); return false; } U.saveMeta(k); return true; }
const has=k=>!!ls.get(key(k));
const read=k=>{ try{ return JSON.parse(ls.get(key(k))); }catch(e){ return null; } };
function info(k){ const m=meta()[k]; if(m) return U.eraName(m.e)+' · '+m.d+' · رضایت '+fa(m.sat)+'٪'+(m.o==='lose'?' · باخته':''); const s=read(k); return s?U.eraName(s.era)+' · روز '+fa(s.day):''; }
function loadK(k){ const s=read(k); if(!s){ U.toast('این بازی خوانده نشد'); return; } hideOver(); dst=null; dlg.hidden=true; const go=()=>U.boot(s); U.loadGame?U.loadGame(go,'load'):go(); }
const slotRow=(k,ro)=>{ const h=has(k); return '<div class="off"><div><b>'+NM[k]+'</b><em>'+(h?info(k):'خالی')+'</em></div><span class="sb">'+(ro||k==='a'||k==='cp'?'':btn('slput:'+k,'ذخیره','sm'))+(h?btn('slget:'+k,'بازکردن','sm ghost'):'')+'</span></div>'; };
U.sheets.slots=()=>['ذخیره و بازی‌های ذخیره‌شده','<div class="card">'+SL.map(k=>slotRow(k)).join('')+'</div><div class="card">'+slotRow('a')+(has('cp')?slotRow('cp'):'')+'</div><p class="mut">ذخیره روی همین دستگاه می‌ماند. ذخیرهٔ خودکار هر چند روز و سر هر تصمیم تازه می‌شود.</p>'];
U.acts.slots=()=>{ U.openSheet('slots',U.sheets.slots); return true; };
U.acts.slput=p=>{ const k=p[1], go=()=>{ if(put(k)) U.toast('در '+NM[k]+' ذخیره شد'); U.renderSheet(); }; if(has(k)) ask({t:'جایگزین شود؟',x:'در '+NM[k]+' این بازی هست: '+info(k)+'. ذخیرهٔ تازه جایش را می‌گیرد.',b:[['جایگزین کن','danger',go],['برگرد','ghost']]}); else go(); return true; };
U.acts.slget=p=>{ const k=p[1]; if(!S()||!$('#start').hidden){ loadK(k); return true; } ask({t:'این بازی باز شود؟',x:info(k)+'. اگر بازی الان را می‌خواهی، اول در یک خانه ذخیره‌اش کن.',b:[['باز کن','',()=>{ U.closeSheet(); loadK(k); }],['برگرد','ghost']]}); return true; };
// صفحهٔ آغاز: دکمهٔ بازی‌های ذخیره‌شده و هشدار پیش از پاک شدن ذخیرهٔ خودکار
U.startExtra=function(sv){ const any=SL.concat('cp').filter(has); const e=$('#start .eras'); const c=e.querySelector('.cont span'); if(c&&meta().a) c.textContent=info('a'); if(!any.length||e.querySelector('.svd')) return;
  const b=document.createElement('button'); b.className='era svd'; b.innerHTML='<b>بازی‌های ذخیره‌شده</b><span>'+fa(any.length)+' بازی</span>'; b.onclick=()=>{ ask({t:'بازی‌های ذخیره‌شده',html:any.map(k=>slotRow(k,1)).join(''),b:[['بستن','ghost']]}); }; const f=e.querySelector('.cont'); f?f.after(b):e.prepend(b); };
U.beforeNew=function(go){ const m=meta().a, sv=has('a'); if(!sv||(m&&(m.o==='lose'||m.n<30))){ go(); return; } const free=SL.find(k=>!has(k));
  const b=[]; if(free) b.push(['نگه‌دار و شروع کن','',()=>{ const v=ls.get(K); if(v&&ls.set(key(free),v)){ const M=meta(); if(M.a) M[free]=M.a; ls.set(MK,JSON.stringify(M)); U.toast('بازی قبلی به '+NM[free]+' رفت'); } go(); }]);
  b.push(['پاک کن و شروع کن','danger',go],['برگرد','ghost']); ask({t:'بازی قبلی چه شود؟',x:'بازی تازه جای ذخیرهٔ خودکار را می‌گیرد: '+info('a')+'.'+(free?'':' هر سه خانه پر است.'),b}); };

/* ───── پایان و کارنامه ───── */
const over=mk('over','ov','<div class="box"></div>');
const hideOver=()=>{ over.hidden=true; };
function chart(H){ if(!H||H.length<3) return ''; const W=300,h=92, n=H.length, X=i=>W-(i/(n-1))*W; // راست به چپ: گذشته سمت راست
  const mx=Math.max(60,...H.map(r=>r[4])); const L=(k,m)=>H.map((r,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+(h-6-Math.min(1,r[k]/m)*(h-14)).toFixed(1)).join('');
  return '<svg class="ch" viewBox="0 0 '+W+' '+h+'" preserveAspectRatio="none" aria-hidden="true"><path class="g" d="M0 '+(h-6)+'H'+W+'"/><path class="s" pathLength="1" d="'+L(1,100)+'"/><path class="f" pathLength="1" d="'+L(4,mx)+'"/></svg><div class="lg"><span><i class="s"></i>رضایت</span><span><i class="f"></i>تورم</span><small>از روز اول (راست) تا پایان (چپ)</small></div>'; }
U.chart=chart;
function showOver(){ const s=S(); if(!s||!s.over) return; U.pause(true); U.closeSheet(); $('#ev').hidden=true; tourEnd(); const R=E.report(), o=R.over, sc=R.score, lose=o.k==='lose';
  const ttl=lose?'باختی: '+E.whyN(o.why):o.k==='world'?'جهان زیر یک پرچم':'پایان دوره';
  let h='<div class="c1"><span class="cat">'+E.jstr(o.j)+' · '+fa(Math.max(1,Math.round(R.days/365)))+' سال</span><h2>'+ttl+'</h2>'+(R.end&&R.end.n?'<div class="edn"><b>'+R.end.n+'</b>'+R.end.x+'</div>':'')+(o.txt?'<p>'+o.txt+'</p>':'')+
    '<div class="sc"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52"/><circle class="v" cx="60" cy="60" r="52" pathLength="100"/></svg><b>۰</b><span><i>'+sc.rank+'</i>'+sc.say+'</span></div>'+chart(R.hist)+(U.overExtra?U.overExtra(R):'')+
    '<div class="bt">'+(lose?(has('cp')?btn('ov:cp','برگشت به آغاز بحران',''):'')+btn('ov:new','بازی تازه',has('cp')?'ghost':''):btn('ov:go',o.k==='world'?'ادامه بده':'ده سال دیگر ادامه بده','')+btn('ov:new','بازی تازه','ghost'))+btn('ov:map','نگاه به نقشه','ghost')+'</div></div>'+
    '<div class="c2">'+(U.overMem?U.overMem(R):'')+'<table><tr><th></th><th>دولت تو</th><th>'+(R.real?'تاریخ، '+R.real:'روز اول')+'</th></tr>'+R.rows.map(r=>'<tr><td>'+r[0]+'</td><td><b>'+r[1]+'</b></td><td>'+(R.real?r[2]:r[2].replace('روز اول ',''))+'</td></tr>').join('')+'</table>'+R.goals.map(g=>'<div class="gl3 '+g.st+(g.big?' big':'')+'"><i>'+(ICN[g.st]||'–')+'</i><span>'+g.t+(g.big?' <small>هدف بزرگ</small>':'')+'</span></div>').join('')+'</div>';
  const b=over.querySelector('.box'); b.className='box '+(lose?'lose':sc.total>=66?'good':''); b.innerHTML=h; over.hidden=false; b.scrollTop=0; U.onEnding&&U.onEnding(R);
  const v=b.querySelector('.sc .v'), n=b.querySelector('.sc b'), t0=performance.now(); const run=()=>{ const q=Math.min(1,(performance.now()-t0-350)/1300); if(q>0){ const e=1-Math.pow(1-q,4); n.textContent=fa(Math.round(sc.total*e)); v.style.strokeDashoffset=100-sc.total*e; } if(q<1&&!over.hidden) requestAnimationFrame(run); }; requestAnimationFrame(run); }
E.onOver=()=>{ U.skipStop(); if(U.saveGame) U.saveGame(true); setTimeout(showOver,50); };
U.acts.ov=p=>{ if(p[1]==='map'){ hideOver(); U.toast('برای دیدن کارنامه نشان هدف را بزن'); return true; }
  if(p[1]==='cp'){ loadK('cp'); return true; }
  if(p[1]==='new'){ hideOver(); U.showStart(); return true; }
  if(p[1]==='go'){ const e=E.cont(); if(e) return e; hideOver(); U.saveGame(true); U.topbar(); U.pause(false); U.toast('ده سال تازه با هدف‌های تازه آغاز شد'); return true; } };
pill.addEventListener('click',()=>{ if(S()&&S().over) showOver(); });

/* ───── هشدارها، «تا اتفاق بعدی» و نقطهٔ برگشت ───── */
const oa=E.onAlert; E.onAlert=(t,x)=>{ oa&&oa(t,x); U.skipStop(); };
// نسخهٔ آغاز بحران؛ اگر همان بحران قطع و وصل شود، نسخهٔ قدیمی‌تر می‌ماند
E.onDanger=()=>{ U.skipStop(); setTimeout(()=>{ const s=S(); if(!s||s.over) return; const m=meta().cp; if(m&&m.e===s.era&&m.n<=s.day&&s.day-m.n<200) return; put('cp'); },0); };
E.onGoal=()=>{ if(U.sheetKey()==='goals') U.renderSheet(); };

/* ───── دکمهٔ برگشت گوشی ───── */
U.back=function(){ if(!dlg.hidden){ dClose(); return true; } if(!over.hidden){ U.acts.ov(['ov','map']); return true; } if(!$('#start').hidden) return false; if(!S()) return false;
  if(tour){ tourEnd(1); return true; } if(U.sheetKey()){ U.closeSheet(); if(U.sel()&&!U.sel().units) U.clearSel(); return true; } if(U.hasTarget()){ U.endTarget(); return true; } if(U.sel()&&U.sel().units){ U.clearSel(); return true; }
  if(!$('#ev').hidden){ U.toast('اول تصمیم بگیر؛ بازی ذخیره شده است'); return true; }
  ask({t:'از بازی بیرون می‌روی؟',x:'بازی ذخیره می‌شود و از همین روز ادامه پیدا می‌کند.',b:[['ذخیره و خروج','',()=>U.act('menu')],['ادامهٔ بازی','ghost']]}); return true; };
try{ history.replaceState({ir:0},''); history.pushState({ir:1},''); window.addEventListener('popstate',()=>{ if(U.back()) history.pushState({ir:1},''); else history.back(); }); }catch(e){}
document.addEventListener('keydown',e=>{ if(e.key==='Escape') U.back(); });

/* ───── آموزش کوتاه ───── */
const TK='iranshahr-guide'; let tour=null, held=null; /* کلید تازه: کسی که راهنمای نسخه‌های پیش را دیده، این یکی را هم می‌بیند */
const card=mk('tour','','<div class="tx"></div><div class="tb"><span class="dots"></span><button class="b xs ghost" data-t="skip">رد کردن راهنما</button><button class="b xs" data-t="next"></button></div>');
const bg=mk('tourbg','','');
const STEPS=[
 {k:'hi', q:null, t:'به ایرانشهر خوش آمدی', x:'از امروز کشور دست توست. راهنما یک دقیقه طول می‌کشد: اولین نبرد، ساختن، پژوهش و برگه‌ها. هر جا خواستی ردش کن.', on:()=>U.closeSheet(), done:'شروع راهنما'},
 {k:'fight', q:null, t:'اولین نبرد', x:'', on:()=>fightOn()},
 {k:'goals', q:'#goal', t:'این هدف توست', x:'هر دوره چند هدف کوتاه و یک هدف بزرگ دارد. رویش بزن و ببین.', done:'دیدم'},
 {k:'build', q:null, t:'یک استان را بساز', x:'روی هر استان ایران بزن و کارخانهٔ اقتصادی بساز. درآمد فردا از همین‌جا می‌آید.', on:()=>{ U.closeSheet(); U.setMode(1); if(E.focusIran) E.focusIran(); }},
 {k:'res', q:'#tabs [data-tab="res"]', t:'یک پژوهش آغاز کن', x:'برگهٔ پژوهش را باز کن و یکی را انتخاب کن. عدد روی زبانه یعنی جای خالی داری.', on:()=>U.closeSheet()},
 {k:'t1', q:'#tabs [data-tab="gov"],#tabs [data-tab="eco"]', t:'دولت و اقتصاد', x:'وزیرها، قانون‌ها و برنامه‌های سیاسی در برگهٔ دولت‌اند؛ نفت، بودجه و کارخانه‌ها در برگهٔ اقتصاد.', on:()=>U.closeSheet()},
 {k:'t2', q:'#tabs [data-tab="mil"],#tabs [data-tab="dip"],#tabs [data-tab="int"]', t:'این سه برگه هم باز شد', x:'نظامی برای ساختن لشکر، دیپلماسی برای تجارت و دوستی، اطلاعات برای کارهای پنهان. حالا همه‌چیز در دست توست.', on:()=>{ U.closeSheet(); U.tabsOpen&&U.tabsOpen(); }},
 {k:'next', q:'#next', t:'حالا زمان را جلو ببر', x:'این دکمه روزها را تا اتفاق بعدی جلو می‌برد. هر وقت خواستی با ❚❚ بایست.', on:()=>U.closeSheet()}];
let hi=null;
/* نبرد آموزشی: دو حلقه روی نقشه جای لمس را نشان می‌دهد */
const pinA=mk('tpinA','tpin','<i></i><span></span>'), pinB=mk('tpinB','tpin bad','<i></i><span></span>'); let fT=null, fGo=false, fit=null;
const fightCan=()=>{ const s=S(); return !!E.tutStart&&!!s&&(!!s.tut||(!E.wars4().length&&s.C.REB.st!=='war')); };
const fTx=(t,x,n)=>{ card.querySelector('.tx').innerHTML='<b>'+t+'</b><p>'+x+'</p>'; const b=card.querySelector('[data-t=next]'); b.hidden=!n; if(n) b.textContent=n; };
function fightOn(){ U.closeSheet(); U.clearSel(); fGo=false; const t=E.tutStart(); if(!t) return false; const R=E.REG, A=R[t.from], B=R[t.r]; U.mapChanged(); U.setMode(3); const [vw,vh]=U.vw();
  /* قاب خالی کنار کارت آموزش؛ چون دوربین کج است، چند بار سنجیده و جابه‌جا می‌شود */
  const wide=vw>vh, fr=wide?[290,vh<480?120:170,vw-110,vh-85]:[60,370,vw-90,vh-130], cx=(fr[0]+fr[2])/2, cy=(fr[1]+fr[3])/2; U.cam.z=16; U.cam.x=(A.lx+B.lx)/2; U.cam.y=(A.ly+B.ly)/2;
  fit={A,B,cx,cy,w:fr[2]-fr[0],h:fr[3]-fr[1],n:16}; document.body.classList.add('tfight'); U.setDirty();
  STEPS[tour.i].x='گروهی مسلح <u>'+B.n+'</u> را گرفته. اول نشان سربازهایت در <u>'+A.n+'</u> را لمس کن، بعد خود '+B.n+' را.'; clearInterval(fT); fT=setInterval(fightTick,90); return true; }
function fitStep(){ const f=fit, a=U.toS(f.A.lx,f.A.ly), b=U.toS(f.B.lx,f.B.ly), q=Math.min(f.w/Math.max(1,Math.abs(a[0]-b[0])),f.h/Math.max(1,Math.abs(a[1]-b[1]))), ex=(a[0]+b[0])/2-f.cx, ey=(a[1]+b[1])/2-f.cy; if(--f.n<0||(q>=.98&&Math.hypot(ex,ey)<5)){ fit=null; return; }
  U.cam.x+=ex/U.cam.z*.75; U.cam.y+=ey/U.cam.z*.75; if(q<1) U.cam.z=Math.max(6.2,U.cam.z*Math.max(.7,q*.98)); U.setDirty(); }
function fightTick(){ const s=S(), t=s&&s.tut; if(!tour||!t){ fightOff(); return; } if(fit) fitStep(); const q=U.sel(), on=q&&q.units, R=E.REG, ev=!$('#ev').hidden; const put=(p,i,dy,tx,show)=>{ p.hidden=!show||ev||!!U.sheetKey(); if(p.hidden) return; const a=U.toS(R[i].lx,R[i].ly); p.style.transform='translate('+a[0].toFixed(1)+'px,'+(a[1]+dy).toFixed(1)+'px)'; p.lastChild.textContent=tx; };
  put(pinA,t.from,18,'۱. سربازها',!fGo&&!on); put(pinB,t.r,0,fGo?'':'۲. حمله',fGo||on); }
function fightOff(){ fit=null; document.body.classList.remove('tfight'); clearInterval(fT); fT=null; pinA.hidden=pinB.hidden=true; card.querySelector('[data-t=next]').hidden=false; }
const or0=E.order; E.order=function(u,i){ const e=or0.apply(E,arguments); const s=S(); if(!e&&tour&&!fGo&&s&&s.tut&&s.tut.r===i&&STEPS[tour.i].k==='fight'){ fGo=true; setTimeout(()=>{ if(!tour||!fGo) return; const n=S().tut?E.REG[S().tut.r].n:''; fTx('نیروها درگیر شدند','زمان را راه انداختم. قدرت و روحیهٔ لشکر نتیجهٔ نبرد '+n+' را می‌سازد.',null); const b=$('#speed [data-s="2"]'); b?b.click():U.pause(false); },60); } return e; };
E.onTut=k=>{ if(!tour||STEPS[tour.i].k!=='fight') return; fightOff(); fGo=false; U.pause(true); U.mapChanged(); U.topbar(); fTx(k==='win'?'پیروزی!':'آرامش برگشت',k==='win'?'استان آزاد شد: ۱۵ قدرت سیاسی و دو واحد رضایت گرفتی. لشکرها به پادگانشان برمی‌گردند. در جنگ واقعی هم همین دو لمس کافی است؛ منطقهٔ قرمز یعنی حمله.':'نیروی محلی گروه مسلح را بیرون کرد.','ادامه'); };
const hiOff=()=>{ if(hi) hi.forEach(e=>e.classList.remove('hi')); hi=null; };
function tourShow(){ hiOff(); if(STEPS[tour.i].k==='fight'&&!fightCan()) tour.i++; let s=STEPS[tour.i]; if(s.on&&s.on()===false){ s=STEPS[++tour.i]; s.on&&s.on(); } if(s.q){ hi=[...document.querySelectorAll(s.q)]; hi.forEach(e=>e.classList.add('hi')); } const wel=s.k==='hi'; card.classList.toggle('wel',wel); bg.hidden=!wel;
  card.querySelector('.tx').innerHTML='<b>'+s.t+'</b><p>'+s.x+'</p>'; card.querySelector('.dots').innerHTML=STEPS.map((q,i)=>'<i class="'+(i<tour.i?'d':i===tour.i?'c':'')+'"></i>').join(''); card.querySelector('[data-t=next]').textContent=tour.i===STEPS.length-1?'تمام':s.k==='hi'?s.done:s.k==='fight'&&S().tut?'خودت حمله کن':'بعدی'; card.hidden=true; void card.offsetWidth; card.hidden=false; }
function tourStart(i){ if(!S()||S().over) return; if(!held&&E.pendingEvent){ held=E.pendingEvent; E.pendingEvent=null; } $('#ev').hidden=true; U.pause(true); tour={i:i||0}; tourShow(); } /* تصمیم روز اول تا پایان راهنما صبر می‌کند */
const sv0=E.save; E.save=function(){ const s=sv0.apply(E,arguments); if(held&&!s.pend) s.pend=held; return s; };
const xe0=E.extEvents; E.extEvents=function(){ return tour?true:xe0?xe0.apply(E,arguments):false; };
const drop=()=>{ held=null; }; E.hooks.newGame.push(drop); E.hooks.load.push(drop);
function tourEnd(say){ if(!tour) return; fightOff(); if(S()&&S().tut&&E.tutEnd){ E.tutEnd(false); U.mapChanged(); } const fin=tour.i>=STEPS.length-1; tour=null; card.hidden=bg.hidden=true; hiOff(); const s=S();
  if(fin||say) ls.set(TK,'1'); if(s&&s.gd&&(fin||say)){ delete s.gd; if(fin&&!s.over){ s.pp+=30; U.toast('راهنما تمام شد: ۳۰ قدرت سیاسی هدیه'); U.topbar(); } } if(say) U.toast('راهنما از منوی ☰ دوباره باز می‌شود'); if(U.tabsOpen) U.tabsOpen(!fin);
  if(held&&s&&!s.over&&(fin||say)){ const h=held; held=null; if(!E.pendingEvent) E.pendingEvent=h; U.showEvent(); } }
function tourDid(k){ if(!tour||STEPS[tour.i].k!==k) return; if(k==='goals') return; if(tour.i>=STEPS.length-1){ tourEnd(); return; } tour.i++; setTimeout(()=>{ if(tour) tourShow(); },k==='next'?0:900); }
card.addEventListener('click',e=>{ const b=e.target.closest('[data-t]'); if(!b||!tour) return; if(b.dataset.t==='skip'){ tour.i=Math.min(tour.i,STEPS.length-2); tourEnd(1); if($('#ev').hidden) U.pause(false); return; } if(STEPS[tour.i].k==='fight'&&S().tut){ if(!fGo){ const t=S().tut; U.clearSel(); S().U.forEach(u=>{ if(u.o==='IRN'&&u.k==='div'&&u.r===t.from&&!u.path.length) E.order(u,t.r); }); } return; } if(tour.i>=STEPS.length-1){ tourEnd(); if($('#ev').hidden) U.pause(false); return; } tour.i++; tourShow(); });
U.acts.tour=()=>{ U.closeSheet(); tourStart(1); return true; };
const b0=E.build; E.build=function(){ const e=b0.apply(E,arguments); if(!e) tourDid('build'); return e; };
if(E.startRes){ const r0=E.startRes; E.startRes=function(){ const e=r0.apply(E,arguments); if(!e) tourDid('res'); return e; }; }
const sk0=U.skip; U.skip=function(){ if(tour&&STEPS[tour.i].k==='next') tourDid('next'); sk0(); };
/* راهنما پیش از هر چیز دیگر می‌آید؛ اگر بازی وسط راهنما بسته شده باشد، با بار کردن دوباره می‌آید */
const gOn=()=>!ls.get(TK); E.hooks.newGame.push(s=>{ if(gOn()) s.gd=1; else delete s.gd; });
U.onBoot=function(saved){ hideOver(); if(tour){ fightOff(); tour=null; hiOff(); } card.hidden=bg.hidden=true; U.goalPill(); const s=S(); if(s.over){ showOver(); return; } if(s.gd) tourStart(0); if(!saved) U.saveGame(true); };
/* کلید راهنما در صفحهٔ آغاز */
const gb=document.createElement('button'); gb.className='gsel'; const gdraw=()=>{ gb.classList.toggle('on',gOn()); gb.innerHTML='<i></i><span><b>راهنمای آغاز بازی</b><small>'+(gOn()?'روشن: بازی تازه با راهنما و یک نبرد کوچک آغاز می‌شود':'خاموش: برای دیدن راهنما روشنش کن')+'</small></span>'; };
gb.onclick=()=>{ gOn()?ls.set(TK,'1'):ls.del(TK); gdraw(); }; const se0=U.startExtra; U.startExtra=function(){ se0.apply(U,arguments); gdraw(); const p=$('#start .eras .era.pic'); if(p) p.before(gb); };
if(!$('#start').hidden) U.startExtra();
})();
