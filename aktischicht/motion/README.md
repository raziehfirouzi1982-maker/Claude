# NanoEx — موشن سه‌بعدی نهایی

خروجی: `output/NanoEx_motion.mp4`، با ابعاد 1920×1080، 30fps و مدت ۳:۲۸.۶ (نریشن به‌اضافهٔ ۲.۶ ثانیه مکث پایانی روی لوگو).

- مدل‌ها: `aktischicht/packaging` (بسته، فویل، قالب و ماتریکس با shape keyها) و `aktischicht/leg` نسخهٔ ۳ (پا با زخم کف پا)
- نور ملایم‌تر شده تا تصویر روشن و سوخته به نظر نرسد: Neutral tone mapping، exposure 0.82، env 0.42 و یک فیل نرم برای کف پا
- بخش پاره شدن و شکستن ماتریکس (۲:۱۵ تا ۲:۳۶) فقط با تایپوگرافی آمده است. تکه‌های پازل کارت‌های متنی‌اند، نه تکه‌های ماتریکس
- صدا: نریشن اصلی، افکت‌های صوتی ساخته‌شده (woosh، tick، pop، صدای فویل، شاتر، ضربه‌های نرم) و یک پد موسیقی آرام

## ساخت دوباره
```bash
cd src && npm i three@0.170 @fontsource/poppins esbuild
# GLBها را در web/assets بگذارید (از شاخه‌های packaging و leg) و فونت‌های Poppins را در web/fonts
npx esbuild web/main.js --bundle --format=esm --outfile=web/bundle.js --supported:top-level-await=true
node render.js 0 6258          # frames → /tmp/frames (برای سرعت، چند بازه را موازی اجرا کنید)
python3 audio.py               # /tmp/fx.wav
```
`still.js` برای گرفتن فریم تکی در زمان دلخواه است، مثلاً: `node still.js /tmp/x 12.5 60`.
