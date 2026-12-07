# اینتروی سپینا (فاز ۱) — Remotion

خروجی: `out/intro_preview.mp4` — ۱۹۲۰×۱۰۸۰، ۳۰fps، ۱۳ ثانیه (۳۹۰ فریم)، بدون صدا، ۶ بخش.

## اجرا
```bash
npm i
npm run studio            # پیش‌نمایش
npx remotion render src/index.ts Scene00Intro out/intro_preview.mp4 --crf 20 --concurrency=1 --browser-executable=/usr/bin/google-chrome
```
`--concurrency=1` لازم است: با رندر موازی، Chrome بعضی فریم‌های سنگین را «کاشی‌شده» (۳×۳) ثبت می‌کند.

## ساختار
- `src/theme.ts` پالت، فونت، easing، posterize (~۱۲fps)، spin پله‌ای، jitter، مسیر دارایی‌ها، هندسه لوگو، نقشه ۶ بخش (`SECTIONS`, `FINALE`)
- `src/Scene00_Intro.tsx` ترنزیشن‌ها (whip افقی/عمودی، زوم‌پانچ، کات کاغذی)، لرزش دوربین، مکش و انفجار، اسمبل لوگو، برچسب بخش‌ها
- `src/sections/` بخش‌ها: S1Heavy (۰–۲ث)، S2Logistics (۲–۴)، S3Data (۴–۶)، S4Clients (۶–۸.۲)، S5Tech (۸.۲–۱۰.۴)؛ بخش ۶ در Scene
- `src/components/` Paper، Cutout، Placard، LogoCard، SepinaLogo، Fx (توربین SVG، امواج بلندگو، رادار، لاین جاده)
- پلاکاردها و کارت لوگوها بیرون از دوربین (HUD) هستند تا داخل حاشیه امن ۸۰px بمانند و جابه‌جا نشوند.
- `tools/bake_duo.py` نسخه‌های دوتون کبالت/زرشکی را در `public/assets/_duo/` می‌سازد
- `docs/reference-analysis.md` تحلیل ویدیوی رفرنس

برای فاز ۲، صحنه‌ی جدید را در `src/` بسازید و در `src/Root.tsx` ثبت کنید.
