# NanoEx — مستند دقیق ساخت موشن سه‌بعدی (v2.7)

این سند همه چیزی است که برای **بازسازی دقیق** موشن `motion/output/NanoEx_motion.mp4` لازم است: ابزارها، فایل‌ها، زمان‌بندی، نور، دست‌ها و موکپ، نام نودهای GLB، روش رندر و قوانین بازخورد کارفرما.

---

## ۱. مشخصات خروجی

| مورد | مقدار |
|---|---|
| فایل | `aktischicht/motion/output/NanoEx_motion.mp4` |
| ابعاد / فریم‌ریت | 1920×1080، 30fps، **6258 فریم** |
| مدت | 208.6 s (3:28.6) = نریشن 3:26 + ۲.۶ ثانیه مکث پایانی روی لوگو |
| ویدیو | H.264 High، yuv420p، حدود 1.6 Mbps |
| صدا | AAC-LC، 48 kHz، استریو، حدود 200 kbps |
| زبان متن روی صفحه | انگلیسی (هم‌زبان نریشن و بسته‌بندی)، فونت Poppins 400–800 |
| نسخه | v2.7، کامیت `0dcc6eb` (شاخه‌ی قبلی `claude/project-thread-3dad5y`) |

## ۲. ابزارها و نسخه‌ها

| بخش | ابزار |
|---|---|
| مدل‌سازی (بسته، پا، دست) | **Blender به‌صورت ماژول پایتون: `pip install bpy==5.3` روی Python 3.13** (Blender نصب نیست؛ همه چیز headless و با اسکریپت) |
| پایه‌ی بدن (پا و دست) | MakeHuman / MPFB2 base mesh (**CC0**)، کلون از `github.com/makehumancommunity/mpfb2` |
| تکسچرها | numpy (پوست procedural، bake از position map)، رندر Cycles روی CPU |
| موشن | **Three.js 0.170** (ماژول ES)، باندل با esbuild. *(در پیش‌نویس تایملاین «Three.js داخل Remotion» آمده بود، ولی نسخه‌ی نهایی Remotion ندارد: صحنه مستقیم در یک صفحه‌ی HTML ساخته و فریم‌به‌فریم گرفته می‌شود.)* |
| رندر | Playwright + Chromium headless با `--use-gl=angle --use-angle=swiftshader` (WebGL نرم‌افزاری، بدون GPU). حدود **۱ ثانیه برای هر فریم**، ۴ پروسه‌ی موازی ≈ ۴۰ دقیقه برای کل فیلم |
| صدا | `audio.py` (numpy): SFX ساختگی + پد موسیقی؛ ffmpeg برای میکس نهایی |
| هم‌ترازی نریشن | pocketsphinx forced alignment روی متن معلوم (Whisper در این محیط قابل دانلود نبود) |
| موکپ دست | MediaPipe HandLandmarker (tasks) → سپس **WiLoR** (فقط backbone، روی CPU، بدون MANO) → فیت‌کننده‌ی `fit3.py` → retarget در bpy |

## ۳. ساختار کد موشن (`motion/src/`)

| فایل | کار |
|---|---|
| `web/index.html` | صفحه‌ی رندر، فونت‌های Poppins، لود `bundle.js` |
| `web/main.js` | لود فونت‌ها → `loadAll()` → `buildObjects()` → تعریف `window.frame(t, quality)` که JPEG فریم را برمی‌گرداند |
| `web/core.js` | ثابت‌ها (W/H/FPS، رنگ برند `RED=#D6001C`)، easingها (`outExpo`، `outBack`، `spring`، `antic` = anticipation)، `kf()` کی‌فریم با easing، `pulse()` |
| `web/world.js` | رندرر، نور، محیط، پس‌زمینه‌ی استودیو، لود GLBها، نقشه‌ی ارتفاع کف پا (`soleY`) و کانتور زخم از `wound_cover_guide.glb` |
| `web/objects.js` | ساخت اشیای صحنه: ماتریکس‌ها، پنس، پانسمان ثانویه، الیاف ECM، … |
| `web/hand.js` | دست‌های واقعی (`hand_rigged.glb`)، آستین سفید، پوزها، **`mocap()`** |
| `web/scenes.js` | همه‌ی صحنه‌ها (`add(a, b, fn, hud)`)، متن‌ها، کامپوزیتور و ترنزیشن خط قرمز |
| `web/text.js`, `web/fx.js` | تایپوگرافی کلمه‌به‌کلمه، خط‌ها و افکت‌های دوبعدی روی canvas |
| `web/timing.js` | زمان جمله‌ها و کلمه‌های نریشن (`S[i].s`، `S[i].e`، `S[i].w = [[word, t], …]`) |
| `render.js` | رندر بازه‌ی فریم: `node render.js start end(exclusive) [step]` → `/tmp/frames/fNNNNN.jpg` |
| `runset.sh` | چند بازه را موازی اجرا می‌کند؛ آرگومان سوم هر بازه = فریم WARM |
| `still.js` | گرفتن فریم تکی: `node still.js /tmp/x 12.5 60` |
| `audio.py` | ساخت `/tmp/fx.wav` (SFX + موسیقی) |
| `setup_assets.sh` | کپی GLBها و فونت‌ها در `web/assets` و `web/fonts` + باندل |
| `mux.sh` | میکس فریم‌ها + نریشن + fx به MP4 |

