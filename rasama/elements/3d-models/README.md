# مدل‌های سه‌بعدی رساما

مدل‌های محصول رهوار سامانه آرمان، ساخته‌شده از روی عکس‌های واقعی. **قبل از ساخت مدل تازه، از همین‌ها استفاده کن.**

| فایل | مدل | قطعهٔ متحرک | انیمیشن داخل GLB |
|---|---|---|---|
| `glb/station.glb` | دستگاه ۱۹۲Wh | متریال `LED_light` (نوار LED؛ `emissiveIntensity` را بالا ببر) | — |
| `glb/panel.glb` | پنل خورشیدی تاشو | `right_half_pivot` (چرخش Y از ۰ تا ‎-π) | `fold` |
| `glb/bigbag.glb` | کیف بزرگ برزنتی (پنل) | `flap_pivot` (چرخش X تا حدود ‎-0.55) | `flap_open` |
| `glb/smallbag.glb` | کیف کوچک برزنتی (دستگاه) | `lid_pivot` (چرخش X تا ‎-2.0) | `lid_open` |
| `glb/battery.glb` | پک باتری ۴×IFR32140 | گروه‌های `cell_1` تا `cell_4` و متریال‌های `cell_wrap_1..4` (برای موج شارژ) | — |
| `glb/carton.glb` | کارتن بسته‌بندی | — | — |

- `previews/` عکس هر مدل.
- `source/` کد Three.js مدل‌ها (`models.js`، `battery.js`)، بافت‌ها (`tex.js`، `img/`)، فونت‌های آزاد و استودیوی نور (`main.js`).

## مقیاس
همهٔ مدل‌ها یک مقیاس دارند: محور Y رو به بالا، روبه‌روی محصول +Z، عرض دستگاه ۳ واحد. تقریباً ۱۱.۵ واحد = ۱ متر (برای اندازهٔ واقعی ضرب در ‎0.087). این عدد تخمینی است. پنل مرکزش روی مبدأ است (پایینش y=-1.35)، بقیه روی y=0 نشسته‌اند.

## استفاده
**بلندر:** `bpy.ops.import_scene.gltf(filepath='glb/station.glb')` (با `pip install bpy` آزمایش شده).

**Three.js / Remotion:** `new GLTFLoader().load('glb/station.glb')`.

**دقیق‌ترین ظاهر (همان ویدیو):** مدل‌ها را از `source/` بساز:
```bash
cd source && npm install && cd .. && python3 -m http.server 8790
# http://localhost:8790/viewer.html?m=bigbag&p=1        دیدن GLB (p = پیشرفت انیمیشن)
# http://localhost:8790/source/index.html               استودیو؛ در کنسول: show('station', 25, 12)
# source/index.html?timeline=<مسیر ماژول>              اجرای یک موشن (setup و renderAt)
python3 source/build_glb.py                             # ساخت دوبارهٔ GLBها بعد از تغییر کد
```
بافت کیف‌ها عکس است؛ در کد، قبل از رندر صبر کن تا `window.READY` بیاید.

## چیزهای تخمینی
پشت دستگاه، ضخامت بدنه، پشت پنل و داخل کیف‌ها در عکس‌ها دیده نمی‌شد و ساده ساخته شده. باتری مدل جداست و جایش داخل دستگاه مدل نشده؛ برای صحنهٔ «ورود باتری»، بدنهٔ دستگاه را شفاف کن.
