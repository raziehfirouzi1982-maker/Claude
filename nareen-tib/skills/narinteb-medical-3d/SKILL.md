---
name: narinteb-medical-3d
description: >-
  Builds a complete OFFLINE 3D medical animation (one self-contained Three.js .html) for the Narin Teb / نارین طب project from just an organ name + a problem + a product — no model upload, no drag & drop. Auto-picks the matching anatomy .glb from assets/catalog.json (leg, foot, hand, arm, head, spine, ribcage, pelvis, full body, heart, lung, liver, kidney, stomach, tumor) and embeds it as Base64; unknown organs and skin close-ups get a generated procedural organic model. Creates procedural wounds (diabetic ulcer, cut, burn, inflammation, redness, dry skin) with depth and a healing timeline, then animates the product (patch, gel, spray, ointment, applicator/cotton swab, medical gloves) in numbered STEP 1-4 with Persian/English subtitles, studio lighting, cinematic camera and Play/Pause/Reset. Use whenever the user names a body part/organ with a wound, skin problem or Narin Teb product (e.g. «پا زخم دیابتی پچ», «قلب التهاب اسپری», «دست سوختگی ژل»), or asks for a 3D medical / wound-care animation.
---

# narinteb-medical-3d — انیمیشن سه‌بعدی پزشکی «نارین طب»

کاربر فقط **اندام + مشکل + محصول** را می‌گوید؛ تو یک دستور اجرا می‌کنی و **یک فایل HTML کامل و آفلاین** تحویل می‌دهی.
هیچ‌چیز را از کاربر نخواه (نه مدل، نه آپلود، نه Drag & Drop). فقط اگر واقعاً مبهم بود یک سؤال کوتاه بپرس؛ وگرنه پیش‌فرض‌ها را اعمال و در پایان بگو چه انتخاب کردی.

## 1) ورودی را به سه چیز تبدیل کن

| چیز | مثال‌های کاربر | مقدار پیش‌فرض اگر نگفت |
|---|---|---|
| **اندام** `--organ` | پا، کف پا، پاشنه، دست، بازو، سر، ستون فقرات، قفسه سینه، لگن، بدن کامل، قلب، ریه، کبد، کلیه، معده/روده، تومور، لایه‌های پوست، مغز، طحال، پانکراس… | (الزامی) |
| **مشکل** `--problem` | زخم دیابتی، بریدگی، سوختگی، التهاب، قرمزی، خشکی پوست/ترک پاشنه | زخم دیابتی |
| **محصول** `--product` | پچ (نیمه‌شفاف)، ژل، اسپری، پماد/کرم، اپلیکاتور/گوش‌پاک‌کن، دستکش پزشکی | پچ |

نام فارسی/انگلیسی/مترادف همه پذیرفته می‌شود (نرمال‌سازی «ي/ك»، نیم‌فاصله و غلط املایی کوچک انجام می‌شود).
فهرست دقیق اندام‌های آماده: `python3 scripts/build_scene.py --list`

## 2) اجرا (همیشه همین یک دستور)

```bash
# مسیر اسکیل: معمولاً /mnt/skills/user/narinteb-medical-3d/ (یا هر جا که این SKILL.md هست). اسکریپت از هر مسیری اجرا می‌شود.
python3 /mnt/skills/user/narinteb-medical-3d/scripts/build_scene.py \
  --organ "کف پا" --problem "زخم دیابتی" --product patch \
  --out /mnt/user-data/outputs/narinteb-foot-diabetic-patch.html
```

اسکریپت خودش این کارها را می‌کند (بدون اینترنت، فقط کتابخانه‌ی استاندارد پایتون):
1. اندام را از `assets/catalog.json` پیدا می‌کند و `.glb` مربوطه را **Base64** مستقیم داخل HTML جاسازی می‌کند؛ Three.js، فونت Vazirmatn و لوگوی نارین طب هم داخل همان فایل است.
2. اگر اندام در آرشیو نبود → **به‌طور خودکار مدل ارگانیک رویه‌ای** می‌سازد (هندسه‌ی نرم + بافت Canvas واقع‌گرایانه + MeshPhysicalMaterial). نیازی به اقدام تو نیست.
3. صحنه‌ی زخم/پاتولوژی را روی نقطه‌ی مناسب می‌سازد و پویانمایی محصول را با STEP 1 تا 4 اضافه می‌کند.

