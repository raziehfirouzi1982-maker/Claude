---
name: "amar-3d-series"
description: "«آمار» series for روایت انسان (part 2+): user sends narration + per-scene 3D kits (Three.js HTML + reference image); build each scene as a real 3D render with orbiting camera, Kahroba titles, real SFX."
---

# سری «آمار» روایت انسان — روش سه‌بعدی (تأییدشده در تست سکانس ۱ قسمت ۲)

کاربر برای هر سکانس یک «کیت» می‌فرستد (zip): `sceneN_3d_exact.html` (صحنه‌ی Three.js r128 با کاغذ/شیشه/سایه‌ی دقیق)، تصویر رفرنس، پرامپت متن سکانس، و صوت نریشن. **هیچ متریالی را ساده نکن.** صحنه‌ی خودش را فریم‌به‌فریم رندر کن، متن آمار را روی خودِ کاغذ چاپ کن، تیترها را در Remotion رویش بگذار.

## قوانین ثابت سری
- خروجی: MP4 عمودی 1080×1920، 30fps، بیت‌ریت 5–6M، اصلاح رنگ ملایم. Safe zone اینستاگرام: بالا 220، پایین 450، کنارها 35، ستون 100px راست‌پایین خالی.
- فونت: **Kahroba SB** (فقط همین وزن؛ تضاد را با اندازه/رنگ بساز). اگر در چت نیست یک بار بخواه.
- رنگ: ذغالی #18181B برای متن، تراکوتا #C57953 برای تأکید، خاکستری #5b5b63 برای برچسب. عدد آمار درشت ذغالی، واحد («نفر»/«٪») تراکوتا.
- متن کلمه‌به‌کلمه و همگام با نریشن (Whisper large-v3 فارسی با word timestamps؛ شروع کلمه‌ی اول هر جمله را با silencedetect اصلاح کن). نریشن از 0.4s ویدیو شروع می‌شود (OFF=0.4).
- اگر جمله‌ای دو بار در صوت تکرار شده، با تحلیل pitch (لحن پایانیِ پایین‌رونده بهتر است) و logprob ویسپر اجرای بهتر را نگه دار و دیگری را با crossfade 30ms حذف کن.
- قبل از رندر نهایی کل ویدیو: چند فریم پیش‌نمایش بفرست و تأیید بگیر.
- نام فایل: `revayat-ensan_amar_part-0N.mp4`. شماره‌ی قسمت داخل ویدیو نیاید.

## زبان دوربین (چیزی که کاربر خواست: «زاویه‌های بیشتر تا سه‌بعدی بودن معلوم شود»)
1. **ورود (0 → ~2.3s):** مدار کروی دور مرکز کارت: θ (azimuth) از -48° به 0، φ (ارتفاع) از 26° به 0، شعاع 8.6 → 11.2 (پوز دقیق رفرنس)، roll از 7° به 0. ایزینگ bezier(.35,0,.18,1). لایه‌های کاغذ «انفجاری» از هم باز (lift = 0.34·k) و **از پایین به بالا** می‌نشینند (settle_k = easeOutCubic((t-(0.3+0.24k))/0.8)) — بدون overshoot، وگرنه لایه‌ها در هم فرو می‌روند. سایه‌ی هر لایه با lift جابه‌جا (+0.35·lift, -0.42·lift)، بزرگ‌تر و کم‌رنگ‌تر می‌شود. شیشه‌ها از بیرون قاب می‌چرخند و جا می‌گیرند و سایه‌شان همراهشان حرکت می‌کند.
2. **مکث روی کادر رفرنس** هم‌زمان با شروع جمله‌ی آمار.
3. **پوش و مدار به طرف دیگر:** θ → +32°، φ → -12°، شعاع → 7.2، roll → -3°، bezier(.55,0,.25,1). لایه‌ها دوباره کمی باز (0.10·k). شیشه‌ها کنار می‌روند تا عدد آمار پوشیده نشود.
- بک‌دراپ را ×2.6 بزرگ کن تا لبه‌اش در زاویه‌ی تند دیده نشود. نور خورشید و offset بافت بک‌دراپ آرام حرکت کنند.
- برای سکانس‌های دیگر همین منطق را با جهت‌های متفاوت (مثلاً شروع از پایین‌راست) تکرار کن تا یکنواخت نشود.

