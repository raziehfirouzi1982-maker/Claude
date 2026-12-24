/* ایرانشهر — آیکون برای سطرها و عنوان‌هایی که تصویر نداشتند؛ بعد از gov.js. فقط نمایش است و چیزی از بازی را عوض نمی‌کند. */
(function(){
if(typeof document==='undefined') return; const sh=document.getElementById('sheet'); if(!sh) return;
const L=[[/^رضایت( مردم)?$/,'people'],[/^حامیان( نظام)?$/,'supporters'],[/^نیروی انسانی/,'manpower'],[/^قدرت سیاسی$/,'scroll'],[/^مسئولان$/,'cabinet'],[/^استان‌های پرتنش|^ناآرامی$/,'tension'],
 [/^یارانه/,'subsidy'],[/^مالیات/,'tax'],[/^بودجهٔ? ?|^هزینه‌?ها?$/,'budget'],[/^(رسانه|دین و رسانه)/,'media'],[/^پروژهٔ? ?ملی|^پروژه‌های ملی/,'project'],[/^آب، برق و کار|^برق$/,'!powerplant'],[/^آب$/,'dam'],[/^کار$|^بیکاری|^طرح اشتغال/,'jobs'],
 [/^چاپ پول/,'moneyprint'],[/^(اوراق|فروش اوراق)/,'bond'],[/^(طلا|ذخیرهٔ? (طلا|ارز)|خزانه$)/,'goldbar'],[/هرمز/,'hormuz'],[/^(رزمایش|مانور|جابه‌جایی|عملیات)/,'deploy'],[/^شبکهٔ? برون|^شبکه‌ها/,'network'],[/^ضدجاسوسی|^مأمور/,'counterintel'],
 [/^دستاوردها|^۰? ?.* از ۲۴$/,'trophy'],[/^راه و لجستیک|^سطح راه|^توسعهٔ راه/,'road'],[/^امنیت$|^یگان ویژه|^نیروی انتظامی/,'police'],
 [/^راه‌آهن/,'rail'],[/^مترو/,'metro'],[/بیمارستان/,'hospital'],[/^شهر دانش/,'campus'],[/^دولت بی‌کاغذ/,'server'],[/^کمربند سبز/,'greenhouse'],[/^(مسکن|خانه‌سازی|خانه برای)/,'city'],[/^جمعیت$/,'city'],[/^سطح توسعه$/,'city'],
 [/^(پیشنهاد مشاور|کار پیشنهادی)$/,'talk'],[/^جایگاه‌های پژوهش/,'micro'],[/^چهرهٔ دولت/,'stamp'],[/^اگر همین امروز/,'hourglass'],[/^هدف‌های نزدیک/,'trophy']];
const st=document.createElement('style'); st.textContent='img.ic.i3{width:24px;height:24px;margin-inline-end:5px;filter:drop-shadow(0 1px 1px #000a)}h3 img.ic.i3{width:26px;height:26px}'; document.head.appendChild(st);
const Q='.row>b:first-child,.row>span:first-child,h3,.card>b:first-child,.off>div>b';
function run(){ sh.querySelectorAll(Q).forEach(e=>{ if(e.dataset.i3||e.querySelector('img,svg,.face')) return; e.dataset.i3=1; if(e.closest('.tech')) return; const p=e.parentElement; if(p&&p.closest('.off,.lawh,.agh')&&p.closest('.off,.lawh,.agh').querySelector('img')) return;
  const t=e.textContent.trim(), m=L.find(q=>q[0].test(t)); if(!m) return; const i=document.createElement('img'); i.className='ic i3'; i.alt=''; i.src=m[1][0]==='!'?'ic/'+m[1].slice(1)+'.webp':'ic3/'+m[1]+'.webp'; e.prepend(i); }); }
let q=0; new MutationObserver(()=>{ if(!q){ q=1; Promise.resolve().then(()=>{ q=0; run(); }); } }).observe(sh,{childList:true,subtree:true}); run();
})();