## ۴. بازسازی کامل، قدم‌به‌قدم

```bash
cd aktischicht/motion/src
bash setup_assets.sh                 # npm i (three@0.170, @fontsource/poppins, esbuild) + کپی GLB + فونت + bundle
# Playwright و Chromium از نصب سیستم استفاده می‌شوند؛ نسخه‌ی دیگری از playwright نصب نکنید
TAG=full bash runset.sh "0 1600" "1600 3200" "3200 4700" "4700 6258"   # ~40 دقیقه
python3 audio.py                     # /tmp/fx.wav
bash mux.sh                          # ../output/NanoEx_motion.mp4
```

- این روال در تاریخ 2026-12-15 دوباره اجرا شد: فریم 66s و 160s با فایل تحویلی از نظر چشمی یکسان بود.
- `mux.sh` از مشخصات فایل تحویلی بازنویسی شده است (دستور اصلی ffmpeg ثبت نشده بود)؛ ممکن است بیت‌ریت کمی فرق کند.

### رندر جزئی (فقط یک تکه)
- `render.js` فریمی را که از قبل در `/tmp/frames` هست دوباره نمی‌سازد؛ برای بازرندر، فقط آن فریم‌ها را پاک کنید.
- فریم پایانی بازه **exclusive** است.
- **WARM:** چون بعضی حالت‌ها (مه، رنگ پس‌زمینه، دیده‌شدن اشیا) از صحنه‌ی قبل باقی می‌مانند، رندر از وسط فیلم باید با یک فریم گرم‌کننده شروع شود. مثال: بازرندر صحنه‌ی ۹ (135–157 s) بدون WARM پس‌زمینه را روشن‌تر می‌کند:
  ```bash
  WARM=4000 node render.js 4064 4715
  # یا با runset: bash runset.sh "4064 4400 4000" "4400 4715 4000"
  ```

## ۵. نور و رنگ (`world.js`)

| پارامتر | مقدار |
|---|---|
| Tone mapping | `THREE.NeutralToneMapping`، **exposure 0.82** (به درخواست کارفرما کم شد تا سوخته به نظر نرسد) |
| محیط | `RoomEnvironment` با PMREM (blur 0.04)، **environmentIntensity 0.42** |
| Hemisphere | `#ffffff` / `#b8bcc2`، شدت 0.35 |
| Key (directional) | `#fff7ef`، شدت 1.35، موقعیت (0.6, 1.2, 0.8)، سایه PCFSoft 2048، radius 6، bias −0.0004 |
| Rim | `#eef3ff`، شدت 0.7، موقعیت (−0.9, 0.6, −1.0) |
| Fill (برای کف پا) | `#fff4ec`، موقعیت (−0.3, −0.2, 1.0)؛ در صحنه‌های پا ثابت و نرم، **بدون پرش ناگهانی** |
| پس‌زمینه | کره‌ی گرادیان `#eceef0` (بالا) → `#c3c7cc` (پایین) + Shadow catcher با opacity 0.16 |
| دوربین | Perspective، FOV 30، با `setViewOffset` برای shift افقی (جا برای ستون متن چپ) |
| کامپوزیت | وینیت شعاعی ملایم `rgba(40,44,50,0.22)`، veil روشن پشت متن |
| متریال‌ها | پوست پا envMap 0.55، زخم 0.7؛ قالب PET: opacity 0.32، roughness 0.05، clearcoat 1؛ فویل لایه‌ی داخلی metalness 0.85 / roughness 0.32؛ لید آلومینیوم `#e2e5e9` metalness 0.55 / roughness 0.34 |
| رنگ برند | قرمز `#D6001C`، مشکی `#111214`، خاکستری `#5d6166` |

## ۶. زمان‌بندی صحنه‌ها (نهایی، از `scenes.js`)

