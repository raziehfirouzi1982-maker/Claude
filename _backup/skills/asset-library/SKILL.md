---
name: "asset-library"
description: "قبل از افزودن آیکون، تصویرسازی، لوتی، مدل سهبعدی یا فونت به ویدیو/موشن: منابع آزاد و روش کمتوکن گرفتن و استفاده از آنها"
---

# اسکیل کتابخانه المان (کم‌توکن)

## قانون اصلی کم‌مصرفی
- محتوای فایل‌های المان (SVG، JSON، GLB، فونت) را هرگز با Read وارد کانتکست نکن.
- با `npm install` یا `git clone --depth 1` (و در صورت نیاز `--filter=blob:none` + sparse-checkout) فقط همان پوشه لازم را بگیر.
- فقط نام فایل‌ها را با `ls`/`find | grep` جستجو کن، همان یک فایل را با مسیرش در پروژه (Remotion: `staticFile`/import) استفاده کن.
- یک فهرست `assets-index.json` (نام، مسیر، تگ) بساز و به‌جای مرور پوشه‌ها فقط آن را جستجو کن.
- اگر کاربر ریپوی خصوصی دارایی‌ها را داده، همان را اول clone کن.

## منابع قابل دریافت از npm (مجوز آزاد)
| نوع | بسته | مجوز |
|---|---|---|
| آیکون خطی | lucide-static | ISC |
| آیکون چندوزنه | @phosphor-icons/core | MIT |
| آیکون | @tabler/icons | MIT |
| آیکون Fluent | @fluentui/svg-icons | MIT |
| آیکون‌ها (۲۰۰+ مجموعه) | @iconify/json (حجم ~۷۰۰MB؛ فقط مجموعه لازم را بردار) | MIT |
| لوگوی برندها | simple-icons | CC0 |
| ایموجی | openmoji | CC-BY-SA (ذکر منبع) |
| تصویرسازی | undraw-svg | MIT |
| فونت فارسی | @fontsource/vazirmatn, vazirmatn | OFL |
| لوتی | lottie-web, @lottiefiles/dotlottie-web | MIT |
| سه‌بعدی | three, @react-three/drei, @remotion/three | MIT |
| شکل/نویز/مسیر/بلر حرکتی | @remotion/shapes, noise, paths, motion-blur | MIT |

## منابع از GitHub (clone عمومی کار می‌کند)
- KhronosGroup/glTF-Sample-Assets: مدل‌های GLB نمونه (مجوز هر مدل را در README همان پوشه بخوان)
- rastikerdar/vazirmatn: فونت وزیرمتن
- LottieFiles/awesome-lottie: فهرست منابع لوتی
- zcraber/freebies-hub و dimitrisraptis96/design-heaven: فهرست‌های منابع طراحی (فقط برای پیدا کردن لینک)

## سایت‌هایی که از شل در دسترس نیستند
Kenney, Quaternius, Poly Haven, Poly Pizza, Pexels، Freepik، Pinterest و jsDelivr از محیط کاری باز نمی‌شوند. اگر لازم‌اند: کاربر فایل را آپلود کند، یا از طریق Claude in Chrome با حساب خودش دانلود شود. Pinterest فقط برای الهام است.

## مجوز
- اولویت: CC0، MIT، ISC، OFL. برای CC-BY و CC-BY-SA ذکر منبع را در خروجی/توضیحات بیاور.
- از عکس افراد واقعی و مشهور استفاده نکن.
- پالت و فونت برند کاربر بر هر استایل المان اولویت دارد؛ SVGها را با رنگ‌های پالت برند recolor کن.

## گردش کار
1. نیاز بصری صحنه را مشخص کن (آیکون/تصویرسازی/۳بعدی/لوتی).
2. از جدول بالا یک منبع انتخاب کن و فقط همان را نصب کن.
3. با grep اسم فایل مناسب را پیدا کن؛ برای ۳بعدی ابعاد و تعداد پلی را با ابزار خط فرمان (نه Read) بررسی کن.
4. فایل را در پوشه public پروژه کپی کن و recolor کن.
5. پیش‌نمایش چند فریم قبل از رندر نهایی (طبق ترجیحات کاربر).