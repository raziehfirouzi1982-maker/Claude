# NanoEx by Aktischicht: بسته‌بندی و محصول (مدل سه‌بعدی)

مدل‌ها با مقیاس واقعی ساخته شده‌اند: واحد متر است، محور Y در GLB رو به بالاست و قطعه‌ها جدا از هم هستند تا در موشن بشود هر کدام را جدا حرکت داد.

![exploded](renders/03_exploded.jpg)

مقایسه با عکس‌های واقعی (چپ: عکس، راست: رندر): `renders/07_photo_comparison.jpg`

## فایل‌ها

| فایل | محتوا |
|---|---|
| `models/nanoex_packaging_full.glb` | کل بسته با همهٔ قطعه‌ها و سلسله‌مراتب کامل |
| `models/outer_pouch.glb` | ساشهٔ چاپ‌شدهٔ بیرونی (جلو و پشت) |
| `models/foil_pouch.glb` | ساشهٔ فویل آلومینیومی (رو و زیر) |
| `models/mold_and_matrix.glb` | قالب شفاف PET و ماتریکس NanoEx |
| `models/nanoex_packaging.blend` | فایل Blender 5.3 با متریال‌های Cycles |
| `textures/` | لیبل جلو و پشت که برداری بازسازی شده‌اند (۱۶px/mm) و نرمال‌مپ‌ها |
| `scripts/` | اسکریپت‌هایی که همه‌چیز را از اول می‌سازند (`make_textures.py` ← `build_nanoex.py` ← `render_previews.py`) |

## سلسله‌مراتب و Shape Keyها (Morph Target در GLB)

```
NanoEx_Package
├─ OuterPouch            193 × 150 mm (از روی عکس‌ها)، دوخت آج‌دار 10 mm در دو سر و 6 mm در کناره‌ها، شکاف پارگی،
│                        واترمارک AKTISCHICHT، روکش براق متالایز؛ پروفیل نازک و کشیده و محصول در یک سر ساشه
│  ├─ OuterPouch_Front   [Open_Flap, Peel_Corner]
│  └─ OuterPouch_Back    [Open_Flap]
├─ FoilPouch             130 × 130 mm مربعی، پف‌دار با چین‌های قطری، دوخت آج‌دار 5.5 mm، زبانهٔ پیل در گوشه
│  ├─ FoilPouch_Top      [Inflated, Peel_30, Peel_60, Peel_Full]   بیرون: آلومینیوم مات تیره، داخل: براق
│  └─ FoilPouch_Bottom   [Inflated]   حالت پایه = فشرده داخل ساشهٔ بیرونی، Inflated = پف‌دار بعد از بیرون آوردن
└─ Product
   ├─ CastingMold        فلنج 112 mm با پلهٔ لبه و زبانهٔ کناری، کاویتی 104 mm، عمق 5.4 mm، دیوارهٔ 8°، ضخامت PET 0.3 mm
   │                     [Flex_Outward = خم کردن لبه‌ها به بیرون, Press_Back = فشار پشت قالب]
   └─ NanoEx_Matrix      99 × 99 mm، ضخامت 1.7 mm؛ لبه‌ها مثل منیسک تا 3.1 mm بالا آمده‌اند و کف کنار لبه 0.55 mm بلند شده است.
                         لب به لب دیواره نیست و با آن فاصله دارد.
                         [Lift_Edge, Lift_Corner = بلند کردن با پنس, Curl, Conform = نشستن روی بستر زخم]
```

- Shape keyها برای ساخت حالت‌های میانی تا ۱.۰ ساخته شده‌اند. برای پیل کامل فویل، بین `Peel_30` → `Peel_60` → `Peel_Full` به‌ترتیب جابه‌جا شوید.
- طبق بریف، برای شکستن یا تکه‌تکه شدن ماتریکس مدلی ساخته نشده و این بخش در موشن فقط با متن می‌آید.
- قطعه‌ها داخل هم جا می‌شوند و با اسکریپت فاصله‌شان چک شده است: قالب داخل فویل و ماتریکس داخل قالب از هم رد نمی‌شوند.

## اندازه‌ها

ابعاد ساشهٔ بیرونی از روی عکس‌ها و خط‌کش ۱۲ سانتی‌متری روی لیبل تخمین زده شده است. ابعاد فویل، قالب و ماتریکس از ویدیوهای 02 و 03 و اندازهٔ اسمی ۱۰×۱۰ سانتی‌متر درآمده است. اگر ابعاد دقیق را دارید، ثابت‌های `MOLD` و `MATRIX` و اندازهٔ ساشه‌ها را در `build_nanoex.py` عوض کنید و دوباره بسازید.

## ساخت دوباره

```bash
pip install bpy qrcode pillow numpy          # bpy 5.3 (Python 3.13)
python scripts/make_textures.py textures     # needs URW Gothic Demi/Book from ArtifexSoftware/urw-base35-fonts in /tmp/fonts
python scripts/build_nanoex.py textures models
python scripts/render_previews.py models/nanoex_packaging.blend renders 64
```
