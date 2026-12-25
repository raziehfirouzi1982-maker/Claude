/* ایرانشهر — مرتب‌سازی برگه‌ها، دو نهاد اطلاعاتی، و قدرت سیاسی برای کارهای سیاسی (دور ۴)
   بعد از core6ui.js و پیش از icons.js بارگذاری شود. */
(function(){
const E=window.ENG, D=window.GD, U=window.UI||{}; if(!E||!D) return;
const S=()=>E.S?E.S():(U.getS&&U.getS());
const fa=E.fa, HAS_DOM=typeof document!=='undefined';

/* ───── ۱. دو نهاد اطلاعاتی: وزیر اطلاعات و رئیس اطلاعات سپاه ───── */
const ins=(after,o)=>{ if(D.SLOTS.some(s=>s.id===o.id)) return; const i=D.SLOTS.findIndex(s=>s.id===after); D.SLOTS.splice(i<0?D.SLOTS.length:i+1,0,o); };
ins('int',{id:'intm', n:'وزیر اطلاعات'});
ins('irgc',{id:'irgci', n:'رئیس اطلاعات سپاه'});
Object.assign(D.TRAITS,{
 ci:{n:'ضدجاسوس', d:'توان ضدجاسوسی ‎+۱۵٪', m:{cint:0.15, counter:0.05}},
 ops:{n:'عملیاتی', d:'عملیات برون‌مرزی ‎+۱۰٪', m:{spy:0.1}},
 axis:{n:'محورگرا', d:'رشد گروه‌های همسو ‎+۲۰٪', m:{prox:0.2}},
 recon:{n:'شناسایی', d:'شناسایی نظامی ‎+۲۰٪', m:{recon:0.2, spy:0.04}}
});
D.SLOT_TRAITS.intm=['ci','sec']; D.SLOT_TRAITS.irgci=['ops','axis','recon'];
// متصدیان واقعی در آغاز هر دوره (۱۴۰۵: هر دو سمت پس از جنگ خالی مانده است)
const START={e57:{intm:null, irgci:null}, e84:{intm:'غلامحسین محسنی اژه‌ای', irgci:'غلامحسین رمضانی'},
 e01:{intm:'اسماعیل خطیب', irgci:'حسین طائب'}, free:{intm:null, irgci:null}};
const POOLS={e57:{intm:['محمد محمدی ری‌شهری','علی فلاحیان'], irgci:['علی‌محمد بشارتی','رضا سیف‌اللهی']},
 e84:{intm:['غلامحسین محسنی اژه‌ای','علی یونسی','حیدر مصلحی'], irgci:['غلامحسین رمضانی','اسماعیل قاآنی','حسین طائب']},
 e01:{intm:['اسماعیل خطیب','محمود علوی'], irgci:['حسین طائب','محمد کاظمی']},
 free:{intm:['محمود علوی','حیدر مصلحی','غلامحسین محسنی اژه‌ای'], irgci:['حسین طائب']}};
for(const e in POOLS){ D.POOL[e]=D.POOL[e]||{}; Object.assign(D.POOL[e],POOLS[e]); }
const AT=(slot,n)=>{ if(!n) return; const s=S(); const L=D.SLOT_TRAITS[slot]; let h=0; for(const ch of n) h=(h*31+ch.charCodeAt(0))>>>0; s.cabTr[n]=L[h%L.length]; };
function setup(s){ const st=START[s.era]||START.free; for(const k of ['intm','irgci']) if(!(k in s.cab)){ s.cab[k]=st[k]; AT(k,st[k]); }
  if(s.era!=='e57') s.moisF=1; s.ppV=4; }
E.hooks.newGame.push(setup); E.hooks.load.push(s=>{ if(!('ppV' in s)) setup(s); });
// وزارت اطلاعات در مرداد ۱۳۶۲ ساخته شد؛ در دورهٔ ۵۷ بازیکن می‌تواند زودتر بسازدش
E.moisCan=()=>{ const s=S(); if(s.moisF) return 'ساخته شده'; if(E.jdate()[0]<1359) return 'از ۱۳۵۹ ممکن است'; if(s.pp<30) return 'قدرت سیاسی کافی نیست (۳۰)'; return null; };
E.moisFound=function(free){ const s=S(); if(!free){ const e=E.moisCan(); if(e) return e; s.pp-=30; }
  s.moisF=1; const n=POOLS.e57.intm[0]; s.cab.intm=n; AT('intm',n); s.supAdj=(s.supAdj||0)+1; E.log&&E.log('وزارت اطلاعات تأسیس شد؛ وزیر: '+n,'pol'); E.recalc&&E.recalc(); return null; };
const guardSlot=(f,name)=>function(slot){ const s=S(); if(slot==='intm'&&!s.moisF) return 'وزارت اطلاعات هنوز ساخته نشده'; if(slot==='irgci'&&!s.cab.irgc&&s.era==='e57') return 'سپاه هنوز فرمانده ندارد'; return f.apply(this,arguments); };
E.appoint=guardSlot(E.appoint); E.dismiss=guardSlot(E.dismiss);

/* ───── ۲. قدرت سیاسی ───── */
// کار سیاسی: هزینهٔ کمتر ولی باقی. اقدام نظامی: ۱. کار اقتصادی و اطلاعاتی: بدون قدرت سیاسی (با پول و زمان).
const setPP=(T,k,v)=>{ if(T&&T[k]) T[k].pp=v; };
setPP(D.OIL_ACTS,'flood',0); setPP(D.OIL_ACTS,'hormuz',40);
if(D.OIL_ACTS&&D.OIL_ACTS.opec&&D.OIL_ACTS.opec.pp>15) D.OIL_ACTS.opec.pp=15;
const MCD={up:15, cut:60, bond:60, fx:45};
for(const k in (D.MON_ACTS||{})){ D.MON_ACTS[k].pp=k==='up'?10:0; if(!D.MON_ACTS[k].days) D.MON_ACTS[k].cd=MCD[k]||30; } // به‌جای قدرت سیاسی، فاصلهٔ زمانی
const OPSV={reveal:0, steal:0, sabot:0, cyber:0, unrest:20, cb:20, coup:50};
for(const k in OPSV) setPP(D.OPS,k,OPSV[k]);
const NEW={ setLaw:()=>25, appoint:()=>20, dismiss:()=>10, fdi:()=>10, setCmd:()=>1, maneuver:()=>1, drill:()=>1, fireMissiles:()=>1, pjStart:()=>0,
  netStart:()=>0, hire:()=>0, raidBase:()=>1, strikeBase:()=>1, strikeFleet:()=>1, printMoney:()=>0, fabCB:()=>30, closeHormuz:()=>E.hzCost('full'),
  pxAct:(t,k)=>k==='pol'?15:k==='mil'?1:0, diplo:(t,a)=>({improve:20, trade:20, ally:45})[a] };
const CAN=['pjCan','drillCan','hzCan'];
const BIG=1e6;
function rewire(){ for(const n in NEW){ const f=E[n]; if(typeof f!=='function'||f.__pp) continue;
  const g=function(...a){ const s=S(); if(!s) return f.apply(this,a); const c=NEW[n](...a); if(c==null) return f.apply(this,a);
    if(s.pp<c) return 'قدرت سیاسی کافی نیست ('+fa(c)+')'; const p0=s.pp; s.pp+=BIG; let r;
    try{ r=f.apply(this,a); } finally { const spent=p0+BIG-s.pp; s.pp=(typeof r==='string')?p0:(spent>0||n==='fireMissiles'?p0-c:s.pp-BIG); } return r; };
  g.__pp=1; E[n]=g; }
  CAN.forEach(n=>{ const f=E[n]; if(typeof f!=='function'||f.__pp) return; const g=function(...a){ const s=S(); if(!s) return f.apply(this,a);
    const c=n==='pjCan'?0:n==='hzCan'?E.hzCost('full'):1; if(s.pp<c) return 'قدرت سیاسی کافی نیست ('+fa(c)+')'; s.pp+=BIG; try{ return f.apply(this,a); } finally { s.pp-=BIG; } }; g.__pp=1; E[n]=g; }); }
rewire();
// دستور حملهٔ هوایی یا محاصره: یک بار برای هر دستور، نه برای هر اسکادران
E.milPP=()=>{ const s=S(); if(s.pp<1) return 'قدرت سیاسی کافی نیست (۱)'; s.pp-=1; return null; };
{ const ma=E.monAct; if(ma) E.monAct=function(k){ const s=S(), A=D.MON_ACTS[k]; s.monC=s.monC||{}; if(A&&A.cd&&(s.monC[k]||0)>s.day) return 'این سیاست '+fa(s.monC[k]-s.day)+' روز دیگر دوباره ممکن است'; const r=ma.apply(this,arguments); if(r==null&&A&&A.cd) s.monC[k]=s.day+A.cd; return r; }; }
{ const pm=E.printMoney; if(pm) E.printMoney=function(){ const s=S(); if((s.prC||0)>s.day) return 'چاپ پول دوباره '+fa(s.prC-s.day)+' روز دیگر'; const r=pm.apply(this,arguments); if(r==null) s.prC=s.day+30; return r; }; }
// درآمد: پایه + حامیان + رضایت؛ هرچه انباشته‌تر، درآمد کمتر و در سقف ۴۰۰ صفر
E.PPMAX=400;
E.ppParts=function(){ const s=S(); const sat=(s.stat&&s.stat.sat)||0, sup=s.sup||0, m=1+(E.mod?E.mod('pp'):0);
  const cab=['head','for','int','intm'].filter(k=>s.cab[k]).length*0.05;
  const base=(0.55+sup*0.025)*m*Math.max(0,1-s.pp/E.PPMAX);
  const extra=(0.3+Math.max(0,sat-40)*0.015+sup*0.008+cab)*m*Math.max(0,1-s.pp/E.PPMAX);
  return {base, extra, sat:Math.max(0,sat-40)*0.015*m, sup:(0.025+0.008)*sup*m, day:base+extra}; };
E.hooks.day.push(()=>{ const s=S(); if(!s||s.over) return; const P=E.ppParts(); s.pp+=P.extra; if(s.pp>220) s.pp+=(s.pp-220)*0.006; s.pp=Math.min(E.PPMAX,s.pp); });
E.hooks.load.push(s=>{ s.pp=Math.min(E.PPMAX,s.pp); });

/* ───── ۳. رابط: برگه‌های مرتب ───── */
if(!HAS_DOM||!U.sheets) return;
const NO={}; document.addEventListener('error',e=>{ const t=e.target; if(t&&t.tagName==='IMG'&&t.dataset.fb){ NO[t.dataset.k]=1; t.src='ic/'+t.dataset.fb+'.webp'; delete t.dataset.fb; } },true);
const IC=(n,fb)=>fb&&!NO[n]?'<img class="ic sg" src="ic3/'+n+'.webp" data-k="'+n+'" data-fb="'+fb+'" alt="">':'<img class="ic sg" src="ic/'+(fb||n)+'.webp" alt="">';
const segbar=(cur,L,act)=>'<div class="seg seg2">'+L.map(([k,n,ic])=>'<button class="'+(cur===k?'on':'')+'" data-act="'+act+':'+k+'">'+(ic||'')+n+'</button>').join('')+'</div>';
const frag=h=>{ const t=document.createElement('template'); t.innerHTML=h; return t.content; };
const outer=n=>n.outerHTML!=null?n.outerHTML:(n.textContent||'');
const dropSeg=(h,re)=>h.replace(re,'');
const st=document.createElement('style');
st.textContent='.seg2{flex-wrap:wrap}.seg2 button{display:inline-flex;align-items:center;gap:4px}.seg img.ic.sg{width:20px;height:20px;margin:0;flex:none;filter:drop-shadow(0 1px 1px #000a)}'+
 '.lawh{display:flex;align-items:center;gap:6px}.lawh img.ic{width:24px;height:24px}.agh{display:flex;align-items:center;gap:8px}.agh>img.ic{width:44px;height:44px}.agh small,.agh b,.agh em{display:block;font-style:normal;line-height:1.7}.agh small{color:#9fb0c3;font-size:13px}.agh em{color:#8fd6b4;font-size:13px}'+
 '.ppsrc .row{font-size:12px}.seg.trs button{font-size:11.5px}';
document.head.appendChild(st);

// دولت: کابینه | قوانین | نظام و برنامه‌ها | اپوزیسیون | دین و فرهنگ
const govSeg0=U.acts.govseg; let g2='cab';
const GOVS=[['cab','کابینه',IC('cabinet','parliament')],['law','قوانین',IC('gavel','dossier')],['pol','نظام و برنامه‌ها',IC('crown')],['opp','اپوزیسیون',IC('protest')],['rel','دین و فرهنگ',IC('mosque')]];
const ECOS=[['inf','زیرساخت و پروژه‌ها',IC('powerplant')],['bud','بودجه و پول',IC('bank')],['oil','نفت و انرژی',IC('rig')],['fac','کارخانه‌ها',IC('factory')]];
let eS='inf';
U.acts.govseg=p=>{ const v=p[1]; if(ECOS.some(x=>x[0]===v)){ eS=v; return; } if(v==='cab'||v==='law'){ g2=v; return govSeg0(['govseg','gov']); } if(GOVS.some(x=>x[0]===v)) g2=v; else g2=v==='gov'?'cab':g2; return govSeg0(p); };
const LAWI={consc:'helmet', subs:'coins', tax:'cash', budget:'vault', media:'megaphone'};
function ppCard(){ const s=S(), P=E.ppParts(), mo=v=>fa(Math.round(v*30)); const opp=s.opp?s.opp.filter(o=>o.st==='gov').length:0;
  return '<div class="card ppsrc"><div class="row"><b>قدرت سیاسی</b><b>'+fa(Math.round(s.pp))+'</b></div><div class="row"><span>درآمد ماهانه</span><b>حدود '+mo(P.day)+'</b></div>'+
   '<div class="row"><span>از حامیان نظام ('+fa(s.sup)+'٪)</span><span>'+mo(P.sup)+'</span></div><div class="row"><span>از رضایت مردم بالای ۴۰٪</span><span>'+mo(P.sat)+'</span></div>'+
   '<p class="mut">قدرت سیاسی بیشتر خرج کارهای سیاسی می‌شود: قانون، انتصاب، دیپلماسی، برنامه‌های سیاسی، اپوزیسیون، دین و فرهنگ و عملیات سیاسی. هر اقدام نظامی ۱ می‌برد. اقتصاد (به‌جز بودجهٔ خدمات) و اطلاعات با پول و زمان کار می‌کنند. هرچه بیشتر جمع شود درآمدش کمتر می‌شود و سقفش ۴۰۰ است؛ پس خرجش کن.'+(opp?'':'')+'</p></div>'; }
function moisCard(){ const s=S(); if(s.moisF) return ''; const e=E.moisCan(); return '<div class="card"><div class="agh">'+IC('mois','spy')+'<div><b>وزارت اطلاعات هنوز ساخته نشده</b><p class="mut">در تاریخ، مرداد ۱۳۶۲ ساخته شد. با ساختنش وزیر اطلاعات به کابینه می‌آید.</p></div></div><button class="b" data-act="moisf"'+(e?' disabled':'')+'>ساختن وزارت اطلاعات (۳۰ قدرت سیاسی)'+(e&&e!=='ساخته شده'?' · '+e:'')+'</button></div>'; }
U.acts.moisf=()=>E.moisFound();
const lawFix=h=>h.replace(/تغییر قانون ۴۰ قدرت سیاسی/g,'تغییر قانون '+fa(25)+' قدرت سیاسی').replace(/<div class="card"><b>([^<]*)<\/b><div class="seg"><button class="[^"]*" data-act="law:([a-z]+):/g,(m,n,l)=>m.replace('<b>'+n+'</b>','<b class="lawh">'+(LAWI[l]?IC(LAWI[l]):'')+n+'</b>'));
const govPrev=U.sheets.gov;
U.sheets.gov=function(){ const r=govPrev.apply(this,arguments); try{ let h=r[1]; const bar=segbar(g2,GOVS,'govseg');
  h=h.replace(/<div class="seg">(?:<button class="[^"]*" data-act="govseg:[a-z]+">[^<]*<\/button>)+<\/div>/,bar);
  if(g2==='cab'||g2==='law'){ const i=h.indexOf('<h3>قوانین</h3>'), j=h.indexOf('<h3>استان‌های پرتنش</h3>'); if(i>0){ const k=h.indexOf(bar)+bar.length;
      const top=h.slice(0,k), cab=h.slice(k,i), law=h.slice(i,j>i?j:h.length), tense=j>i?h.slice(j):'';
      h=g2==='cab'? top+ppCard()+moisCard()+cab+tense : top+lawFix(law); } }
  if(g2==='rel'){ h=h.replace(/<div class="card"><b>گروه‌های همسوی مسلح<\/b>[\s\S]*$/,m=>{ // کارت نیابتی به اطلاعات سپاه رفت
      const f=frag(m); const c=f.firstElementChild; const rest=[...f.childNodes].slice(1).map(outer).join(''); return '<div class="card mut">گروه‌های همسوی مسلح اکنون در برگهٔ «اطلاعات» زیر «اطلاعات سپاه» هستند.</div>'+rest; }); }
  return ['دولت و سیاست',h]; }catch(e){ return r; } };
function proxyCard(){ const v=g2; govSeg0(['govseg','rel']); let h=''; try{ h=govPrev()[1]; }catch(e){} govSeg0(['govseg',v==='pol'||v==='opp'||v==='rel'?v:'gov']);
  const m=h.match(/<div class="card"><b>گروه‌های همسوی مسلح<\/b>/); if(!m) return ''; const f=frag(h.slice(m.index)); return f.firstElementChild?f.firstElementChild.outerHTML:''; }

// اقتصاد: چهار بخش
const ecoPrev=U.sheets.eco;
const ECOG=[[/پروژهٔ ملی|آب، برق و کار|نیروگاه|سد |اشتغال/,'inf'],[/بودجه و پول|مهار تورم|تورم سالانه|نقدینگی|درآمد نفت \(روزانه\)/,'bud'],[/^نفت|اوپک|تنگهٔ هرمز/,'oil'],[/کارخانه/,'fac']];
U.sheets.eco=function(){ const r=ecoPrev.apply(this,arguments); try{ const f=frag(r[1]); let cur=null, top='', G={bud:'',oil:'',inf:'',fac:''};
  [...f.childNodes].forEach(n=>{ const t=(n.querySelector&&(n.matches('h3')?n:n.querySelector(':scope>b,:scope>.row:first-child>b,:scope>.row:first-child>span')))||null; const tx=t?t.textContent.trim():'';
    if(n.classList&&n.classList.contains('adv6')){ top+=outer(n); return; }
    const g=ECOG.find(([re])=>re.test(tx)); if(g&&(n.matches('h3')||!cur||g[1]!==cur)) cur=g[1]; if(!cur){ top+=outer(n); return; } G[cur]+=outer(n); });
  return [r[0], top+segbar(eS,ECOS,'govseg')+(G[eS]||'<p class="mut">چیزی نیست.</p>')]; }catch(e){ return r; } };

// اطلاعات: وزارت اطلاعات | اطلاعات سپاه
const intPrev=U.sheets.tab_int, intSeg0=U.acts.intseg; let g3='mois';
U.acts.intseg=p=>{ if(p[1]==='mois'||p[1]==='irgc'){ g3=p[1]; return; } return intSeg0(p); };
const noSeg=h=>h.replace(/<div class="seg">(?:<button class="[^"]*" data-act="intseg:[a-z]+">[^<]*<\/button>)+<\/div>/,'');
function headCard(slot,title,ic,fb,note){ const s=S(), n=s.cab[slot], tr=n?D.TRAITS[s.cabTr[n]]:null;
  return '<div class="card"><div class="agh">'+IC(ic,fb)+'<div style="flex:1"><small>'+title+'</small><b>'+(n||'— خالی —')+'</b>'+(tr?'<em>'+tr.n+': '+tr.d+'</em>':'')+'</div>'+(U.face&&n?U.face(n,40):'')+'</div><p class="mut">'+note+'</p><button class="b sm" data-act="cab:'+slot+'">'+(n?'تغییر':'انتصاب')+' (۲۰ قدرت سیاسی)</button></div>'; }
U.sheets.tab_int=function(){ const s=S(); let h=segbar(g3,[['mois','وزارت اطلاعات',IC('mois','spy')],['irgc','اطلاعات سپاه',IC('irgcintel','swords')]],'intseg');
  const part=k=>{ intSeg0(['intseg',k]); try{ return noSeg(intPrev()[1]); }catch(e){ return ''; } };
  if(g3==='mois'){ h+=(s.moisF?headCard('intm','وزیر اطلاعات','mois','spy','امنیت داخلی، ضدجاسوسی و رصد اپوزیسیون. سازمان، مأموران نخبه و توان ضدجاسوسی زیر این وزارت است.'):moisCard())+part('org')+part('ci'); }
  else { h+=headCard('irgci','رئیس اطلاعات سپاه','irgcintel','swords','شبکه‌های برون‌مرزی، عملیات و پشتیبانی از گروه‌های همسو.')+part('net')+proxyCard(); }
  return ['اطلاعات و امنیت', h]; };

// پژوهش: چهار گروه بالای شاخه‌ها
const RG=[['g1','علم و فناوری','atom',['sci','med','nuc','ict','spc']],['g2','اقتصاد و زیرساخت','factory',['eng','eco','ind','agr','edu']],['g3','حکمرانی و جامعه','parliament',['pol','soc']],['g4','نظامی و امنیتی','stargear',['mil','land','airf','msl','navy','spy']]];
const resPrev=U.sheets.res;
U.sheets.res=function(){ const r=resPrev.apply(this,arguments); try{ const f=frag(r[1]); const sg=[...f.querySelectorAll('.seg')].find(x=>x.querySelector('[data-act^="rt:"]')); if(!sg) return r;
  const btns=[...sg.querySelectorAll('button')], on=btns.find(b=>b.classList.contains('on')), cur=on?on.dataset.act.split(':')[1]:'sci', g=RG.find(x=>x[3].includes(cur))||RG[0];
  btns.forEach(b=>{ if(!g[3].includes(b.dataset.act.split(':')[1])) b.remove(); }); sg.classList.add('trs');
  const top=frag(segbar(g[0],RG.map(x=>[x[0],x[1],IC(x[2])]),'rt').replace(/data-act="rt:(g\d)"/g,(m,k)=>'data-act="rt:'+RG.find(x=>x[0]===k)[3][0]+'"')); sg.parentNode.insertBefore(top,sg);
  return [r[0],[...f.childNodes].map(outer).join('')]; }catch(e){ return r; } };

// نظامی: آیکون بخش‌ها
const MILI={force:'helmet',tpl:'mbt',prod:'factory',mkt:'deal',cmd:'medalstar'};
const milPrev=U.sheets.mil;
U.sheets.mil=function(){ const r=milPrev.apply(this,arguments); try{ return [r[0], r[1].replace(/<div class="seg">((?:<button class="[^"]*" data-act="milseg:[a-z]+">[^<]*<\/button>)+)<\/div>/,(m,b)=>'<div class="seg seg2">'+b.replace(/data-act="milseg:([a-z]+)">/g,(x,k)=>x+(MILI[k]?IC(MILI[k]):''))+'</div>').replace(/عوض کردن فرمانده ۲۰ قدرت سیاسی می‌خواهد/,'عوض کردن فرمانده ۱ قدرت سیاسی می‌خواهد')]; }catch(e){ return r; } };
const dipPrev=U.sheets.dip, DGI={all:'globe',nb:'flag',ally:'alliance',hostile:'swords'};
U.sheets.dip=function(){ const r=dipPrev.apply(this,arguments); try{ return [r[0], r[1].replace(/data-act="dgr:([a-z]+)">/g,(x,k)=>x+(DGI[k]?IC(DGI[k]):''))]; }catch(e){ return r; } };

// برچسب‌های هزینه در همهٔ صفحه‌ها
const LBL=[[/تغییر قانون ۴۰ قدرت سیاسی/g,'تغییر قانون ۲۵ قدرت سیاسی'],[/انتصاب ۳۰ و برکناری ۱۵ قدرت سیاسی/g,'انتصاب ۲۰ و برکناری ۱۰ قدرت سیاسی'],[/مانور بزرگ نظامی \(۲۰ قدرت\)/g,'مانور بزرگ نظامی (۱ قدرت)'],
 [/ · (?:۱۵|۲۵|۳۰) قدرت\)/g,' · ۱ قدرت)'],[/بهبود رابطه \(۲۵ قدرت سیاسی\)/g,'بهبود رابطه (۲۰ قدرت سیاسی)'],
 [/ساختن بهانهٔ جنگ \(۵۰ قدرت\)/g,'ساختن بهانهٔ جنگ (۳۰ قدرت)'],[/جذب سرمایه‌گذار خارجی \(کارخانه رایگان، قدرت سیاسی\)/g,'جذب سرمایه‌گذار خارجی (کارخانه رایگان، ۱۰ قدرت سیاسی)'],
 [/\(۲۵ قدرت سیاسی\)$/,''],[/عملیات نظامی: به دشمنِ در جنگ ضربه می‌زند \(۱۵ قدرت\)/,'عملیات نظامی: به دشمنِ در جنگ ضربه می‌زند (۱ قدرت)'],[/ \(۰ قدرت\)/g,''],[/، ۰ قدرت، /g,'، ']];
function fixText(root){ const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; while((n=w.nextNode())){ let t=n.nodeValue, t2=t; if(!/قدرت/.test(t)) continue; for(const [re,v] of LBL) t2=t2.replace(re,v); if(t2!==t) n.nodeValue=t2; } }
U.fixPPText=fixText;
const sb=document.querySelector('#sheet .body'); if(sb&&window.MutationObserver) new MutationObserver(()=>fixText(sb)).observe(sb,{childList:true,subtree:true});
})();
