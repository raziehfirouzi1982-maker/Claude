# اینتروی سپینا (فاز ۱) — Remotion

خروجی: `out/intro_preview.mp4` — ۱۹۲۰×۱۰۸۰، ۳۰fps، ۸ ثانیه (۲۴۰ فریم)، بدون صدا.

## اجرا
```bash
npm i
npm run studio            # پیش‌نمایش
npx remotion render src/index.ts Scene00Intro out/intro_preview.mp4 --crf 20 --concurrency=1 --browser-executable=/usr/bin/google-chrome
```
`--concurrency=1` لازم است: با رندر موازی، Chrome بعضی فریم‌های سنگین را «کاشی‌شده» (۳×۳) ثبت می‌کند.

## ساختار
- `src/theme.ts` پالت، فونت، easing، posterize (~۱۲fps)، jitter کاغذ، مسیر دارایی‌ها، هندسه لایه‌های لوگو، نقشه ضرب‌ها
- `src/Scene00_Intro.tsx` دوربین (پانچ، پارالاکس، whip-pan، implode)، انفجار رنگی و اسمبل لوگو
- `src/beats/Beat1Industries.tsx` ضرب ۱ (۰–۲.۵ث): صنایع + داده + پلاکاردهای «۳۰ سال»، «۳۵٬۰۰۰+ کاربر»، «از پیچیدگی تا شکوفایی»
- `src/beats/Beat2Ecosystem.tsx` ضرب ۲ (۲.۵–۵ث): مدار ۱۰ لوگوی گروه و مشتریان، چشم و رادار، جمعیت، «اکوسیستم سپینا»
- `src/components/` Paper (کاغذ، هافتون، گرین متحرک، وینیت)، Cutout، Placard (کلمه‌به‌کلمه RTL)، LogoCard، SepinaLogo (۱۴ لایه)
- `tools/bake_duo.py` نسخه‌های دوتون کبالت/زرشکی را در `public/assets/_duo/` می‌سازد (به‌جای فیلتر SVG زنده)
- `docs/reference-analysis.md` تحلیل ویدیوی رفرنس

برای فاز ۲، صحنه‌ی جدید را در `src/` بسازید و در `src/Root.tsx` ثبت کنید.
