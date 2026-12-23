# نقشهٔ سه‌بعدی ایرانشهر، نسخهٔ ۲: راهنمای ادغام

محل آماده‌سازی: `iran-game/map3d/v2/`. تا تأیید کاربر، `v3/web/map3d` بازی دست نخورده است.

## چه عوض شده
- **حجم:** پوشهٔ map3d از ۵۲٫۰ به ۵٫۹ مگابایت. عکس‌های زمین (`af*`, `at*`, `*-albedo`) حذف شدند؛ رنگ زمین در شیدر از ارتفاع + `biome.webp` + `sea.webp` ساخته می‌شود. ارتفاع‌ها وب‌پی فشرده‌اند و خشکی در کانال آلفاست (ساخت: `build/shrink.py`, `build/biome.py`).
- **مدل‌ها:** ۹ ساختمان در ۳ سطح (سالم، ساده برای دور، ویرانه)، ۱۵ یگان، شهر، خودرو، کامیون، قطار، کشتی. همه با کد، ۴۰ کیلوبایت. پویانمایی رادار، پرچم، ملخ، برجک و جرثقیل در شیدر است.
- **رسم:** هر نوع مدل یک فراخوان نمونه‌ای. در آزمون گره با دادهٔ واقعی: بیشینهٔ ۴۲ فراخوان و ۹۹ هزار مثلث در کل گشت؛ نسخهٔ ۱ فقط زمینش ۸۰ هزار مثلث بود.
- **راه‌ها:** نوار سه‌بعدی، تیز در هر زوم، پهن‌تر با هر سطح، راه‌آهن در سطح ۵، سوختگی با آسیب.
- **کیفیت خودکار:** اگر فریم بالای ۳۶ میلی‌ثانیه بماند، سه پله کم می‌کند. روی گوشی، وقتی کاربر کاری نمی‌کند و جنگی نیست، نیمی از فریم‌ها رسم می‌شود.

## قدم ۱: جایگزینی بی‌خطر
1. `v3/web/map3d` را به `v3/_old/map3d-v1` ببر و محتوای `map3d/v2/map3d` را جایش بگذار.
2. ترتیب اسکریپت‌ها در `index.html` همان است (three، m3json، models3d، map3d، map3dui).
3. `map3dui.js` نسخهٔ ۱٫۵ بدون تغییر کار می‌کند: همهٔ تابع‌هایی که صدا می‌زند هست و کلید `iranshahr-flat` پیش از بار شدن نقشه بررسی می‌شود، پس به این نسخه ربطی ندارد. `roads.json`, `tiles.json` و `iran.json` فقط در `m3json.js` هستند.

## قدم ۲: پیوندهای پیشنهادی در map3dui.js (بعد از `ready=true`)
```js
// راه‌ها: دو خط road(...) را از overlay بردار و این را یک‌بار صدا بزن
M3.roads(window.M3J['roads.json'].E, {level:i=>{const x=U.getS()?.R[i]; return x?x.inf||0:0;}, dmg:i=>{const x=U.getS()?.R[i]; return x?x.rd||0:0;}});
// شهرها: یک‌بار پس از شروع بازی
REG.forEach((r,i)=>M3.city('c'+i,{x:r.lx,y:r.ly,pop:Math.min(1,Math.max(.1,(Math.log10(r.w||1e5)-4.6)/2.6)),inf:0,iran:r.o0==='IRN'}));
// سطح ساختمان: در add(...) داخل M3.site(id,{…}) مقدار lv را هم بده (۱ تا ۳). موتور هنوز سطح ندارد؛ تا آن زمان مثلاً:
//   lv: 1 + Math.min(2, Math.floor((x.inf||0)/2))
// جای ساختمان‌ها: در slots حلقه را از k=14 شروع کن و فاصلهٔ ۰٫۶۲ را ۱٫۲۵ کن تا روی شهر ننشینند
```
یگان‌ها (به‌جای نشان دوبعدی، از زوم ۳ به بالا؛ نشان‌های دوبعدی در `ui.js` و `war.js` باید پنهان شوند):
```js
const seenU=new Set();
function syncUnits(){ const S=U.getS(); if(!S) return; const G={}; S.U.forEach(u=>{ if(u.sz!=null&&!D.SEA) return; const mv=U.isMoving&&U.isMoving(u); const k=[u.r,u.o,u.k,u.tpl||'',mv?u.path[0]:'',u.sz??''].join('|'); (G[k]=G[k]||[]).push(u); });
  const now=new Set(); for(const k in G){ const u=G[k][0]; let x=REG[u.r]?.lx, y=REG[u.r]?.ly; if(x==null) continue;   // ناوگروه در پهنهٔ دریا: مرکز همان پهنه را بده
    if(U.isMoving&&U.isMoving(u)){ const b=REG[u.path[0]], f=Math.min(1,(u.pg||0)+U.dayFrac()/Math.max(1,u.leg||1)); x+=(b.lx-x)*f; y+=(b.ly-y)*f; }
    now.add(k); M3.unit(k,{k:u.k==='div'?(u.tpl||'inf'):u.k, x, y, n:G[k].length, side:u.o==='IRN'?'#e0ad2e':'#c8432f'}); }
  for(const k of seenU) if(!now.has(k)) M3.removeUnit(k); seenU.clear(); now.forEach(k=>seenU.add(k)); }
```
کافی است x و y هر فریم داده شود؛ نقشه خودش سمت، شتاب، گردوخاک، کف موج، ستون و آرایش ایست را می‌سازد و یگان‌های هم‌جا را کنار هم می‌چیند. در زوم کم یگان‌های هم‌رنگ نزدیک یکی می‌شوند.

