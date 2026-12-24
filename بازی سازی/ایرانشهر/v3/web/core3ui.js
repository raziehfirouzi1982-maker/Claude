/* ایرانشهر ۱.۵ — نمایش پیامدها، دفتر تصمیم‌ها، میز مذاکره، رقیب و میراث، سختی، صدا، کیفیت نقشه و چیدمان گوشی */
(function(){
const E=window.ENG, D=window.GD, U=window.UI, fa=E.fa; const S=()=>U.getS(); const $=q=>document.querySelector(q), btn=U.btn, row=U.row;
const ls={get:k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:(k,v)=>{ try{ localStorage.setItem(k,v); }catch(e){} }};
const esc=t=>String(t==null?'':t).replace(/[<>&]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;'}[c]));
const pbar=(p,c)=>'<span class="bar"><i style="width:'+Math.round(Math.max(0,Math.min(1,p))*100)+'%;background:'+c+'"></i></span>';
const yrs=d=>d<60?fa(Math.max(1,d))+' روز':d<700?fa(Math.round(d/30))+' ماه':fa(Math.round(d/36.5)/10,1)+' سال';

/* ───── چهرهٔ دولت، خواستهٔ مردم، رقیب، میراث ───── */
const axes=()=>E.axes().map(a=>'<div class="ax"><span>'+a[0]+'</span><i class="tr"><i style="'+(a[2]>=0?'left:50%':'right:50%')+';width:'+Math.min(50,Math.abs(a[2])/2)+'%"></i></i><span>'+a[1]+'</span></div>').join('');
function lifeCards(){ const s=S(); let h=''; const d=E.demand&&E.demand(); if(d) h+='<div class="card dmc"><div class="row"><b>قول تو: '+esc(d.t)+'</b><span>'+yrs(d.left)+' مانده</span></div>'+pbar(d.p,'#5db0e8')+'<p class="mut">'+esc(d.goal||d.x)+'</p></div>';
  const r=E.rival&&E.rival(); if(r) h+='<div class="card"><div class="row"><b>جریان رقیب: '+r.lvl+'</b><span>'+fa(r.p)+'٪</span></div>'+pbar(r.p/100,'#e0703a')+'<p class="mut">با نارضایتی، تورم و قول شکسته بزرگ می‌شود و پیش از پایان دوره رأی می‌خواهد. '+(E.eraP()<1?'شانس تو اگر امروز رأی بگیرند: <b>'+fa(Math.round(E.voteP()*100))+'٪</b>':'')+'</p></div>';
  const g=E.legacy&&E.legacy(); if(g) h+='<div class="card"><div class="row"><b>میراث تو: '+g.t+'</b><span>'+(g.st==='done'||g.p>=1?'<span class="pos">رسیده</span>':fa(Math.round(g.p*100))+'٪')+'</span></div>'+pbar(g.p,'#d6a72c')+'<p class="mut">'+g.g+' · ‎+۱۰ امتیاز کارنامه</p></div>';
  if(s.idle>=1) h+='<div class="card dg"><b>دولت خوابیده</b><p class="mut">ماه‌هاست کاری آغاز نکرده‌ای و رضایت آرام می‌ریزد. ساختن، قانون تازه، پژوهش یا قرارداد، چرخ را راه می‌اندازد.</p></div>'; return h; }
const g0=U.sheets.goals; U.sheets.goals=function(){ const r=g0(); const i=r[1].indexOf('<h3>'); return [r[0], r[1].slice(0,i)+lifeCards()+r[1].slice(i)+'<div class="card"><div class="row"><b>چهرهٔ دولت تو</b><span>'+E.face3()+'</span></div>'+axes()+btn('book','دفتر تصمیم‌ها','sm ghost')+'</div>']; };

/* ───── دفتر تصمیم‌ها ───── */
U.sheets.book=function(){ const s=S(), L=(s.dec||[]).slice().reverse(); const act=L.filter(d=>d.end>s.day&&!d.x), old=L.filter(d=>!(d.end>s.day&&!d.x)).slice(0,25); const jd=d=>d.j?(Array.isArray(d.j)?E.jstr(d.j):d.j):''; 
  const rw=(d,on)=>'<div class="dc '+(d.b?'big':'')+'"><div class="row"><b>'+esc(d.t)+'</b><span>'+jd(d)+'</span></div><em>«'+esc(d.o)+'»</em>'+(on?'<small>'+(E.modText(d.m,4)||'')+' · '+yrs(d.end-s.day)+' دیگر</small>':'')+(d.r?'<small class="rr">'+esc(d.r)+'</small>':'')+'</div>';
  return ['دفتر تصمیم‌ها','<div class="card"><div class="row"><b>چهرهٔ دولت</b><span>'+E.face3()+'</span></div>'+axes()+'<p class="mut">هر تصمیم این سه خط را جابه‌جا می‌کند. دورتر رفتن از میانه، پاداش و هزینهٔ خودش را دارد و پایان بازی را می‌سازد.</p></div>'+(s.hist&&s.hist.length>2&&U.chart?'<div class="card">'+U.chart(s.hist)+'</div>':'')+
   '<h3>هنوز اثر دارند ('+fa(act.length)+')</h3><div class="card">'+(act.map(d=>rw(d,1)).join('')||'<p class="mut">هنوز تصمیمی نگرفته‌ای.</p>')+'</div>'+(old.length?'<h3>گذشته</h3><div class="card">'+old.map(d=>rw(d)).join('')+'</div>':'')]; };
U.acts.book=()=>{ U.openSheet('book',U.sheets.book); return true; };

/* ───── میز مذاکره ───── */
let nq={t:null,land:'back',pay:0,x:'none'}; const LAND={back:['مرز پیشین','همه به خاک خود برمی‌گردند'],line:['خط فعلی','هر کس هرچه دارد نگه می‌دارد، بدون سند'],annex:['الحاق','خاک گرفته‌شده رسمی می‌شود'],cede:['واگذاری','خاک ازدست‌رفته را رسماً می‌دهی'],puppet:['دولت همسو','دولت تازه‌ای در کنار ایران']};
const PAY={'-2':'غرامت سنگین می‌دهیم','-1':'غرامت می‌دهیم','0':'بدون غرامت','1':'غرامت می‌گیریم','2':'غرامت سنگین می‌گیریم'}, EXT={none:'بدون شرط',demil:'کاهش ارتش او',pact:'پیمان عدم تعرض'};
U.sheets.neg=function(){ const t=nq.t, s=S(), I=t&&E.negInfo(t); if(!I) return ['میز مذاکره','<div class="card"><p class="mut">جنگی با این کشور در جریان نیست.</p></div>']; if(E.negCan(t,nq.land)) nq.land='back'; const p=E.negP(t,nq), n=E.name(t); const c=p>=0.6?'#4cc38a':p>=0.3?'#d6a72c':'#d23b3b';
  const early=45-I.days, no=early>0?'هنوز زود است؛ '+fa(early)+' روز دیگر':I.cd?fa(I.cd)+' روز دیگر پای میز می‌آید':s.pp<15?'۱۵ قدرت سیاسی لازم است':'';
  const opt=(k,v,l,x,dis)=>'<button class="nb'+(String(nq[k])===String(v)?' on':'')+'" data-act="nq:'+k+':'+v+'"'+(dis?' disabled':'')+'><b>'+l+'</b>'+(x?'<small>'+x+'</small>':'')+'</button>';
  return ['میز مذاکره با '+n,'<div class="card np"><div class="row"><b>احتمال پذیرش</b><span class="pc" style="color:'+c+'">'+fa(Math.round(p*100))+'٪</span></div>'+pbar(p,c)+'<p class="mut">'+yrs(I.days)+' جنگ · '+(I.na?fa(I.na)+' منطقهٔ او دست ماست · ':'')+(I.nb?fa(I.nb)+' منطقهٔ ما دست اوست · ':'')+(I.F>3?'او خسته است':I.F>1?'هنوز توان جنگ دارد':'اصلاً خسته نیست')+'</p>'+btn('nsend',no||'فرستادن پیشنهاد (۱۵ قدرت سیاسی)','',!!no)+'</div>'+
   '<h3>خاک</h3><div class="ng">'+Object.keys(LAND).map(k=>{ const e=E.negCan(t,k); return opt('land',k,LAND[k][0],e||LAND[k][1],!!e); }).join('')+'</div><h3>پول، چهار سال</h3><div class="ng">'+[2,1,0,-1,-2].map(k=>opt('pay',k,PAY[k])).join('')+'</div><h3>شرط</h3><div class="ng">'+Object.keys(EXT).map(k=>opt('x',k,EXT[k])).join('')+'</div>'+
   '<p class="mut">صلح سخت، خاک و پول می‌آورد و کینه می‌سازد: چند سال بعد شاید برگردند. صلح نرم می‌تواند از دشمن، بازرگان بسازد.</p>']; };
U.acts.neg=p=>{ nq={t:p[1],land:'back',pay:0,x:'none'}; U.openSheet('neg',U.sheets.neg); return true; };
U.acts.nq=p=>{ nq[p[1]]=p[1]==='pay'?+p[2]:p[2]; U.renderSheet(); return true; };
U.acts.nsend=()=>{ const t=nq.t, go=()=>{ const e=E.offer(t,nq); if(e){ U.toast(e); snd('bad'); } else { snd('good'); U.closeSheet(); } U.mapChanged(); U.topbar(); U.renderSheet(); };
  if(nq.land==='cede'){ U.ask({t:'خاک واگذار شود؟',x:'این منطقه‌ها رسماً از ایران جدا می‌شوند. رضایت و حامیان ضربهٔ سنگینی می‌بینند.',b:[['واگذار کن','danger',go],['برگرد','ghost']]}); return true; } go(); return true; };
E.onNeg=t=>setTimeout(()=>{ U.pause(true); U.acts.neg(['neg',t]); },60);

/* ───── افزوده‌های برگه‌ها ───── */
const wrap=(k,f)=>{ const o=U.sheets[k]; if(o) U.sheets[k]=function(){ const r=o.apply(this,arguments); try{ return f(r,arguments)||r; }catch(e){ return r; } }; };
wrap('res',r=>{ const s=S(); if(s.rs.length>=E.rSlots()) return r; const L=E.resAdvice(); if(!L||!L.length) return r; return [r[0],'<div class="card adv"><b>پیشنهاد مشاور</b>'+L.map(a=>{ const T=E.TECH[a.id]; return '<div class="off"><div><b>'+T.n+'</b><em>'+a.why+' · '+T.d+'</em></div>'+btn('res:'+a.id,'شروع','sm')+'</div>'; }).join('')+'</div>'+r[1]]; });
wrap('gov',r=>{ const c=E.clientP&&E.clientP(); let h=''; if(c!=null) h+='<div class="card"><div class="row"><b>پیوند با آمریکا</b><span>'+fa(c)+'٪</span></div>'+pbar(c/100,'#5b8def')+'<p class="mut">'+(c>=100?'آمریکا و اسرائیل دیگر دشمن نیستند، ولی سیاست خارجی دست خودت نیست.':'دولت تازه گام‌به‌گام پذیرفته می‌شود. تا پایان راه، مقاومت داخلی و خطر کودتا بالاست.')+'</p></div>'; return [r[0],h+r[1]]; });
wrap('mil',r=>{ const s=S(); const n=s.U.filter(u=>u.o==='IRN'&&u.k==='div').length, c=E.divCap(); let h='<div class="card">'+row('لشکرها',fa(n)+' از '+fa(c)); const need=E.occNeed(); if(need) h+=row('پادگان خاک گرفته‌شده','<span class="'+(E.occHave()<need?'neg':'pos')+'">'+fa(E.occHave())+' از '+fa(need)+'</span>'); E.wars4().forEach(t=>{ h+='<div class="off"><div><b>جنگ با '+E.name(t)+'</b><em>'+yrs(s.day-s.C[t].warStart)+'</em></div>'+btn('neg:'+t,'میز مذاکره','sm')+'</div>'; }); return [r[0],h+'</div>'+r[1]]; });
const dip0=U.base.dip; let dg='all'; U.sheets.dip=function(){ const s=S(), r=dip0(), a=s.agg||0; const seg='<div class="seg">'+[['all','همه'],['nb','همسایه‌ها'],['ally','دوستان'],['hostile','دشمنان']].map(x=>'<button class="'+(dg===x[0]?'on':'')+'" data-act="dgr:'+x[0]+'">'+x[1]+'</button>').join('')+'</div>';
  return [r[0],(a>4?'<div class="card"><div class="row"><b>نگرانی جهان از ایران</b><span>'+fa(Math.round(a))+'٪</span></div>'+pbar(a/100,'#d23b3b')+'<p class="mut">از ۳۸ به بالا تحریم تازه می‌آید و از ۵۵ به بالا همسایه‌ها ائتلاف می‌سازند. با صلح و زمان کم می‌شود.</p></div>':'')+'<input id="cq" type="search" placeholder="نام کشور" aria-label="جست‌وجوی کشور" value="'+esc(cq)+'">'+seg+r[1]]; };
let cq=''; U.acts.dgr=p=>{ dg=p[1]; U.renderSheet(); filt(); return true; };
const norm=t=>t.replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c]/g,'');
function filt(){ const q=norm(cq); document.querySelectorAll('#sheet .row[data-n]').forEach(e=>{ const g=' '+e.dataset.g+' '; const ok=(!q||norm(e.dataset.n).includes(q))&&(dg==='all'||(dg==='nb'&&g.includes(' nb '))||(dg==='ally'&&/ (ally|aligned) /.test(g))||(dg==='hostile'&&/ (hostile|war) /.test(g))); e.hidden=!ok; }); }
document.addEventListener('input',e=>{ if(e.target.id==='cq'){ cq=e.target.value; filt(); } });
new MutationObserver(()=>{ if(U.sheetKey()==='dip') filt(); }).observe($('#sheet .body'),{childList:true});

/* ───── پایان: نام پایان، یادها، آلبوم ───── */
const AK='iranshahr-ends'; const album=()=>{ try{ return JSON.parse(ls.get(AK))||{}; }catch(e){ return {}; } };
U.onEnding=R=>{ if(R.end&&R.end.n){ const a=album(); if(!a[R.end.k]){ a[R.end.k]=R.end.n; ls.set(AK,JSON.stringify(a)); } } };
U.overExtra=R=>'<div class="fx">دولت تو: <b>'+R.face+'</b>'+(R.dem&&(R.dem[0]+R.dem[1])?' · قول‌ها: '+fa(R.dem[0])+' عملی، '+fa(R.dem[1])+' شکسته':'')+(R.leg?' · میراث: '+R.leg.t+(R.leg.st==='done'||R.leg.p>=1?' ✓':' ✗'):'')+'</div>';
U.overMem=R=>R.mem&&R.mem.length?'<div class="mm"><small>از این سال‌ها چه می‌ماند</small>'+R.mem.map(d=>'<p><b>'+esc(d.t)+'</b>: '+esc(d.o)+'</p>').join('')+'</div>':'';

/* ───── سختی بازی ───── */
const HK='iranshahr-hard', HN=['آسان','معمولی','سخت'], HX=['برای بازی اول خوب است: مردم صبورتر، خزانه پرتر و فرصت نجات بیشتر.','همان‌طور که طراحی شده؛ بی‌عملی می‌بازد.','قول شکسته گران‌تر، دشمن قوی‌تر.']; let hard=ls.get(HK)==null?(ls.get('iranshahr-tour')?1:0):+ls.get(HK);
const ng=E.newGame; E.newGame=(era,sd,h)=>ng(era,sd,h==null?hard:h);
const hb=document.createElement('div'); hb.className='hsel'; const hdraw=()=>{ hb.innerHTML='<div class="seg">'+HN.map((n,i)=>'<button class="'+(i===hard?'on':'')+'" data-h="'+i+'">'+n+'</button>').join('')+'</div><small>'+HX[hard]+'</small>'; }; hdraw();
hb.addEventListener('click',e=>{ const b=e.target.closest('[data-h]'); if(!b) return; hard=+b.dataset.h; ls.set(HK,hard); hdraw(); });
const se=U.startExtra; U.startExtra=sv=>{ se&&se(sv); const box=$('#start .eras'); const p=box.querySelector('.era.pic'); if(p) p.before(hb); let a=$('#start .alb'); const n=Object.keys(album()).length; if(n){ if(!a){ a=document.createElement('button'); a.className='era alb'; box.appendChild(a); a.onclick=()=>{ const A=album(); U.ask({t:'پایان‌هایی که دیده‌ای',html:'<ul>'+Object.values(A).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>',b:[['بستن','ghost']]}); }; } a.innerHTML='<b>آلبوم پایان‌ها</b><span>'+fa(n)+' از '+fa(E.ENDN)+' پایان را دیده‌ای</span>'; } };
if(!$('#start').hidden) U.startExtra();

/* ───── صدا و لرزش (ساختهٔ خود بازی) ───── */
const SK='iranshahr-snd'; let on=ls.get(SK)!=='0', ac=null, mg=null, last={};
function ctx(){ if(!on) return null; try{ if(!ac){ const A=window.AudioContext||window.webkitAudioContext; if(!A) return null; ac=new A(); mg=ac.createGain(); mg.gain.value=0.5; mg.connect(ac.destination); } if(ac.state==='suspended') ac.resume(); return ac; }catch(e){ return null; } }
function tone(f,t,d,g,type,f2){ const o=ac.createOscillator(), v=ac.createGain(), a=ac.currentTime+t; o.type=type||'sine'; o.frequency.setValueAtTime(f,a); if(f2) o.frequency.exponentialRampToValueAtTime(f2,a+d); v.gain.setValueAtTime(0.0001,a); v.gain.exponentialRampToValueAtTime(g,a+0.012); v.gain.exponentialRampToValueAtTime(0.0001,a+d); o.connect(v); v.connect(mg); o.start(a); o.stop(a+d+0.03); }
function noise(t,d,g,fc){ const n=Math.floor(ac.sampleRate*d), b=ac.createBuffer(1,n,ac.sampleRate), x=b.getChannelData(0); for(let i=0;i<n;i++) x[i]=(Math.random()*2-1)*Math.pow(1-i/n,2.4); const s=ac.createBufferSource(), l=ac.createBiquadFilter(), v=ac.createGain(); s.buffer=b; l.type='lowpass'; l.frequency.value=fc; v.gain.value=g; s.connect(l); l.connect(v); v.connect(mg); s.start(ac.currentTime+t); }
const SN={tap:()=>tone(520,0,0.05,0.05,'triangle',420), ev:()=>{ tone(294,0,0.5,0.12); tone(440,0.09,0.6,0.1); }, big:()=>{ tone(98,0,1.1,0.25,'triangle'); tone(196,0.02,0.9,0.12); tone(233,0.22,1,0.1); }, ec:()=>{ tone(587,0,0.4,0.09); tone(587,0.22,0.5,0.045); tone(587,0.44,0.6,0.02); }, good:()=>[392,494,587,784].forEach((f,i)=>tone(f,i*0.08,0.5,0.1)), bad:()=>{ tone(220,0,0.45,0.13,'triangle',165); tone(156,0.16,0.6,0.12,'triangle',110); }, war:()=>{ [0,0.24,0.48].forEach(t=>{ tone(82,t,0.4,0.3,'triangle',55); noise(t,0.16,0.12,420); }); }, boom:()=>{ noise(0,0.7,0.32,300); tone(70,0,0.5,0.25,'sine',34); }};
function snd(k,v){ const n=performance.now(); if(last[k]&&n-last[k]<140) return; last[k]=n; if(on&&v&&navigator.vibrate) try{ navigator.vibrate(v); }catch(e){} if(!ctx()) return; try{ SN[k](); }catch(e){} }
U.snd=snd; document.addEventListener('click',e=>{ if(e.target.closest('button,.clk,.crow')) snd('tap'); },true);
new MutationObserver(()=>{ const e=$('#ev'); if(!e.hidden) snd(e.classList.contains('dg')?'bad':e.classList.contains('big')?'big':e.classList.contains('ec')?'ec':'ev',e.classList.contains('big')||e.classList.contains('dg')?30:12); }).observe($('#ev'),{attributes:true,attributeFilter:['hidden']});
const og=E.onGoal; E.onGoal=(id,ok)=>{ og&&og(id,ok); snd(ok===0?'bad':'good',20); }; const oo=E.onOver; E.onOver=o=>{ oo&&oo(o); setTimeout(()=>snd(o.k==='lose'?'bad':'good',[40,60,80]),300); };
const orr=E.onRaid; E.onRaid=function(){ orr&&orr.apply(this,arguments); if(!U.skipping()) snd('boom',25); }; let wn=null; setInterval(()=>{ const s=S(); if(!s){ wn=null; return; } const n=Object.values(s.C).filter(c=>c.st==='war').length; if(wn!=null&&n>wn&&$('#start').hidden) snd('war',[60,40,60]); wn=n; },700);

/* ───── تنظیمات: صدا و نقشه ───── */
const flat=()=>ls.get('iranshahr-flat')==='1';
function setFlat(v){ ls.set('iranshahr-flat',v?'1':'0'); if(S()) U.saveGame(true); try{ sessionStorage.setItem('iranshahr-re','1'); }catch(e){} location.reload(); }
wrap('menu',r=>[r[0],r[1]+'<div class="card"><b>دفتر و تنظیمات</b><div class="btns col">'+btn('book','دفتر تصمیم‌ها','')+btn('sndt','صدا و لرزش: '+(on?'روشن':'خاموش'),'ghost')+btn('flat','نقشه: '+(flat()?'ساده و سبک':'سه‌بعدی'),'ghost')+'</div><p class="mut">اگر بازی روی گوشی کند است، نقشهٔ ساده را انتخاب کن. سختی این بازی: '+HN[S().hard==null?1:S().hard]+'.</p></div>']);
U.acts.sndt=()=>{ on=!on; ls.set(SK,on?'1':'0'); if(on) snd('good'); U.renderSheet(); return true; };
U.acts.flat=()=>{ const v=!flat(); U.ask({t:v?'نقشهٔ ساده؟':'نقشهٔ سه‌بعدی؟',x:'بازی ذخیره می‌شود و صفحه یک بار از نو باز می‌شود. بعد «ادامهٔ بازی» را بزن.',b:[['عوض کن','',()=>setFlat(v)],['برگرد','ghost']]}); return true; };
// اگر نقشهٔ سه‌بعدی روی گوشی کند باشد، یک بار پیشنهاد نقشهٔ ساده
let fr=0, ft=0, asked=ls.get('iranshahr-fps')==='1', lt=0; function fps(t){ const s=S(); if(asked||flat()||!document.body.classList.contains('m3on')) return; if(s&&$('#start').hidden&&!document.hidden&&!U.skipping()){ if(lt&&t-lt<400){ fr++; ft+=t-lt; } lt=t; if(ft>25000){ asked=true; ls.set('iranshahr-fps','1'); if(fr/(ft/1000)<20&&$('#ev').hidden) U.ask({t:'نقشه روی این گوشی کند است',x:'نقشهٔ ساده همان بازی است، فقط روان‌تر و با باتری کمتر. از منو هر وقت خواستی برمی‌گردد.',b:[['نقشهٔ ساده','',()=>setFlat(true)],['همین خوب است','ghost']]}); return; } } else lt=0; requestAnimationFrame(fps); } requestAnimationFrame(fps);

/* ───── چیدمان ───── */
const hr=document.createElement('span'); hr.className='hr'; $('#sheet .x').before(hr);
const tb0=()=>{ const s=S(); if(!s||$('#sheet').hidden) return; const c=E.moneyP(s.cash); const h='<b>'+fa(s.pp)+'</b> قدرت · <b class="'+(s.cash<0?'neg':'')+'">'+c[0]+'</b> '+c[1]; if(hr._h!==h){ hr._h=h; hr.innerHTML=h; } }; setInterval(tb0,300); new MutationObserver(tb0).observe($('#sheet .body'),{childList:true});
const css=document.createElement('style'); css.textContent=`
#ev .opts em{display:block;font-style:normal;font-weight:600;font-size:12px;color:#ffd98a;margin-top:3px}
#ev.big .box{border-width:2px;box-shadow:0 0 0 6px #d6a72c22,0 20px 60px #000c}#ev.big .cat{background:#ffe08a}#ev.ec .box{border-color:#5db0e8}#ev.ec .cat{background:#5db0e8}
.dmc{border-color:#2f6d9a;background:#10263a}.adv{border-color:#2fb58f}.adv .off em{line-height:1.6}
.ax{display:grid;grid-template-columns:62px 1fr 74px;align-items:center;gap:8px;font-size:12px;padding:3px 0;color:#c4cfdb}.ax span:last-child{text-align:left}.ax .tr{position:relative;height:8px;border-radius:5px;background:#0b1520}.ax .tr::after{content:'';position:absolute;left:50%;top:-2px;bottom:-2px;width:2px;background:#9fb0c4}.ax .tr>i{position:absolute;top:0;bottom:0;border-radius:5px;background:#d6a72c}
.dc{padding:8px 0;border-bottom:1px solid #1c2c40}.dc:last-child{border:0}.dc em{display:block;font-style:normal;font-size:12.5px;color:#c4cfdb}.dc small{display:block;font-size:11.5px;color:#ffd98a}.dc .rr{color:#8fd3ff;line-height:1.7}.dc.big b{color:#ffe08a}
.ng{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}.nb{border:1px solid #2a3e56;background:#132233;border-radius:10px;padding:8px;min-height:44px;text-align:right}.nb b{display:block;font-size:13px}.nb small{display:block;font-size:11px;color:#9fb0c4;line-height:1.55}.nb.on{border-color:#d6a72c;background:#2c2410}.nb:disabled{opacity:.45}.pc{font-size:22px;font-weight:800}
#cq{width:100%;min-height:42px;border-radius:10px;border:1px solid #2a3e56;background:#0b1520;color:#fff;font:inherit;padding:0 12px;margin-bottom:4px}
.hsel{margin:2px 0 12px}.hsel small{display:block;font-size:12px;color:#9fb0c4;margin:2px 4px}.hsel .seg button{min-height:40px;font-size:13px}
.edn{background:#0b1520;border-right:3px solid #d6a72c;border-radius:8px;padding:7px 10px;margin:4px 0;font-size:12.5px;line-height:1.8;color:#d2dbe5}.edn b{display:block;font-size:16px;color:#ffe08a}.fx{font-size:12px;color:#b8c6d6;line-height:1.8}.mm{margin-bottom:8px}.mm small{color:#9fb0c4;font-size:11.5px}.mm p{margin:2px 0!important;font-size:12.5px!important}
.b,.seg button{min-height:40px}.b.xs{min-height:30px;font-size:11.5px}.chip span,#legend,.row small,.crow small,.slot,.seg button,#goal small{font-size:11.5px}.off small,.off em,.gl2 small,.log small,.mut,.crow i,.crow em{font-size:12px}
#sheet .hr{display:none;font-size:12px;color:#a9b8c9;white-space:nowrap}#sheet .hr b{color:#ffe08a;font-size:13px}
@media (max-height:520px) and (min-width:560px){
 #sheet .hr{display:block}#sheet .ttl{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 #top .l1{padding:3px 10px 2px}#speed button,#menuBtn,#goal{height:34px}
 #res{padding:1px 10px 4px;gap:5px}.chip,.chip:has(.tbi){display:flex;flex-direction:row;align-items:center;gap:5px;min-width:0;padding:1px 8px;height:26px}.chip b{font-size:13px}.chip .tbi{width:17px;height:17px}
 #modes{top:calc(74px + env(safe-area-inset-top));gap:4px;right:calc(6px + env(safe-area-inset-right))}#modes button{width:54px;min-height:0;height:calc((100vh - 74px - 50px - 24px)/5);max-height:52px;font-size:11px;line-height:1.15;gap:0}#modes button i{font-size:15px}#modes button i img.ic{width:22px;height:22px}
 #tabs button{flex-direction:row;justify-content:center;gap:5px;height:44px;padding:0;font-size:12.5px}#tabs button i img.ic{width:22px;height:22px}#tabs button.bd::after{left:6px}
 #sheet{left:auto;right:calc(66px + env(safe-area-inset-right));width:min(440px,58vw);top:calc(42px + env(safe-area-inset-top));bottom:calc(46px + env(safe-area-inset-bottom));max-height:none;border-radius:14px;border:1px solid #d6a72c;z-index:7}#sheet .hd{padding:6px 12px 4px}#sheet .x{height:36px;width:40px}
 #legend{bottom:calc(50px + env(safe-area-inset-bottom));right:auto;max-width:56vw;font-size:11.5px;padding:3px 8px}#toasts,#cmdstrip,#tour{top:calc(76px + env(safe-area-inset-top))}.selbar{bottom:calc(50px + env(safe-area-inset-bottom))}
 #start .in{max-width:760px;padding:14px 4px}#start.splash .in{padding-top:12vh}#start .eras{display:grid;grid-template-columns:1fr 1fr;gap:8px}#start .eras>.cont{grid-column:1/-1}#start .eras>.gsel{grid-column:1;margin:0}#start .eras>.hsel{grid-column:2;margin:0}.era{margin:0}
}
@supports(height:100dvh){@media (max-height:520px) and (min-width:560px){#modes button{height:calc((100dvh - 74px - 50px - 24px)/5)}}}
`; document.head.appendChild(css);
})();
