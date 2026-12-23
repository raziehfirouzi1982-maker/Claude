# حافظهٔ چنل «بازی-ایرانشهر» — گروه «بازی سازی»

کپی خلاصهٔ MEMORY.md آن چنل در ۱۷ دسامبر ۲۰۲۶.

- اولین بازی کاربر: بازی استراتژی بزرگ موبایلی (سبک grand-strategy) دربارهٔ مدیریت ایران، نام کاری «ایرانشهر». باید ایدهٔ خود کاربر و اصیل باشد، نه کپی بازی موجود. جواب فارسی و کوتاه؛ در مصرف کردیت صرفه‌جویی شود.
- خواسته‌ها: نقشهٔ استان‌ها؛ حالت‌های داستانی از ۱۳۵۷، ۱۳۸۴، ۱۴۰۱ با رویدادها و مسئولان واقعی؛ حالت آزاد/تصادفی؛ درخت پژوهش (علم، سیاست، اقتصاد، نظامی)؛ انتخاب نظام سیاسی؛ نصب و عزل مسئولان؛ درصد رضایت مردم؛ عدد حامیان نظام که نیرو و قدرت را بالا می‌برد؛ دیپلماسی، تجارت، جنگ و نفوذ با همهٔ کشورها؛ کارخانه‌ها؛ خرید درون‌برنامه‌ای با درگاه‌های پرداخت ایرانی.
- خواسته‌های ۱۷ دسامبر: بودجه به میلیارد تومان؛ سیاستمداران واقعی؛ همهٔ کشورها با استان‌هایشان؛ موشک، جنگنده و نیروی دریایی؛ سقف جایگاه برای هر منطقه (مثلاً ۵ نظامی)؛ ۴ حالت نقشه: نام‌ها / رضایت سبز-زرد-قرمز / لجستیک-اقتصاد-نظامی با یگان‌های جابه‌جاشونده / دیپلماسی با متحدان آبی و جابه‌جایی یگان در خاک متحد؛ اتحادها قابل تغییر؛ خود Claude بازی را تست و رفع اشکال کند.
- چهار ایدهٔ اولیه رد شد؛ پیش‌نمایش «فلات» ساخته شد. نسخهٔ v2 بازی (HTML/JS) در پوشهٔ فایل‌های پروژه iran-game/؛ نسخهٔ v3 قرار است در PR ۱۰ بیاید.
- ۱۷ دسامبر: کاربر برای صرفه‌جویی کردیت گفت کار متوقف شود تا ریست ۵ ساعته؛ ادامه زمان‌بندی شد. باقی‌مانده: تست روی گوشی افقی، لینک انتشار، v3 در PR ۱۰، و راهنمای انتشار و پرداخت ایرانی.

## به‌روزرسانی ۱۸ تا ۱۹ دسامبر
- قانون‌های کاربر (۱۹ دسامبر): «دیگه چیزی رو انگلیسی ننویس»؛ هر دور اول پیش‌نمایش وب به‌روز شود و APK فقط وقتی کاربر بخواهد ساخته شود؛ منبع تصاویر هرگز داخل بازی نشان داده نشود.
- ۱۸ دسامبر: کاربر یک بار دیگر بازی کامل از اول و رفع ایرادها خواست؛ فقط با کردیت اضافه، و قبل از رسیدن به کردیت پلن Pro توقف و خبر.
- APK ۰.۷ هنگام باز شدن کرش کرد؛ ۰.۷.۱ درست شد؛ ۰.۸: مرزهای نرم، سایه‌های سبز/قرمز دیپلماسی، حملهٔ هوایی/دریایی/موشکی با لمس منطقه، آیکون یگان‌ها، موشن شروع، شروع عمودی و بعد افقی.
- کاربر ۷ برگهٔ آیکون (۱۶۱ آیکون) فرستاد که برش خورد و در بازی رفت.
- web/realdata.js: نفت، ارز، سال فناوری‌ها، پایگاه‌های آمریکا، مسئولان و ۱۷ رویداد واقعی؛ گزارش منطق در iran-game/logic/REPORT.md.
- web/mideast.js: ۶۹ رویداد خاورمیانه؛ رویدادهای آیندهٔ کشوری که ایران فتح کرده حذف می‌شود.
- APK ۱.۱ تحویل شد: ۱۴۸۱ چهره، نقشه‌های نقاشی‌شده، استان‌های هر دوره (۲۳/۳۰/۳۱)، هرمز و نیروی دریایی.
- فهرست ایرادهای ۱.۲ در iran-game/logic/TODO-1.2.md؛ کار تا ریست کردیت متوقف شد.

## به‌روزرسانی ۲۳ دسامبر ۲۰۲۶
خلاصهٔ حافظهٔ آن چنل در ۲۳ دسامبر ۲۰۲۶ (خلاصه‌شده توسط چنل اصلی، نه متن کامل).

- First mobile game of the user: original grand-strategy game about running Iran. Asked for: provinces map; story modes from 1357, 1384, 1401; free mode; research trees; political system choice, appoint/dismiss officials; satisfaction %; diplomacy/trade/war with all countries; factories; Iranian in-app payment; billion toman; real politicians; missiles/fighters/navy; per-region slot caps; 4 map modes (names, satisfaction, logistics, diplomacy).
- Rules: be economical with credit. 2026-12-19: «دیگه چیزی رو انگلیسی ننویس». Update the web preview first each round; APK only when asked. Never show image credits in the game. 2026-12-23: «عکس ها رو تو زیپ نده همینجا بفرست». Face images never go in git (public repo).
- 2026-12-22: review delivered as a Persian Claude Doc «نقد بی‌رحمانهٔ بازی ایرانشهر». User: «بله، شروع کن», then asked for the fixes, faces checked against real people first, and more attractive, optimised 3D terrain, buildings, barracks and force movement.
- 1.4: lose/goals/report card, faster start, caps, 3 save slots. 1.5: lasting decisions, war aims, negotiation, 14 endings, difficulty, sound, landscape layout. 1.6 (2026-12-23): national projects, water/power/jobs limits, 28 events + 7 story chains, 24 achievements, music, bigger text, 3D map v2 merged, 32 repainted faces placed. Preview 1798032350-b901 (44 MB), commits b245c3d + 152dea1 on the PR 10 branch.
- Map source: iran-game/map3d/v2/ (INTEGRATE.md); shaders render without a browser via map3d/build/test/glr.js. Older versions in v3/_old/.
- Open: test on a real phone/browser, music not heard; store/permit decision (user); payment + APK on the user's ask (APK needs onBackPressed in MainActivity); 13 Iranians + Shamseddin Hosseini have no photo; small tutorial battle; step-by-step unlocking of tabs.