اثرها در `E.onFx`: `bomb`/`air` ← `M3.sortie(from,to,{k:'sq',n,side,onHit})`، `msl` ← `M3.strike(from,to,'msl',onHit,icpt)`، `battle` ← `M3.attack(unitId,to,{salvos})`، `naval` ← `M3.attack` روی ناوگروه.

## API تازه
`site(id,{lv})` · `unit(id,{k,x,y,n,side,name,dmg,hidden})` · `move(id,to|[[x,y],…],{dur,onArrive})` · `attack(id,to,{salvos,onHit,onEnd})` · `removeUnit(id)` · `sortie(from,to,{k:'sq'|'bomb'|'dr',n,side,dur,onHit,onEnd})` · `route(a,b,'land'|'sea'|'air')` · `roads(E,{level,dmg})` · `city(id,{x,y,pop,inf,iran})` · `removeCity(id)` · `night(0..1)` · `setQuality(0..2)` · `stats()`
نوع یگان: inf mech arm sf garr art msl ad sq bomb dr heli nv boat sub (و cargo، tanker برای کشتی بازرگانی).
API نسخهٔ ۱ (init, setView, pick, project, heightAt, isLand, slopeAt, invalidateOverlay, site, removeSite, strike, boom, float, label, unlabel, resize, onFrame) همان است.

## آزمون‌نشده
روانی و شکل روی مرورگر و گوشی واقعی. آزمون‌های موجود: اجرای کامل گشت و همهٔ API در node با DOM ساختگی و دادهٔ واقعی (`build/test/`).

---
# نسخهٔ ۲٫۱ (۲۳ دسامبر): زوم میانی، حرکت یگان‌ها، پدافند
- **زوم میانی:** اندازهٔ ساختمان و یگان روی صفحه با دور شدن کم می‌شود (`pxCurve`)، دوربین زودتر کج می‌شود، ارتفاع ایران ۱۶ نمونه در واحد است (`iran-height.webp`، ۶۵۰ کیلوبایت، ساخت: `build/iran16.py`)، بیرون ایران آبراهه‌ها در کارت گرافیک ساخته می‌شوند. در لایهٔ نقاشی بازی بهتر است خط ساحل (کمان‌هایی که فقط یک صاحب دارند) کشیده نشود، چون از ساحل نقشه درشت‌تر است؛ نمونه در `overlay` فایل demo.js.
- **`inf`** حالا دستهٔ سرباز با گام و تفنگ و پرچم به رنگ `side` است؛ کامیون قبلی `trk` شد.
- **گشت خودکار:** یگان ایستادهٔ زمینی دور جایش قدم می‌زند، جنگنده هشت لاتین می‌پرد، از پایگاه هوایی گاهی دو جنگنده برمی‌خیزند. خاموش کردن: `M3.ambient=false`. جای منطقی یگان عوض نمی‌شود.
- `attack(id,to,{salvos,onHit,onEnd})` برای همهٔ یگان‌ها: پیاده رسام می‌زند، بالگرد راکت، جنگنده و بمب‌افکن خودش سورتی می‌رود و برمی‌گردد، `dr` پهپاد انتحاری می‌فرستد.
- `strike(from,to,kind,onHit,icpt,o)`: `kind` = `msl` | `dr` | `cru`. اگر `icpt` بدهی رهگیری می‌شود (رادار، قفل، پرتاب، انفجار، سقوط تکه‌ها). `o`: `ad:[[x,y],…]` جای آتشبارهای مدافع (بدون آن نزدیک‌ترین پدافند روی نقشه، از هر طرف)، `miss` تعداد موشک خطا، `tryAd:true` پدافند شلیک می‌کند ولی موشک رد می‌شود، `far:true` بدون صحنهٔ پرتاب، `dur` ثانیه.
- `dogfight(x,y,{dur,win,lose,onEnd})` رنگ برنده و بازنده؛ `sortie(…,{lose:n,onLose})` سقوط n هواگرد به دست پدافند، `patrol:true` بدون بمب.
- آزمون: `build/test/glr.js` شیدرهای واقعی را بدون مرورگر با بستهٔ gl در node رندر می‌کند (`npm i gl@10.0.0-rc.3 @napi-rs/canvas sharp`).