زمان جمله‌ها: `docs/NARRATION_SENTENCES.md` (۷۰ جمله) و `motion/narration.srt` / `narration_words.json`. `tEsp` = زمان کلمه‌ی «especially» در جمله‌ی ۶۷ = **190.39 s**.

| # | بازه (s) | HUD / نریشن | تصویر |
|---|---|---|---|
| 1 | 0 – 2.75 | NanoEx Dressing Matrix | شروع: قاب مشکی، خط قرمز قاب را می‌شکافد، بسته با چرخش و overshoot (outBack/outExpo) از عمق می‌آید |
| 2 | 2.75 – 11.6 | Sterile ECM mimetic matrix… | ماکروی الیاف ECM که با stagger رشد می‌کنند، مه، سه کلمه با پارالاکس |
| 3 | 11.6 – 21.55 | Transparent / biodegradable / flexible / conformable / adapts | ورق ماتریکس شفاف؛ با هر کلمه یک رفتار (shape keyهای `Curl`، `Conform`، …) |
| 4 | 21.55 – 58.7 | Pre-Application، چک‌لیست ۱–۹ + Ready | پای زخمی در راست، چک‌لیست در چپ؛ زخم از slough زرد به گرانولاسیون تمیز (`woundTint`)؛ اندازه‌گیری طول/عرض زخم با خط قرمز |
| 5 | 58.7 – 64.05 | Phase 1 · Extraction | کارت فاز «01» |
| 6 | 64.05 – 73.95 | Step 1 · Open | دست چپ پاکت را می‌گیرد، دست راست نوار پارگی را **به پایین** پاره می‌کند (ویدیو 01)، محصول از داخل دهانه بیرون می‌لغزد. موکپ REF02 |
| 7 | 73.95 – 85.75 | Step 2 · Peel | لید آلومینیوم **فقط یک طرف** با pinch کنده می‌شود (`Peel_30/60/Full`). موکپ REF02 ثانیه‌ی 7–14 |
| 8 | 85.75 – 135.45 | Steps 3–5 · Loosen / detachment / extract | دو دست قالب را چپ‌وراست می‌پیچانند تا هوا وارد شود (ویدیو 03)، فشار از پشت، خم کردن لبه‌های قالب، بیرون آوردن با پنس در دست. موکپ REF03 |
| 9 | 135.45 – 157.15 | If the matrix tears or breaks… | **فقط تایپوگرافی**؛ کاشی‌های متنی پازل‌مانند، بدون هیچ تصویر شکستن |
| 10 | 157.15 – 159.7 | Phase 2 · Application | کارت فاز «02» با پس‌زمینه‌ی پا |
| 11 | 159.7 – 175.05 | Step 6 · Cut to size + apply | الگوی زخم روی ورق، برش نرم (دایره‌ی صاف، نه چندضلعی)، ورق شفاف روی زخم می‌نشیند و conform می‌شود |
| 12 | 175.05 – 180.0 | Phase 3 · Secondary dressing | کارت فاز «03» |
| 13a | 180.0 – 187.94 | fixation / protection / exudate | پانسمان ثانویه فرود می‌آید، سه بج |
| 13b | 187.94 – 190.29 | prevents curling / detachment | دموی جمع‌شدن لبه |
| 13c | 190.29 – 202.0 | exudation / location / stress | گیج‌ها |
| 14 | 202.0 – 208.6 | Outro | پا + بسته، لوگو «NanoEx by AKTISCHICHT»، **مکث پایانی ۲.۶ s** |

**ترنزیشن:** در هر مرز صحنه یک پنجره‌ی 0.7 s، برش مورب که با `inOutQuart` از چپ به راست جارو می‌کند و یک خط قرمز درخشان 12px روی لبه‌ی برش (حرکت امضادار).

**SFX (`audio.py`):** whoosh روی ۱۵ ترنزیشن (پن چپ/راست متناوب)، riser + thump در شروع، tick روی تیک‌های چک‌لیست، pop روی اعداد، crinkle فویل، shutter برای عکس، thump نهایی 205.4 s؛ پد موسیقی ۴ آکورد هر ۱۳ ثانیه (Amaj7–Gmaj7–F–Em/G، fade 3 s)؛ میکس `sfx*0.5 + pad*0.55`.

## ۷. دست‌ها و موکپ