## پایپ‌لاین
```bash
mkdir -p ~/scene3d ~/three128 && cd ~/three128 && npm pack three@0.128.0 && tar xzf three-0.128.0.tgz && cp package/build/three.min.js ~/scene3d/
# CDN ها بسته‌اند؛ three باید محلی باشد. فونت Kahroba-SB.ttf را هم کنار صفحه بگذار.
pip install --break-system-packages -q onnxruntime faster-whisper openai-whisper   # در صورت نیاز
git clone --depth 1 https://github.com/wyzowl/sfx-kit.git ~/sfxkit_src/sfx-kit   # 320 افکت CC0 با sync point
```

### ۱) صفحه‌ی رندر قطعی از HTML کاربر
با Python، خطوط اسکریپت صحنه را (از ساخت بافت‌ها تا بعد از سایه‌ی شیشه‌ها، **بدون** UI/slider/animate loop) استخراج کن و در این قالب بگذار. در renderer `preserveDrawingBuffer: true` بگذار. نام متغیرها (camera, renderer, scene, rtScene, glassUniforms, cardGroup, paperMats, mapIvory, glassTopRight/BotLeftFront/BotLeftBack, shGlassTR/BL, sunKey, hemi, backdropMat, crystalGlassMat) را با grep در فایل جدید چک کن و تطبیق بده.
```html
<div id="stageContainer" style="width:1080px;height:1920px"></div>
<script src="three.min.js"></script><script>(async function(){
const ff=new FontFace('Kahroba','url(Kahroba-SB.ttf)'); await ff.load(); document.fonts.add(ff);
const container=document.getElementById('stageContainer');
/* ...SCENE CODE FROM KIT... */
renderer.setPixelRatio(1); renderer.setSize(1080,1920,false); camera.aspect=9/16; camera.updateProjectionMatrix();
rtScene.setSize(1080,1920); glassUniforms.uResolution.value.set(1080,1920);
// اصلاح رنگ (بدون این، همه‌چیز خاکستری/رنگ‌پریده است)
renderer.outputEncoding=THREE.sRGBEncoding; renderer.toneMappingExposure=0.98; hemi.intensity=0.78; sunKey.intensity=0.9;
[/* همه‌ی map های رنگی کاغذها */].forEach(m=>{m.map.encoding=THREE.sRGBEncoding;m.map.needsUpdate=true;});
backdropMat.map.encoding=THREE.sRGBEncoding;
crystalGlassMat.fragmentShader=crystalGlassMat.fragmentShader.replace('gl_FragColor = vec4(col, 0.97);','gl_FragColor = linearToOutputTexel(vec4(col, 0.97));');
// همه‌ی متریال‌ها needsUpdate=true
// متن چاپی روی کارت کرم: CanvasTexture با نسبت کارت (مثلاً 1080×1672)، encoding=sRGB، paperMats[3].map=ttex
// drawCard(t): drawImage(mapIvory.canvas) + متن‌ها کلمه‌به‌کلمه (alpha + easeOutBack scale + translateY)، شمارنده با blur در حال شمارش و ارقام فارسی با «٬»
window.renderAt=function(t){ /* دوربین کروی + roll با up-vector، لایه‌ها، شیشه‌ها، نور */
  drawCard(t);
  glassGroup.visible=false; renderer.setRenderTarget(rtScene); renderer.render(scene,camera);
  glassGroup.visible=true; glassUniforms.tScene.value=rtScene.texture; renderer.setRenderTarget(null); renderer.render(scene,camera); };
window.READY=true; })();</script>
```
roll: `fwd=normalize(tgt-pos); right=normalize(fwd×Y); up0=right×fwd; camera.up = up0·cos(roll)+right·sin(roll); camera.lookAt(tgt)`.
لایه‌ها: `cardGroup.children` به ترتیب [سایه0، ورق0، سایه1، ورق1، ...] است؛ z پایه‌ی هر ورق را ذخیره کن.

### ۲) گرفتن فریم‌ها (Playwright + SwiftShader، حدود ۰.۶ ثانیه برای هر فریم)
```python
# capture.py  out t0 t1 [times...]
import sys, asyncio, os
from playwright.async_api import async_playwright
out,t0,t1=sys.argv[1],float(sys.argv[2]),float(sys.argv[3]); times=[float(x) for x in sys.argv[4:]] or None
async def main():
    os.makedirs(out,exist_ok=True)
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':1080,'height':1920},device_scale_factor=1)
        pg.on('pageerror',lambda e:print('ERR',str(e)[:300]))
        await pg.goto('file:///root/scene3d/sceneN.html'); await pg.wait_for_function('window.READY===true',timeout=120000)
        fr=times or [i/30 for i in range(int(round(t0*30)),int(round(t1*30)))]
        for t in fr:
            await pg.evaluate(f'renderAt({t})')
            await pg.screenshot(path=f'{out}/f_{int(round(t*30)):04d}.jpg',type='jpeg',quality=93,clip={'x':0,'y':0,'width':1080,'height':1920})
        await b.close()
asyncio.run(main())
```
اول با چند `times` تست کن (sheet از فریم‌ها بساز و نگاه کن)، بعد کل سکانس را در `~/motion/public/seqN/` بگیر.

