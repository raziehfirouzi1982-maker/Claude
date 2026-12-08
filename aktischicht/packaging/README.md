# NanoEx by Aktischicht: بسته‌بندی و محصول (مدل سه‌بعدی)

مدل‌ها با مقیاس واقعی ساخته شده‌اند: واحد متر است، محور Y در GLB رو به بالاست و قطعه‌ها جدا از هم هستند تا در موشن بشود هر کدام را جدا حرکت داد.

![exploded](renders/03_exploded.jpg)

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
├─ OuterPouch            188 × 146 mm, seal 7 mm
│  ├─ OuterPouch_Front   [Open_Flap]       باز شدن لبهٔ کوتاه سمت راست
│  └─ OuterPouch_Back    [Open_Flap]
├─ FoilPouch             150 × 130 mm, seal 6 mm
│  ├─ FoilPouch_Top      [Peel_30, Peel_60, Peel_Full]  پیل قطری از گوشه
│  └─ FoilPouch_Bottom
└─ Product
   ├─ CastingMold        116 × 112 mm + زبانهٔ گوشه، عمق کاویتی 4 mm، ورق 0.35 mm
   │                     [Flex_Outward = خم کردن لبه‌ها به بیرون, Press_Back = فشار پشت قالب]
   └─ NanoEx_Matrix      100 × 100 × 1 mm
                         [Lift_Edge, Lift_Corner = بلند کردن با پنس, Curl, Conform = نشستن روی بستر زخم]
```

- Shape keyها برای ساخت حالت‌های میانی تا ۱.۰ ساخته شده‌اند. برای پیل کامل فویل، بین `Peel_30` → `Peel_60` → `Peel_Full` به‌ترتیب جابه‌جا شوید.
- طبق بریف، برای شکستن یا تکه‌تکه شدن ماتریکس مدلی ساخته نشده و این بخش در موشن فقط با متن می‌آید.
- متریال‌ها: لیبل چاپی و نرمال‌مپ دوخت حرارتی، آلومینیوم (metallic + نرمال چروک)، PET شفاف (transmission، IOR 1.57) و ماتریکس شفاف زرد کم‌رنگ (transmission، IOR 1.36). همه از طریق افزونه‌های KHR در GLB خروجی گرفته شده‌اند.

## اندازه‌ها

ابعاد بسته از روی عکس‌ها و خط‌کش ۱۲ سانتی‌متری روی لیبل تخمین زده شده است. ابعاد قالب و ماتریکس از ویدیوهای 02 و 03 و اندازهٔ اسمی ۱۰×۱۰ سانتی‌متر درآمده است. اگر ابعاد دقیق را دارید، در `build_nanoex.py` عوض کنید و دوباره بسازید.

## ساخت دوباره

```bash
pip install bpy qrcode pillow numpy          # bpy 5.3 (Python 3.13)
python scripts/make_textures.py textures     # needs URW Gothic Demi/Book from ArtifexSoftware/urw-base35-fonts in /tmp/fonts
python scripts/build_nanoex.py textures models
python scripts/render_previews.py models/nanoex_packaging.blend renders 64
```
