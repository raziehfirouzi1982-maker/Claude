/* ایرانشهر ۱.۷ — باز شدن پله‌پلهٔ برگه‌ها در بازی اول؛ بعد از gov.js و پیش از icons.js */
(function(){
const E=window.ENG, U=window.UI, fa=E.fa; if(!U||!U.sheets||typeof document==='undefined') return; const S=()=>U.getS(); const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
const K='iranshahr-unl'; const ls={get:k=>{ try{ return localStorage.getItem(k); }catch(e){ return null; } }, set:(k,v)=>{ try{ v==null?localStorage.removeItem(k):localStorage.setItem(k,v); }catch(e){} }};
/* کلید، روز باز شدن، نام، توضیح یک‌خطی؛ کلیدهای با «:» بخش‌های درون برگه‌اند */
const L=[
 ['mil',12,'نظامی','لشکر بساز، آموزش بده و فرمانده انتخاب کن.'],
 ['govseg:oil',18,'نفت و انرژی','تولید و فروش نفت؛ بزرگ‌ترین درآمد کشور.'],
 ['dip',28,'دیپلماسی','با کشورها تجارت کن، دوست پیدا کن یا بهانهٔ جنگ بساز.'],
 ['milseg:prod',34,'تولید جنگ‌افزار','کارخانه‌های نظامی را به خط تولید وصل کن.'],
 ['govseg:pol',42,'نظام و برنامه‌ها','نوع نظام و برنامه‌های چندماههٔ سیاسی.'],
 ['govseg:fac',50,'کارخانه‌ها','کدام استان چه می‌سازد و کجا جای خالی دارد.'],
 ['milseg:cmd',58,'فرماندهان','هر فرمانده سبک جنگ خودش را دارد.'],
 ['govseg:opp',66,'اپوزیسیون','با مخالفان گفت‌وگو کن یا کنارشان بگذار.'],
 ['int',75,'اطلاعات','وزارت اطلاعات از درون مراقبت می‌کند و اطلاعات سپاه بیرون از مرز کار می‌کند.'],
 ['milseg:tpl',85,'الگوی لشکر','ترکیب لشکرها را خودت طراحی کن.'],
 ['milseg:mkt',95,'بازار سلاح','از کشورهای دوست جنگ‌افزار بخر.'],
 ['govseg:rel',105,'دین و فرهنگ','حوزه، فرهنگ و نفوذ نرم در منطقه.']];
const M={}; L.forEach(x=>M[x[0]]=x);
const on=()=>{ const s=S(); return !!(s&&s.unl); };
const open=k=>{ const s=S(); if(!s||!s.unl||!M[k]) return true; if(s.unl[k]) return true; const t=k.split(':')[0]; return !!s.unl.all||false; };
const left=k=>Math.max(1,M[k][1]-S().day);
E.hooks.newGame.push(s=>{ if(!ls.get(K)) s.unl={}; });
function unlock(k,say){ const s=S(); if(!s||!s.unl||s.unl[k]) return; s.unl[k]=1; if(say){ s.unl.n=s.unl.n||{}; s.unl.n[k]=1; U.toast('تازه باز شد: '+M[k][2]); if(U.snd) U.snd('tap'); } paint(); }
function all(){ const s=S(); if(s) delete s.unl; ls.set(K,'1'); paint(); if(U.sheetKey()) U.renderSheet(); }
U.acts.unlall=()=>{ all(); U.toast('همهٔ برگه‌ها باز شد'); return true; };
U.acts.unlagain=()=>{ ls.set(K,null); ls.set('iranshahr-tour',null); U.toast('بازی تازهٔ بعدی با آموزش و برگه‌های پله‌پله آغاز می‌شود'); U.renderSheet(); return true; };
E.hooks.day.push(()=>{ const s=E.S(); if(!s.unl||S()!==s) return; const war=E.wars4&&E.wars4().length; for(const x of L) if(!s.unl[x[0]]&&(s.day>=x[1]||(war&&/^(mil|dip)/.test(x[0])))) unlock(x[0],true); if(L.every(x=>s.unl[x[0]])){ const n=s.unl.n; if(!n||!Object.keys(n).length||s.day>240){ delete s.unl; ls.set(K,'1'); paint(); } } });
/* نمایش: زبانه‌ها و بخش‌های بسته کم‌رنگ‌اند و نشان قفل دارند */
let busy=false; function paint(){ busy=true; const s=S(), u=s&&s.unl, n=(u&&u.n)||{};
  $$('#tabs button').forEach(b=>{ const k=b.dataset.tab; b.classList.toggle('lk',!open(k)); b.classList.toggle('nw',!!n[k]||Object.keys(n).some(q=>q.includes(':')&&open(k)&&HOME[q.split(':')[0]](q)===k)); });
  $$('#sheet .seg button[data-act]').forEach(b=>{ const k=b.dataset.act; if(!M[k]) return; b.classList.toggle('lk',!open(k)); b.classList.toggle('nw',!!n[k]); }); busy=false; }
const HOME={govseg:q=>/:(oil|fac)$/.test(q)?'eco':'gov', milseg:()=>'mil', intseg:()=>'int'};
function tell(k){ const x=M[k]; U.ask({t:x[2]+' هنوز بسته است', x:x[3]+' حدود '+fa(left(k))+' روز دیگر خودش باز می‌شود، تا اول با کارهای پایه آشنا شوی.', b:[['صبر می‌کنم','',null],['همه را باز کن','ghost',()=>{ all(); U.toast('همهٔ برگه‌ها باز شد'); }]]}); }
const cap=(e,k)=>{ if(!k||!M[k]) return; if(!open(k)){ e.stopImmediatePropagation(); e.preventDefault(); tell(k); return; } const s=S(); if(s&&s.unl&&s.unl.n&&s.unl.n[k]){ delete s.unl.n[k]; setTimeout(()=>{ paint(); intro(k); },30); } };
function intro(k){ const b=$('#sheet .body'); if(!b||$('#sheet').hidden) return; const d=document.createElement('div'); d.className='card unl'; d.innerHTML='<b>'+M[k][2]+'</b><p class="mut">'+M[k][3]+'</p>'; b.insertBefore(d,b.firstChild); }
$('#tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) cap(e,b.dataset.tab); },true);
$('#sheet').addEventListener('click',e=>{ const b=e.target.closest('.seg button[data-act]'); if(b) cap(e,b.dataset.act); },true);
const body=$('#sheet .body'); if(body&&window.MutationObserver) new MutationObserver(()=>{ if(!busy&&on()) paint(); }).observe(body,{childList:true});
const bt0=U.onBoot; U.onBoot=function(){ const r=bt0&&bt0.apply(U,arguments); paint(); return r; };
const m0=U.sheets.menu; if(m0) U.sheets.menu=function(){ const r=m0.apply(this,arguments); const h=on()?'<div class="card"><b>برگه‌های بسته</b><p class="mut">در بازی اول برگه‌ها کم‌کم باز می‌شوند.</p>'+U.btn('unlall','باز کردن همهٔ برگه‌ها','sm')+'</div>':ls.get(K)?'<div class="card">'+U.btn('unlagain','بازی بعدی با آموزش پله‌پله','ghost sm')+'</div>':''; return [r[0],r[1]+h]; };
const st=document.createElement('style'); st.textContent='#tabs button.lk{opacity:.42;filter:grayscale(.8)}#tabs button.lk.bd::after{display:none}#tabs button.lk::before{content:"";position:absolute;top:5px;right:calc(50% + 8px);width:9px;height:7px;border-radius:2px;background:#ffe08a;box-shadow:0 -4px 0 -2px #ffe08a}.seg button.lk{opacity:.45;filter:grayscale(.8)}#tabs button.nw i,.seg button.nw{animation:unw 1.4s cubic-bezier(.34,1.4,.5,1) infinite}.seg button.nw{border-color:#ffd766;color:#ffe08a}#tabs button.nw{color:#ffe08a}@keyframes unw{0%,55%,100%{transform:none}25%{transform:translateY(-3px) scale(1.08)}}.card.unl{border-color:#d6a72c;background:#1c2a1f}.card.unl b{color:#ffe08a}'; document.head.appendChild(st);
})();