### ۳) تیترها در Remotion روی دنباله‌ی فریم
پروژه: `npm i remotion @remotion/cli react react-dom @fontsource/vazirmatn`. هر سکانس یک Composition؛ `<Img src={staticFile(`seqN/f_${pad4(f)}.jpg`)}/>` تمام‌قاب + تیتر کلمه‌به‌کلمه در بالای قاب (top≈228، سطر اول ~84px ذغالی، کلمه‌ی کلیدی ~140px تراکوتا با slam، خروج با blur به بالا قبل از جمله‌ی بعد). فونت را با FontFace + delayRender بارگذاری کن. وینیت ملایم 0.12 و گرین 0.045. نباید تیتر روی متن چاپی کارت بیفتد؛ اگر افتاد کادر دوربین را عقب‌تر ببر (پوز رفرنس = شعاع 11.2).
انیمیشن کلمه: flip (rotateX -95°→0 با spring)، slam (scale 2.3→1 با blur)، pop (spring با overshoot). هیچ حرکت خطی.
رندر: `npx remotion render src/index.ts <Comp> out.mp4 --crf 15 --concurrency 2 --muted --browser-executable=/usr/bin/google-chrome`.

### ۴) صدا
- افکت‌ها فقط از sfx-kit (نه صدای سنتزشده؛ کاربر گفت رباتیک است). از `sounds.json` مقدار `sync.at` را بخوان و فایل را طوری بگذار که sync point دقیقاً روی لحظه‌ی تصویر بیفتد؛ برای تنوع rate ±۵٪ و pan بده و یک فایل را پشت هم تکرار نکن.
- نگاشت پیشنهادی: حرکت دوربین → whooshes/whoosh-slow-*، نشستن هر لایه → foley/foley-paper-touch (pan متفاوت)، حرکت شیشه → foley/foley-glass-slide، کلمه‌ها → appear-and-vanish/appear-flip-quick (آرام)، کلمه‌ی کلیدی → impacts/impact-medium-*، شمارنده → data/data-countup-medium + data/data-number-land + booms-and-bass/boom-hit-soft، متن زیرین → writing-and-drawing/writing-pen-tick، خروج تیتر → swishes-and-zips/zip-out-soft.
- میکس: نریشن loudnorm -16 LUFS با adelay 400ms؛ موسیقی -17dB با sidechain به صدا؛ افکت‌ها -6dB (بعد از نرمال‌سازی پیک) → ۸ تا ۱۴ دسی‌بل زیر صدا.
```bash
ffmpeg -i voice.wav -i music.wav -i sfx.wav -filter_complex "[0]asplit=2[v][vsc];[1]volume=-17dB[m];[m][vsc]sidechaincompress=threshold=0.03:ratio=4:attack=40:release=500[md];[2]volume=-6dB[s];[v][md][s]amix=inputs=3:normalize=0:duration=longest,alimiter=limit=0.9" -ar 48000 mix.wav
ffmpeg -i raw.mp4 -i mix.wav -vf "eq=contrast=1.04:saturation=1.08:gamma=0.99,colorbalance=rs=0.015:bs=-0.015,unsharp=3:3:0.25,format=yuv420p" -c:v libx264 -preset slow -b:v 5.5M -maxrate 6M -bufsize 10M -c:a aac -b:a 192k -movflags +faststart -shortest out.mp4
```

## چک‌لیست قبل از تحویل
- فریم اول و سکانس‌های تند: لبه‌ی بک‌دراپ یا لایه‌ی سیاه دیده نشود.
- ترتیب لایه‌ها هرگز در هم فرو نرود؛ سایه‌ها با اشیا حرکت کنند.
- عدد و واحد آمار در لحظه‌ی خوانده شدن کاملاً خوانا (شیشه رویش نباشد).
- رنگ‌ها مثل تصویر رفرنس (کبالتی عمیق، تراکوتای اشباع، دیوار کرم روشن).
- مدت ویدیو = مدت صدا؛ پایان با مکث ≥ ۱ ثانیه.