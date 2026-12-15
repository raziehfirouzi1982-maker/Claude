# Aktischicht (NanoEx)

همه‌ی کارهای پروژه‌ی پانسمان **NanoEx Dressing Matrix by AKTISCHICHT** در این پوشه است: مدل‌های سه‌بعدی، تکسچرها، رندرها، اسکریپت‌های ساخت، موکپ دست، موشن نهایی و مستند دقیق ساخت.

🎬 **موشن نهایی:** [`motion/output/NanoEx_motion.mp4`](motion/output/NanoEx_motion.mp4) (1920×1080، 30fps، 3:28.6، نسخه‌ی v2.7)
📘 **مستند دقیق ساخت موشن (بازسازی قدم‌به‌قدم):** [`docs/BUILD_MOTION.md`](docs/BUILD_MOTION.md)

## پوشه‌ها

| پوشه | محتوا |
|---|---|
| [`packaging/`](packaging/README.md) | بسته‌ی بیرونی (ساشه)، قالب PET شفاف، لید آلومینیومی یک‌طرفه و ماتریکس، با shape keyهای پاره‌شدن/کندن/خم شدن. GLB + blend + تکسچر لیبل + رندر + اسکریپت ساخت |
| [`leg/`](leg/README.md) | پای راست از زانو به پایین با **یک** زخم دیابتی کف پا (v3.2)، `wound_cover_guide.glb`، تکسچرهای 4K، اسکریپت‌ها؛ `leg/versions/` نسخه‌های قبلی (v1 تا v3.2) با رندرها |
| [`hand/`](hand/README.md) | دست واقعی ریگ‌شده چپ و راست (`hand_rigged.glb` / `.blend`)، تکسچرهای 4K، پوزها، ویوئر، رندرها |
| [`hand/mocap/`](hand/mocap/README.md) | موکپ دست از ویدیوهای رفرنس 02 و 03 (`mocap.glb`، کلیپ‌های REF02/REF03، نسخه‌ی v4 WiLoR) و ویدیوی مقایسه |
| [`hand/research/`](hand/research/NATURAL_HAND_MOTION.md) | پژوهش حرکت طبیعی انگشت‌ها، `fit3.py`، خروجی‌های WiLoR و ویدیوهای overlay |
| [`motion/`](motion/README.md) | کد موشن (`src/`: Three.js + رندر headless)، زمان‌بندی نریشن (`narration.srt`، `narration_words.json`، `sentences.json`)، تایملاین پیش‌نویس، بازبینی (`review/`) و MP4 نهایی (`output/`) |
| [`references/`](references/README.md) | فایل‌های رفرنس کارفرما: نریشن انگلیسی (WAV)، ویدیوهای 01/02/03، عکس‌های بسته و زخم |
| [`docs/`](docs/) | `BUILD_MOTION.md` (ساخت دقیق موشن)، `NARRATION_SENTENCES.md` (۷۰ جمله با زمان) |
| `logo/`, `logo-motion/`, `fonts/`, `identity/`, `elements/`, `projects/` | جای خالی برای هویت بصری برند |

## ساخت دوباره‌ی موشن (خلاصه)
```bash
cd aktischicht/motion/src
bash setup_assets.sh            # GLBها + فونت + bundle
bash runset.sh "0 1600" "1600 3200" "3200 4700" "4700 6258"
python3 audio.py && bash mux.sh
```
جزئیات، نور، موکپ، نام نودها و قوانین بازخورد: [`docs/BUILD_MOTION.md`](docs/BUILD_MOTION.md).

## ابزارها
Blender به‌صورت `pip install bpy==5.3` (Python 3.13)، Three.js 0.170، Playwright + Chromium headless (swiftshader)، ffmpeg، MediaPipe، WiLoR (CPU).

## مجوزها
- وزن‌های **WiLoR: CC-BY-NC-ND (غیرتجاری)** — موکپ فعلی (v4) به آن وابسته است.
- مش پایه‌ی MakeHuman / MPFB2: **CC0**. Three.js: MIT. فونت Poppins: OFL.

## فایل‌های بزرگ
بزرگ‌ترین فایل MP4 حدود 47 MB است و هیچ فایلی از سقف 100 MB گیت‌هاب بزرگ‌تر نیست؛ برای همین Git LFS استفاده نشده است.