### مدل
- `hand/hand_rigged.glb`: `Hand_R/Nails_R/HandRig_R` و `Hand_L/Nails_L/HandRig_L`، ۲۲ استخوان در هر دست. قاب GLB: مچ در مبدأ، انگشت‌ها −Z، پشت دست +Y، متر. GLTFLoader نقطه را از نام‌ها حذف می‌کند (`finger1-3.R` → `finger1-3R`).
- کلیپ‌های پوز: OPEN، RELAX، PINCH_TEAR، PEEL، HOLD (+ FIST و کلیپ‌های انیمیشنی در blend).
- در موشن: نگاشت `open/relax/pinch/peel/tear/grip/hold/press` → کلیپ‌ها؛ آستین سفید (Cylinder با چین‌های سینوسی، طول 0.62 m) + کاف، تا بریدگی ساعد دیده نشود.

### `mocap(P, clip, t, w, t0, ww, lock)` در `hand.js`
| آرگومان | معنی |
|---|---|
| `P` | پوز پایه (`blendPose(a, b, k)` یا نام پوز) |
| `clip` | `REF02` (ویدیو 02: پاکت / کندن لید) یا `REF03` (ویدیو 03: نگه داشتن و پیچاندن قالب) از `hand/mocap/mocap.glb` |
| `t` | زمان داخل کلیپ (ثانیه)؛ با `lerp(..., seg(t, …))` به زمان فیلم نگاشت می‌شود |
| `w` | وزن slerp انگشت‌ها به سمت موکپ (0.45–0.6) |
| `t0`, `ww` | چرخش مچ = دلتای موکپ نسبت به لحظه‌ی `t0`، با وزن `ww` و **سقف 0.45 rad**؛ نمونه‌برداری هموار ±0.3 s با وزن 1-2-3-2-1 |
| `lock` | کم کردن موکپ روی شست و اشاره (`finger1/finger2`) تا تماس pinch/grip حفظ شود |

- انگشت‌ها هم با فیلتر زمانی ±0.12 s نرم می‌شوند. استخوان‌های `HandRig/lowerarm01/lowerarm02/wrist` مستقیم اعمال نمی‌شوند (فقط دلتای مچ)، چون موکپ جهت دوربین را در آن‌ها دارد.
- **فراخوانی‌های فعلی:** صحنه‌ی 6: `REF02` ثانیه 0.5→3.6، w 0.6، دست چپ lock **0.65**، دست راست lock تا 0.85 هنگام pinch. صحنه‌ی 7: `REF02` 7→14، lock 0.75. صحنه‌ی 8: `REF03` 0.5→10 (گرفتن و پیچاندن) و 10→16.5 (خم کردن و بیرون آوردن)، w 0.45–0.5.

### خط تولید موکپ (نسخه‌ها)
| نسخه | روش | کامیت |
|---|---|---|
| v1 | MediaPipe HandLandmarker + retarget مستقیم | `105aab3` (رد شد: «باید دقیقاً مثل رفرنس باشد») |
| v2 | فیت FK فریم‌به‌فریم به لندمارک دوبعدی (`mocap/scripts/v2/fit.py`, `refit.py`) | `cc63759` (رد شد: انگشت‌ها آویزان) |
| v3 | `research/scripts/fit3.py`: ریشه از ساعد، ROM مچ، کوپلینگ DIP/PIP، grasp prior | `dc26988` |
| **v4** | **WiLoR** 3D joints (CPU) به جای world landmarks مدیاپایپ → fit3 → `retarget3.py` (bpy) | `dcaf475` = `hand/mocap/mocap.glb` فعلی |

- همیشه با **overlay روی ویدیو** بسنجید، نه کنار هم: `hand/mocap/hand_mocap_compare_v4.mp4`، `hand/research/wilor/overlay_wilor.mp4`.
- نقاط ضعف: دست راست وقتی پشت فویل پنهان است (ویدیو 02، ثانیه 7–15) و نیمه‌پیدا (03، ثانیه 10–16).
- جزئیات: `hand/README.md`، `hand/mocap/README.md`، `hand/research/NATURAL_HAND_MOTION.md`، `hand/research/wilor/README.md`.

## ۸. نام نودهای GLB که موشن به آن‌ها وابسته است

**تغییر ندهید** (یا کد را هم‌زمان اصلاح کنید):

