/* ایرانشهر: موشن آغاز برنامه، صفحهٔ بارگذاری و چرخش صفحه (عمودی در ورود، افقی در بازی) */
(function(){ const U=window.UI; const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const words=(s,cls,d0,st)=>s.split(' ').map((w,i)=>'<span class="'+cls+'" style="animation-delay:'+(d0+i*st)+'ms">'+w+'</span>').join(' ');
// چرخش: در APK از پل اندروید، در مرورگر از Screen Orientation
U.orient=function(o){ try{ if(window.IranBridge&&IranBridge.orient){ IranBridge.orient(o); return; } }catch(e){}
  try{ if(screen.orientation&&screen.orientation.lock) screen.orientation.lock(o==='p'?'portrait':'landscape').catch(()=>{}); }catch(e){} };
// موشن آغاز
// لایهٔ آغاز از اول در خود صفحه است تا پیش از بارگذاری اسکریپت‌ها هیچ فریمی از منو دیده نشود
let intro=document.getElementById('intro'); if(!intro){ intro=document.createElement('div'); intro.id='intro';
  intro.innerHTML='<div class="glow"></div><svg class="ring" viewBox="0 0 200 200"><circle cx="100" cy="100" r="84"/><circle class="r2" cx="100" cy="100" r="72"/></svg><div class="ttl"><h1>ایرانشهر</h1><i class="ln"></i><p></p></div><div class="skip">برای ورود لمس کن</div>';
  document.body.appendChild(intro); }
intro.querySelector('p').innerHTML=words('سرنوشت ایران در دستان توست','w',1350,110); U.orient('p');
// تا فونت و تصویر ورود آماده نشده، انیمیشن شروع نشود تا متن نپرد
const sp=new Image(); sp.src='ic/splash.webp'; sp.decode&&sp.decode().catch(()=>0); // تصویر منو در پس‌زمینه آماده می‌شود
const ready=Promise.race([document.fonts?document.fonts.load('900 40px Vazirmatn','ایرانشهر').catch(()=>0):Promise.resolve(), new Promise(r=>setTimeout(r,700))]);
ready.then(()=>{ intro.classList.add('go'); setTimeout(end, RM?1400:4600); setTimeout(()=>intro.classList.add('ready'), 900); });
const stEl=document.getElementById('start'); if(stEl) stEl.classList.add('pre');
let gone=false; const end=()=>{ if(gone) return; gone=true; intro.classList.add('out'); setTimeout(()=>{ intro.remove(); if(stEl){ stEl.scrollTop=0; stEl.classList.remove('pre'); stEl.classList.add('enter'); setTimeout(()=>stEl.classList.remove('enter'),1400); } },460); };
intro.addEventListener('click',()=>{ if(intro.classList.contains('ready')) end(); });
// بارگذاری هنگام ورود به هر حالت
const MSG={e57:'زمستان ۱۳۵۷؛ کشور در آستانهٔ تغییر است',e84:'تابستان ۱۳۸۴؛ پرونده‌ها روی میز توست',e01:'۱۴۰۱؛ جامعه منتظر تصمیم توست',free:'فروردین ۱۴۰۵؛ جهانی تازه پس از توافق',load:'بازگشت به بازی ذخیره‌شده'};
U.loadGame=function(fn, era){ const L=document.createElement('div'); L.id='loading';
  const MI={e57:'1357',e84:'1384',e01:'1401',free:'1401'}[era];
  L.innerHTML=(MI?'<div class="lmap" style="background-image:url(mapimg/iran-'+MI+'.webp)"></div>':'')+'<div class="box"><b>'+words('در حال آماده‌سازی بازی','w',0,90)+'</b><p>'+words(MSG[era]||'جهان در حال ساخته شدن است','w',380,70)+'</p><div class="bar"><i></i></div></div>';
  document.body.appendChild(L); U.orient('p');
  setTimeout(()=>{ try{ fn(); }finally{ setTimeout(()=>{ L.classList.add('out'); setTimeout(()=>L.remove(),450); }, 120); } }, RM?300:1150); };
})();