خروجی را در پوشه‌ی خروجی (`/mnt/user-data/outputs/` در Claude.ai، یا پوشه‌ی کاری) ذخیره کن و لینک/فایل را به کاربر بده. اندازه‌ی معمول: ۱ تا ۵ مگابایت.

### گزینه‌های مفید
| گزینه | کاربرد |
|---|---|
| `--view auto\|skin\|anatomy` | `skin` = نمای نزدیک پوست رویه‌ای؛ `anatomy` = ضایعه روی خود مدل GLB (برای اندام‌های داخلی همیشه همین است) |
| `--region heel\|ball\|arch` یا `"0.5,0.5"` | محل زخم روی کف پا / مختصات دلخواه |
| `--severity 0..1` ، `--size 0.5..1.6` | شدت و اندازه‌ی ضایعه |
| `--skin-tone light\|medium\|olive\|brown\|dark` | رنگ پوست |
| `--days 0,3,7,14,21` | برچسب‌های تایم‌لاین بهبود |
| `--product-name "Exidal"` `--tagline-fa/--tagline-en` | نام و شعار روی بطری/کارت پایانی |
| `--title-fa/--title-en`، `--steps-json steps.json` | عنوان و متن دلخواه ۴ مرحله (`[{fa,en,subFa,subEn}×4]`) |
| `--lang both\|fa\|en` ، `--theme dark\|light` | زبان زیرنویس و تم |
| `--format vertical` | قاب ۹:۱۶ با **ناحیه‌ی امن اینستاگرام** (۲۲۰px بالا، ۴۵۰px پایین، ۳۵px کناره‌ها، ستون ۱۰۰px سمت راست خالی) |
| `--quality low` | بافت‌های سبک‌تر برای کارت‌گرافیک ضعیف |
| `--no-intro-model` | حذف نمای آناتومی ابتدایی (HTML کوچک‌تر) |
| `--model my.glb` | جاسازی مدل **خودِ کاربر** به‌جای کاتالوگ (اختیاری) |
| `--config cfg.json` | ادغام تنظیمات کامل JSON روی پیکربندی تولیدشده |

## 3) کاری که خروجی انجام می‌دهد (برای توضیح به کاربر)

* **توالی:** معرفی (مدل واقعی آناتومی + نشانگر ضایعه) → نمایش مشکل با برچسب‌های سه‌بعدی → **STEP 1…4** → تایم‌لاین بهبود (روز ۰ تا ۲۱) → کارت پایانی با مکثِ بیش از ۱ ثانیه.
* **چهار مرحله‌ی هر محصول** (متن فارسی + انگلیسی):
  * پچ: تمیز کردن ← کندن لایه‌ی محافظ (دست دستکش‌دار) ← قرار دادن پچ ← پوشش و بهبود
  * ژل: شستشو ← خارج کردن ژل (تیوب) ← پخش با انگشت ← لایه‌ی محافظ و بهبود
  * اسپری (الهام‌گرفته از Exidal): برداشتن درپوش ← نشانه‌گیری ← اسپری (پمپ + ابر ذرات) ← خشک شدن و بهبود
  * پماد: باز کردن قوطی ← برداشتن با اپلیکاتور ← لایه‌ی نازک ← پوشش و بهبود
  * اپلیکاتور/گوش‌پاک‌کن: آماده‌سازی ← آغشته کردن ← ضربه‌های ملایم از مرکز به بیرون ← دورانداختن و بهبود
  * دستکش: انتخاب از جعبه ← پوشیدن (لغزیدن روی انگشتان) ← اعمال محصول ← درآوردن و بهبود
* **سیستم زخم/پاتولوژی رویه‌ای:** بافت Canvas (رنگ، نرمال، زبری، عمق Displacement) روی `MeshPhysicalMaterial`؛ بستر زخم، حلقه‌ی پینه، قرمزی اطراف، تاول، ترک و پوسته با عمق واقعی؛ در «لایه‌های پوست» عمق زخم در **برش مقطع** دیده می‌شود؛ روی مدل‌های GLB با Decal (چسبیده به سطح مش).
* **تجربه‌ی تماشا:** نورپردازی استودیویی سه‌نقطه‌ای + IBL، دوربین سینمایی (easing حرفه‌ای، sway ظریف)، دکمه‌های Play/Pause/Reset، اسکرابر، تغییر زبان FA/EN، چرخش دوربین با کشیدن موس، خاموش/روشن کردن لایه‌های استخوان/عضله (مدل‌های اندام حرکتی).
* پارامترهای URL: `?clean=1` (بدون HUD)، `?t=12` (پرش به ثانیه)، `?autoplay=0`. در کنسول: `NT.seek(t)` و `NT.duration` (برای ضبط فریم‌به‌فریم).