| فایل | نودها / shape keyها |
|---|---|
| `packaging/models/nanoex_packaging_full.glb` | `OuterPouch`، `OuterPouch_Front` [`Open_Flap`, `Peel_Corner`, `Tear_Strip_50`, `Tear_Strip`]، `OuterPouch_Back` [`Open_Flap`]، `Product` → `CastingMold` [`Flex_Outward`, `Press_Back`]، `Mold_Lid` [`Puffed`, `Peel_30`, `Peel_60`, `Peel_Full`]، `NanoEx_Matrix` [`Lift_Edge`, `Lift_Corner`, `Curl`, `Conform`]؛ متریال‌ها `Pouch_Print*`، `Lid_Alu*`، `Pouch_Inner_Laminate`، `Lid_Alu_Outer_Satin`، `Lid_Alu_Inner_Bright` |
| `leg/leg_foot_ulcer.glb` (v3.2) | `Leg_Skin`، `Wound_Bed`، `Wound_Anchor` (empty؛ محور Z محلی = نرمال بیرونی کف پا) |
| `leg/wound_cover_guide.glb` | `Wound_Cover_Guide` (کانتور زخم و شکل برش) |
| `hand/hand_rigged.glb` | `HandRig_R/L`، `Hand_R/L`، `Nails_R/L`، استخوان‌ها مثل `lowerarm01R`، `wrist`، `finger1-3R` |
| `hand/mocap/mocap.glb` | کلیپ‌های `REF02`، `REF03` روی همان ریگ |

واحد همه متر، Y-up.

## ۹. قوانین بازخورد کارفرما (razi) — همیشه رعایت شود

1. **هیچ تصویر شکستن/تکه‌تکه شدن** ماتریکس یا قالب. بخش «tears or breaks» فقط متن است. قالب را برنگردانید (flip) — سفید/ترک‌خورده به نظر می‌رسد.
2. **فقط یک زخم** روی پا (v3.2). زخم طبیعی مثل عکس کلینیکال.
3. **بدون فلش و پرش نور.** نور ملایم و ثابت؛ exposure 0.82، env 0.42، fill ثابت روی کف پا.
4. **انتهای بریده‌ی پا (زانو) هرگز دیده نشود**؛ پا نزدیک مرکز قاب.
5. **دست و بازو روی ستون متن سمت چپ نیاید** (veil متن آن‌ها را روح‌مانند می‌کند). دست‌ها با محو شدن خارج نشوند.
6. **ابزار بدون دست معلق نباشد** (پنس در دست).
7. پاکت با دست **به سمت پایین** پاره شود (ویدیو 01)؛ محصول **از داخل دهانه** بیرون بیاید.
8. محصول = قالب PET شفاف با **یک** لید آلومینیومی روی یک طرف.
9. پیچاندن چپ/راست با دو دست برای ورود هوا (ویدیو 03)؛ حرکت دست‌ها دقیقاً مطابق رفرنس (موکپ).
10. دست‌ها کاملاً واقعی (نه دستکش/procedural). مدل‌ها با دقت بالا و مطابق عکس/ویدیوها.
11. متن انگلیسی کلمه‌به‌کلمه؛ هیچ حرکت خطی؛ easing، stagger، anticipation و follow-through؛ مکث پایانی ≥ ۱ ثانیه.

بازبینی ۳۲ موردی v2.2 و رفع آن‌ها: `motion/review/REVIEW.md`.

## ۱۰. تاریخچه‌ی نسخه‌های موشن

| نسخه | کامیت | تغییر |
|---|---|---|
| draft | `1678474` | زمان‌بندی نریشن و تایملاین |
| v1 | `57c8236` | اولین MP4 نهایی |
| v2 | `98340cc` | باز کردن پاکت با دست، کندن لید یک‌طرفه، پیچاندن دو دست، زخم طبیعی، نور پایدار |
| v2.1 | `8fbce15` | پای v3.2 تک‌زخم |
| v2.2 | `f88b6fb` | دست‌های واقعی `hand_rigged.glb` + آستین |
| v2.3 | `53b1ef6` | رفع ۳۲ ایراد بازبینی |
| v2.4 | `6efd228` | دست‌ها با موکپ REF02/REF03 |
| v2.5 | `a28f20b` | موکپ v2 |
| v2.6 | `398cd1b` | موکپ v3 |
| **v2.7** | `0dcc6eb` | **موکپ v4 (WiLoR)؛ lock دست چپ صحنه‌ی 6 = 0.65** |

## ۱۱. مجوزها
- **WiLoR weights: CC-BY-NC-ND (فقط غیرتجاری).** کارفرما با آگاهی از این موضوع v4 را انتخاب کرد. برای استفاده‌ی تجاری، موکپ باید با v3 (MediaPipe، Apache-2.0) یا روش دیگری جایگزین شود.
- MakeHuman / MPFB2 base mesh: **CC0**.
- Three.js: MIT. Poppins: OFL.
- فایل Z-Anatomy (`Foot_skin_anatomy.blend` و GLB آناتومی پا) که کاربر فرستاده بود استفاده نشد و در مخزن نیست.
