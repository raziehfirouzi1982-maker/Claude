/* ایرانشهر — آیکون‌های تصویری (ساخت کاربر) و تصویر ورود */
(function(){
const D=window.GD, U=window.UI;
const P=n=>(n.startsWith('ic3/')?'':'ic/')+n+'.webp', IMG=n=>'<img class="ic" src="'+P(n)+'" alt="">';
D.IC=P;
// ادوات
const EQI={art:'artillery',tank:'mbt',apc:'wapc',truck:'truck',heli:'attackheli',fighter:'fighter',ship:'warship',sub:'sub',drone:'shahed'};
for(const k in D.EQ) if(EQI[k]) D.EQ[k].ic=IMG(EQI[k]);
// درخت‌ها
const TRI={sci:'atom',med:'medical',nuc:'radiation',ict:'chip',eng:'rig',eco:'chartup',ind:'factory',pol:'parliament',soc:'artplate',
  mil:'stargear',land:'tank',airf:'jet',msl:'missile',navy:'warship',spy:'spy',agr:'wheat',edu:'gradcap',spc:'satellite'};
D.TREES.forEach(t=>t.ic=P(TRI[t.id]||'bulb'));
// پژوهش: آیکون بر اساس واژه‌های نام
const KW=[[/ماهواره|فضا|مدار|فضانورد/,'satellite'],[/ماهواره‌بر|پرتاب/,'rocket'],[/هسته|اتم|آب سنگین|غنی|سانتریفیوژ|راکتور|همجوشی|آژانس/,'radiation'],[/هوش مصنوعی|کوانتوم|ابرکامپیوتر/,'aibrain'],
 [/دارو|پزشک|سلامت|بیمار|واکسن|ژن|سلول|بهداشت|امداد|پروتز|امید/,'medical'],[/زیست|نانو/,'dna'],[/لیزر|فوتون|فیزیک|ذرات|ابررسانا|مواد/,'flask'],
 [/رباتیک|خودکار/,'robotarm'],[/پهپاد|بی‌سرنشین|گلهٔ/,'shahed'],[/جنگنده|هوایی|خلبان|سوخت‌گیری|پرنده/,'fighter'],[/بالگرد/,'attackheli'],
 [/شیرین‌سازی|آبیاری|آبخیز|انتقال آب|آب و سد/,'pipeline'],[/موشک ضد|ضدناو|بالستیک ضد/,'ballistic'], [/زیردریایی/,'sub'],[/ناو|دریا|قایق|جزیره|اقیانوس|تکاوران دریایی|مین‌گذاری/,'warship'],[/پدافند|سپر/,'sam'],[/کروز/,'cruise'],[/موشک|کلاهک|هایپرسونیک|سوخت جامد/,'ballistic'],
 [/تانک|زره/,'mbt'],[/نفربر/,'wapc'],[/توپخانه|راکت‌انداز/,'mlrs'],[/سایبر|امنیت|رمز|حفاظت/,'lock'],[/اینترنت|نرم‌افزار|رایانش|ارتباطات|فیبر|الکترونیک|دیجیتال|شهرهای هوشمند/,'chip'],
 [/جاسوس|اطلاعات|شنود|ضدجاسوسی/,'spy'],[/نفت|میدان|پارس|برداشت/,'rig'],[/پالایش|پتروشیمی/,'refinery'],[/گاز|خط لوله/,'pipeline'],[/نفتکش/,'tanker'],
 [/خورشیدی|هیدروژن|گذار/,'solar'],[/برق|نیروگاه/,'powerplant'],[/بادی/,'wind'],[/بانک|ریال|پولی|صندوق/,'bank'],[/بورس|سرمایه/,'chartup'],[/مالیات|یارانه/,'coins'],
 [/تجاری|صادرات|کریدور|هاب/,'portcrane'],[/راه‌آهن|قطار|مترو|حمل‌ونقل/,'train'],[/فولاد|ذوب|معدن/,'mine'],[/کارخانه|تولید|صنعت|ماشین‌سازی|خودرو|چاپ/,'factory'],
 [/گندم|بذر|کشاورزی|غذا|گلخانه/,'wheat'],[/آب|سد|آبیاری|آبخیز/,'ic3/dam'],[/دانشگاه|مدرسه|مدارس|آموزش|نخبگان|سواد|هنرستان|استعداد|یادگیر/,'gradcap'],
 [/مجلس|پارلمان|شورا|قانون|دادگاه/,'parliament'],[/دیپلماسی|پیمان|تعامل|نگاه|چندجانبه/,'globe'],[/نظام|حکومت|ریاستی|متمرکز/,'crown'],[/آشتی|مشروعیت/,'dove'],
 [/حوزه|دین|زیارت|اربعین|ادیان/,'mosque'],[/رسانه|صداوسیما|روانی|عمومی/,'megaphone'],[/سینما|هنر|میراث|برند|بازی‌سازی|پویانمایی/,'artplate'],[/ورزش/,'medalstar'],
 [/مقاومت|محور/,'swords'],[/بسیج|سرباز|نیروی واکنش|کوهستان|تیربار/,'helmet'],[/لجستیک|پشتیبانی/,'truck'],[/دکترین|فرماندهی|بازدارندگی|جنگ/,'stargear']];
D.techIcon=t=>{ for(const [re,n] of KW) if(re.test(t.n)) return P(n); return P(TRI[t.t]||'bulb'); };
// نقشه: نشانهٔ یگان‌ها
const UNI={div:'mbt',sq:'fighter',nv:'warship','div:inf':'helmet','div:mech':'wapc','div:arm':'mbt','div:sf':'heli','div:garr':'jeep'}, cache={}; U.UNI=UNI;
const im=n=>{ if(!cache[n]){ const i=new Image(); i.src=P(n); i.onload=()=>{ U.redraw&&U.redraw(); }; i.onerror=()=>{ i.bad=(i.bad||0)+1; if(i.bad<4) setTimeout(()=>{ i.src=P(n)+'?'+i.bad; },900*i.bad); }; cache[n]=i; } return cache[n]; };
U.unitImg=k=>im(UNI[k]||'mbt'); U.unitSrc=k=>P(UNI[k]||'mbt'); U.preIcons=()=>Object.values(UNI).forEach(im); if(!window.GD.IC2) U.preIcons();
U.drawIcon=function(ctx,k,x,y,col,mine){ const i=im(UNI[k]||'mbt'); if(i.complete&&i.naturalWidth){ ctx.drawImage(i,x-12,y-12,24,24); } else { ctx.fillStyle='#fff'; ctx.fillText(k==='sq'?'✈':k==='nv'?'⚓':'⚔',x,y); } };
// منوها
const tabI={gov:'parliament',eco:'coins',mil:'medalstar',dip:'globe',res:'atom',int:'spy',log:'dossier'};
document.querySelectorAll('#tabs button').forEach(b=>{ const n=tabI[b.dataset.tab]; if(n) b.querySelector('i').innerHTML=IMG(n); });
const modeI={'1':'flag','2':'protest','3':'tank','4':'alliance','home':'globe'};
document.querySelectorAll('#modes button').forEach(b=>{ const n=modeI[b.dataset.m]; if(n) b.querySelector('i').innerHTML=IMG(n); });
const st=document.getElementById('start'); if(st) st.classList.add('splash');
})();
