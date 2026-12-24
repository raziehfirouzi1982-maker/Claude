/* ایرانشهر ۱.۷ — باز شدن برگه‌ها همراه راهنما و معرفی یک‌خطی بخش‌ها؛ بعد از gov.js و پیش از icons.js */
(function(){
const E=window.ENG, U=window.UI, fa=E.fa; if(!U||!U.sheets||typeof document==='undefined') return; const S=()=>U.getS(); const $=q=>document.querySelector(q), $$=q=>[...document.querySelectorAll(q)];
/* سه برگه فقط تا وقتی بسته‌اند که راهنما معرفی‌شان کند؛ با رد کردن راهنما یا بار کردن بازی همه بازند */
const L=[
 ['mil','نظامی','لشکر بساز، آموزش بده و فرمانده انتخاب کن.'],
 ['dip','دیپلماسی','با کشورها تجارت کن، دوست پیدا کن یا بهانهٔ جنگ بساز.'],
 ['int','اطلاعات','وزارت اطلاعات از درون مراقبت می‌کند و اطلاعات سپاه بیرون از مرز کار می‌کند.'],
 ['govseg:oil','نفت و انرژی','تولید و فروش نفت؛ بزرگ‌ترین درآمد کشور.'],
 ['govseg:fac','کارخانه‌ها','کدام استان چه می‌سازد و کجا جای خالی دارد.'],
 ['govseg:pol','نظام و برنامه‌ها','نوع نظام و برنامه‌های چندماههٔ سیاسی.'],
 ['govseg:opp','اپوزیسیون','با مخالفان گفت‌وگو کن یا کنارشان بگذار.'],
 ['govseg:rel','دین و فرهنگ','حوزه، فرهنگ و نفوذ نرم در منطقه.'],
 ['milseg:ops','عملیات','رزمایش، مانور، تنگهٔ هرمز و خط تعادل جنگ‌ها.'],
 ['milseg:prod','تولید جنگ‌افزار','کارخانه‌های نظامی را به خط تولید وصل کن.'],
 ['milseg:cmd','فرماندهان','هر فرمانده سبک جنگ خودش را دارد.'],
 ['milseg:tpl','الگوی لشکر','ترکیب لشکرها را خودت طراحی کن.'],
 ['milseg:mkt','بازار سلاح','از کشورهای دوست جنگ‌افزار بخر.']];
const M={}; L.forEach(x=>M[x[0]]=x); const TB=['mil','dip','int'];
const lock=k=>{ const s=S(); return !!(s&&s.unl&&TB.includes(k)); };
E.hooks.newGame.push(s=>{ if(s.gd){ s.unl=1; s.nw={}; L.forEach(x=>s.nw[x[0]]=1); } });
E.hooks.load.push(()=>{ const s=E.S(); if(typeof s.unl==='object') delete s.unl; else if(!s.gd) delete s.unl; });
/* skip=true: راهنما رد شد، پس معرفی‌های کوتاه هم نمی‌آید */
U.tabsOpen=skip=>{ const s=S(); if(!s) return; if(skip) delete s.nw; if(s.unl){ delete s.unl; if(!skip){ U.toast('نظامی، دیپلماسی و اطلاعات باز شد'); if(U.snd) U.snd('good'); } } paint(); };
function paint(){ const s=S(), n=(s&&!s.unl&&s.nw)||{}; $$('#tabs button').forEach(b=>{ const k=b.dataset.tab; b.classList.toggle('lk',lock(k)); b.classList.toggle('nw',TB.includes(k)&&!!n[k]); }); }
const cap=(e,k)=>{ if(!k||!M[k]) return; if(lock(k)){ e.stopImmediatePropagation(); e.preventDefault(); U.toast('«'+M[k][1]+'» چند قدم دیگر در راهنما باز می‌شود'); return; } const s=S(); if(s&&s.nw&&s.nw[k]){ delete s.nw[k]; setTimeout(()=>{ paint(); intro(k); },30); } };
function intro(k){ const b=$('#sheet .body'); if(!b||$('#sheet').hidden) return; const d=document.createElement('div'); d.className='card unl'; d.innerHTML='<b>'+M[k][1]+'</b><p class="mut">'+M[k][2]+'</p>'; b.insertBefore(d,b.firstChild); }
$('#tabs').addEventListener('click',e=>{ const b=e.target.closest('button'); if(b) cap(e,b.dataset.tab); },true);
$('#sheet').addEventListener('click',e=>{ const b=e.target.closest('.seg button[data-act]'); if(b) cap(e,b.dataset.act); },true);
const bt0=U.onBoot; U.onBoot=function(){ const r=bt0&&bt0.apply(U,arguments); paint(); return r; };
const st=document.createElement('style'); st.textContent='#tabs button.lk{opacity:.42;filter:grayscale(.8)}#tabs button.lk.bd::after{display:none}#tabs button.lk::before{content:"";position:absolute;top:5px;right:calc(50% + 8px);width:9px;height:7px;border-radius:2px;background:#ffe08a;box-shadow:0 -4px 0 -2px #ffe08a}#tabs button.nw i{animation:unw 1.4s cubic-bezier(.34,1.4,.5,1) infinite}#tabs button.nw{color:#ffe08a}@keyframes unw{0%,55%,100%{transform:none}25%{transform:translateY(-3px) scale(1.08)}}.card.unl{border-color:#d6a72c;background:#1c2a1f}.card.unl b{color:#ffe08a}'; document.head.appendChild(st);
})();