## 4) کنترل کیفیت قبل از تحویل (توصیه‌شده)

اگر Node + Playwright در دسترس است:
```bash
node scripts/capture.mjs out.html --frames 3,9,15,22,30 --out /tmp/qa      # PNGهای کنترل
```
و تصاویر را نگاه کن: زخم دیده می‌شود؟ ابزارها از قاب بیرون نزده‌اند؟ متن‌ها خوانا و در ناحیه‌ی امن‌اند؟ خطای کنسول نیست؟
اگر کاربر **ویدیو (MP4)** خواست: `node scripts/capture.mjs out.html --video out.mp4 --fps 30 --size 1080x1920 --bitrate 5000k` (نیاز به Playwright + ffmpeg؛ روی GPU واقعی سریع‌تر است. نرخ بیت ۴ تا ۶ Mbps و قاب ۹:۱۶ با `--format vertical` ساخته شود).

## 5) قوانین محتوایی (پزشکی)

* این‌ها **تصویرسازی آموزشی** هستند؛ کارت پایانی عبارت «جایگزین نظر پزشک نیست» را دارد؛ آن را حذف نکن.
* دوز، مدت درمان، نتیجه‌ی بالینی یا ادعای «درمان قطعی/۱۰۰٪» از خودت نساز. اگر کاربر متن ادعا/شعار داد، همان را با `--tagline-*` یا `--steps-json` بگذار.
* تایم‌لاین بهبود نمادین است («زمان بهبود افراد متفاوت است» روی صفحه نوشته می‌شود).
* مدل‌های پکیج مشتق‌شده‌اند: **بدن/اسکلت = CC BY-SA 4.0 (Z-Anatomy)**، **مدل‌های اندام داخلی = لایسنس هر مدل در منبع مشخص نیست**. اگر خروجی تبلیغاتی/تجاری است، به کاربر یادآوری کن لایسنس و کردیت را طبق `assets/LICENSES.md` بررسی کند.

## 6) عیب‌یابی سریع

| مشکل | راه حل |
|---|---|
| صفحه‌ی خالی / کند | `--quality low`، یا `--no-intro-model`؛ مرورگر باید WebGL2 داشته باشد |
| اندام شناخته نشد | عمداً به مدل رویه‌ای سقوط می‌کند؛ نام انگلیسی را هم امتحان کن یا `--list` را ببین |
| می‌خواهی اندام جدید به آرشیو اضافه شود | `.glb` را با `scripts/tools/` (gltf-transform) سبک کن، در `assets/models/` بگذار و ورودی را در `assets/catalog.json` اضافه کن (`key, fa, en, kind, file, aliases, layers, skin_route`) |
| متن فارسی بدفرم | فونت داخل فایل است؛ مطمئن شو فایل کامل (نه بریده) باز شده |

## 7) نقشه‌ی فایل‌ها

```
SKILL.md                    ← همین فایل
assets/catalog.json         ← نام فارسی/انگلیسی + alias → فایل .glb (و مدل‌های رویه‌ای)
assets/models/*.glb         ← مدل‌های بهینه‌شده (۱۵ عدد، حدود ۱۰MB)
assets/vendor/three-bundle.min.js · assets/fonts/ · assets/brand/ · assets/LICENSES.md
scripts/build_scene.py      ← تنها نقطه‌ی ورود (انتخاب مدل + Base64 + ساخت HTML)
scripts/capture.mjs         ← اسکرین‌شات/ویدیو (اختیاری)
scripts/tools/              ← بهینه‌سازی مدل‌ها (Node، فقط برای افزودن مدل جدید)
templates/                  ← قالب HTML/CSS و ماژول‌های JS (هسته، پاتولوژی، پوست، بازیگران، توالی‌ها)
```
