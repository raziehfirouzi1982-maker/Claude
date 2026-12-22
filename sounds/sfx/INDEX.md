# فهرست افکت‌ها

62 صدا. راهنما، مجوزها و روش افزودن: [`../README.md`](../README.md). طول به ثانیه؛ بلندی = LUFS کل فایل / اوج واقعی dBTP. «جای پخش» زمان صدا در همان ویدیو است.

## ساخته‌شده با کد (فایل در همین پوشه، آزاد برای هر استفاده)

قالب: MP3، ۴۸ کیلوهرتز، استریو، ۱۶۰ کیلوبیت. ساخت: `sounds/tools/synth.py`. پروژه: «سامانه سوم خرداد» نسخهٔ ۳، دسامبر ۲۰۲۶.

| فایل | توضیح | برچسب | طول | بلندی | تابع | جای پخش |
|---|---|---|---|---|---|---|
| [`dohol-hit-deep.mp3`](dohol-hit-deep.mp3) | تک‌ضربهٔ دهل، بم | دهل، ضربه، ایرانی | 1.4 | -13.1 / -1.2 | `dohol` | همهٔ کات‌ها، شلیک‌ها و پایان |
| [`dohol-hit-high.mp3`](dohol-hit-high.mp3) | تک‌ضربهٔ دهل، زیرتر و کوتاه | دهل، ضربه، عنوان | 0.7 | -9.4 / -1.3 | `dohol` | ورود کلمه‌های عنوان 0.4 تا 1 s |
| [`sub-drop.mp3`](sub-drop.mp3) | افت بم زیر ضربه | ساب، ضربه، بم | 2.8 | -14.2 / -1.4 | `sub` | زیر ضربه‌ها و شلیک‌ها |
| [`metal-shing.mp3`](metal-shing.mp3) | زنگ فلزی تیز | فلز، درخشش، تیغه | 1.3 | -20.9 / -2.4 | `shing` | نمای موشک 3.1 s، خرده‌ها 5 تا 6.4 s |
| [`gravel-crunch.mp3`](gravel-crunch.mp3) | خش سنگریزه زیر چرخ | زمین، چرخ، بافت | 0.6 | -19.3 / -1.1 | `gravel` | نمای چرخ 2.9 s |
| [`electric-surge.mp3`](electric-surge.mp3) | کلید و جریان برق | برق، چراغ، روشن شدن | 0.8 | -14.8 / -1.5 | `surge` | نمای چراغ 3.4 s |
| [`whoosh-to-cut.mp3`](whoosh-to-cut.mp3) | عبور هوا با اوج در انتها، چپ به راست | هوا، گذار، پیش از کات | 0.6 | -17.7 / -2.1 | `whoosh` | پیش از کات‌ها |
| [`whoosh-blast.mp3`](whoosh-blast.mp3) | عبور هوا با اوج در ابتدا | هوا، گذار، انفجار | 1.4 | -13.6 / -1.9 | `whoosh` | باز شدن قطعه‌ها 4.7 s |
| [`target-lock-beeps.mp3`](target-lock-beeps.mp3) | بوق‌های تندشونده و تُن پایان | الکترونیک، رادار، هشدار | 1.4 | -8.2 / -1.4 | `target_lock` | قفل هدف 9.9 تا 11.2 s |
| [`launcher-motor.mp3`](launcher-motor.mp3) | موتور بالابر، بالا و پایین‌رونده | مکانیکی، موتور، بالابر | 1.9 | -6.1 / -1.4 | `launcher_motor` | لانچر 7.8 s |
| [`low-rumble.mp3`](low-rumble.mp3) | غرش بم ادامه‌دار | بم، محیط، پس از انفجار | 4.0 | -17.8 / -1.4 | `rumble` | از 11.3 s |

### پروژهٔ «ماستیک گرم اوژن» نسخهٔ ۳، ۲۲ دسامبر ۲۰۲۶

قالب همان بالا. ساخت: `sounds/tools/synth_mastic.py` (فقط numpy و scipy).

| فایل | توضیح | برچسب | طول | بلندی | تابع | جای پخش |
|---|---|---|---|---|---|---|
| [`water-drop-fall.mp3`](water-drop-fall.mp3) | سوت نرم افتادن قطرهٔ بزرگ پیش از برخورد | آب، قطره، پیش از ضربه | 2.2 | -12.2 / -2.4 | `fall` | 0.0 s |
| [`water-splash-crown.mp3`](water-splash-crown.mp3) | پاشش تاجی قطرهٔ بزرگ با ضربهٔ بم و چک‌چک دنباله | آب، پاشش، ضربه | 2.2 | -18.2 / -1.8 | `splash` | 0.8، 63.2 s |
| [`water-splash-small.mp3`](water-splash-small.mp3) | پاشش کوچک‌تر و کوتاه‌تر | آب، پاشش | 1.8 | -19.0 / -2.1 | `splash` | 32.8، 33.6، 34.3، 35.2 s |
| [`water-drip-single.mp3`](water-drip-single.mp3) | تک‌چکه | آب، چکه، ریز | 1.4 | -19.3 / -2.4 | `drip` | 3.7 تا 8 s |
| [`water-stream.mp3`](water-stream.mp3) | شرشر باریک آب، با محوشدن در دو سر | آب، جریان، محیط | 6.0 | -12.0 / -2.3 | `stream` | 2.7 تا 8.3 s |
| [`rain-light.mp3`](rain-light.mp3) | باران سبک با چکه‌های پراکنده | باران، محیط | 6.8 | -13.4 / -3.9 | `rain` | 1.7 تا 8.4، 62.5 تا 69 s |
| [`bitumen-pour.mp3`](bitumen-pour.mp3) | ریختن مایع غلیظ و داغ، قل‌قل بم | قیر، مایع غلیظ، ریختن | 4.2 | -14.9 / -2.4 | `gloop` | 11 تا 13.9، 24.9 تا 27.9، 37.1 s |
| [`bitumen-squelch.mp3`](bitumen-squelch.mp3) | له شدن کوتاه مایع غلیظ | قیر، مایع غلیظ، فشار | 1.4 | -16.5 / -2.4 | `gloop` | 41.1، 42.7 s |
| [`bitumen-curtain-transition.mp3`](bitumen-curtain-transition.mp3) | گذار پردهٔ قیر: هوا، قل‌قل و ضربهٔ بم | قیر، گذار، مایع غلیظ | 1.8 | -14.8 / -2.4 | `curt` | 7.9، 36.5، 68.6 s |
| [`bitumen-stretch-creak.mp3`](bitumen-stretch-creak.mp3) | کش آمدن مادهٔ چسبنده با غژغژ | قیر، کشسان، چسب | 1.8 | -13.6 / -2.4 | `creak + gloop` | 30.0 s |
| [`bitumen-flex-creak.mp3`](bitumen-flex-creak.mp3) | خم شدن مادهٔ کشسان، غژغژ پایین‌رونده | کشسان، خم شدن | 2.0 | -13.5 / -2.5 | `creak` | 31.0 s |
| [`concrete-crack-debris.mp3`](concrete-crack-debris.mp3) | ترک خوردن بتن و ریختن خرده‌ها | بتن، ترک، آوار | 2.7 | -15.4 / -2.2 | `crackopen` | 5.2 s |
| [`impact-deep.mp3`](impact-deep.mp3) | ضربهٔ بم با کلیک | ضربه، بم، نشستن لوگو | 1.2 | -12.5 / -2.4 | `thud` | 14.0 s |
| [`impact-soft.mp3`](impact-soft.mp3) | ضربهٔ نرم ورود کلمه | ضربه، عنوان، متن | 1.1 | -14.3 / -2.4 | `thud` | ورود کلمه‌های سه‌بعدی |
| [`whoosh-soft.mp3`](whoosh-soft.mp3) | عبور هوای نرم | هوا، گذار | 1.8 | -13.3 / -2.4 | `whoosh` | 17.3، 62.1 s |
| [`whoosh-fast-pan.mp3`](whoosh-fast-pan.mp3) | عبور هوای تند، راست به چپ | هوا، گذار، حرکت سریع دوربین | 1.5 | -12.9 / -1.7 | `whoosh` | 39.2، 40.7، 41.8، 44.1 s |
| [`whoosh-air-shimmer.mp3`](whoosh-air-shimmer.mp3) | هوای زیر و کشیده برای عبور نور | هوا، نور، لوگو | 2.1 | -12.6 / -1.7 | `whoosh` | 72.9 s |
| [`pop-ui.mp3`](pop-ui.mp3) | پاپ کوتاه ورود المان | پاپ، المان | 1.3 | -20.6 / -2.4 | `pop` | زنجیره‌های پلیمر 17.5 تا 20 s |
| [`pops-rising-sequence.mp3`](pops-rising-sequence.mp3) | یازده پاپ بالارونده پشت هم | پاپ، ردیفی، ساختمان | 2.5 | -13.0 / -2.4 | `pops` | سبز شدن شهر 45.9 s |
| [`metal-hit.mp3`](metal-hit.mp3) | ضربهٔ فلز | فلز، ضربه | 1.3 | -20.1 / -2.2 | `metal` | 14.0، 42.8 s |
| [`metal-bolts-sequence.mp3`](metal-bolts-sequence.mp3) | هشت پیچ پشت هم | فلز، پیچ، ردیفی | 1.6 | -13.4 / -2.1 | `bolts` | 39.4 s |
| [`screw-drill-and-lock.mp3`](screw-drill-and-lock.mp3) | چرخیدن پیچ با دریل و قفل شدن | پیچ، دریل، مکانیکی | 1.7 | -16.9 / -2.8 | `drill` | 40.7 s |
| [`metal-sheet-slide-lock.mp3`](metal-sheet-slide-lock.mp3) | سریدن ورق فلزی و جاافتادن | فلز، ورق، کشیدن | 2.1 | -17.5 / -2.4 | `slide` | 41.8 s |
| [`membrane-roll.mp3`](membrane-roll.mp3) | غلتیدن رول سنگین | رول، غلتیدن، بافت | 2.1 | -14.9 / -2.3 | `roll` | 44.1 s |
| [`ice-crackle.mp3`](ice-crackle.mp3) | ترق‌تروق یخ زدن | یخ، سرما، بافت | 3.5 | -21.8 / -1.3 | `crackle` | 52.2 تا 55 s |
| [`cold-wind.mp3`](cold-wind.mp3) | باد سرد | باد، سرما، محیط | 3.6 | -15.1 / -2.3 | `wind` | 52 s |
| [`electric-hum-uv.mp3`](electric-hum-uv.mp3) | وزوز برقی لامپ | برق، وزوز، نور | 3.4 | -11.2 / -2.4 | `hum` | 55.2 s |
| [`heater-coil-hum.mp3`](heater-coil-hum.mp3) | وزوز بم المنت داغ با جرقه | حرارت، وزوز، برق | 4.3 | -12.8 / -2.2 | `heater` | 21.1 تا 24.6 s |
| [`logo-shimmer.mp3`](logo-shimmer.mp3) | درخشش زنگ‌دار پایان لوگو | درخشش، لوگو، پایان | 2.6 | -11.5 / -2.4 | `shimmer` | 72.1 s |

## ساختهٔ ElevenLabs (فایل فقط در ریپوی خصوصی)

مسیر فایل‌ها: `claude-private-fonts/sounds/sfx/`. محدودیت: انتشار جدا ممنوع و با طرح رایگان استفادهٔ تجاری ممنوع؛ [جزئیات](../README.md#مجوزها).

قالب: MP3، ۴۴.۱ کیلوهرتز، استریو، ۱۲۸ کیلوبیت (فایل اصلی، بدون تبدیل). مدل: `eleven_text_to_sound_v3`، بدون loop. پروژهٔ همه: «سامانه سوم خرداد»؛ نسخهٔ ۲ ساختهٔ ۱۸ دسامبر و نسخهٔ ۳ ساختهٔ ۲۱ و ۲۲ دسامبر ۲۰۲۶.

| فایل | توضیح | برچسب | طول | بلندی | نسخه | جای پخش |
|---|---|---|---|---|---|---|
| `braam-brass.mp3` | نعرهٔ برنج بم (braam) با دنبالهٔ ساب | ضربه، تریلر، برنج، عنوان | 4.0 | -18.4 / -4.9 | ۳ | 0.0، 4.7، 10.4، 14.4 s |
| `missile-launch-close.mp3` | شلیک موشک از نزدیک: ترق جرقه، غرش، دنبالهٔ بلند | موشک، شلیک، انفجار، نظامی | 8.0 | -14.9 / -0.9 | ۳ | شلیک اول 11.25 s، شلیک دوم 12.5 s (سرعت 0.9) |
| `rocket-flyby.mp3` | عبور بسیار تند راکت از بالای سر با اثر داپلر | موشک، عبور، سرعت | 6.0 | -17.4 / -3.0 | ۳ | حدود 10.7 و 12.1 s |
| `hydraulic-launcher-rise.mp3` | بالا رفتن بازوی هیدرولیک: زوزهٔ سروو و فش روغن؛ فایل آرام است، پیش از استفاده بلندش کن | مکانیکی، هیدرولیک، بالابر | 3.0 | -37.9 / -6.9 | ۳ | لانچر 7.8 s، کمی در 3.8 s |
| `vault-door-slam.mp3` | کوبش و قفل شدن در فولادی غول‌پیکر | ضربه، فلز، قفل | 2.0 | -22.8 / -6.9 | ۳ | جمع شدن قطعه‌ها 7.5 s، قفل لانچر 9.7 s، پایان 14.4 s |
| `armor-burst.mp3` | ترکیدن هم‌زمان صفحه‌های زره و پیچ‌ها | انفجار، فلز، باز شدن قطعه‌ها | 3.0 | -13.0 / 0.0 | ۳ | باز شدن قطعه‌ها 4.5 s |
| `ratchet-assembly.mp3` | تق‌تق تندشوندهٔ جاافتادن قطعه‌های فولادی | مکانیکی، فلز، جمع شدن قطعه‌ها | 2.0 | -16.2 / -5.7 | ۳ | پیش از جمع شدن 6.5 s |
| `tension-riser.mp3` | اوج‌گیری تنش: سنج وارونه، برنج و طبل؛ قطع ناگهانی | رایزر، تعلیق، پیش از کات | 3.0 | -22.1 / -7.5 | ۳ | تا کات اول 2.7 s و 9.0 تا 11.2 s |
| `radar-lock-tone.mp3` | بوق‌های قفل رادار که به تُن ممتد می‌رسد | الکترونیک، رادار، هشدار | 2.0 | -22.0 / -7.0 | ۳ | در میکس استفاده نشد |
| `desert-wind.mp3` | باد دشت با خش شن؛ فایل خیلی آرام است، پیش از استفاده بلندش کن | محیط، باد، بیابان | 5.0 | -39.7 / -24.8 | ۳ | 0.0 تا حدود 15 s بسیار آرام، و 3.75 s |
| `turbine-fan.mp3` | راه افتادن فن صنعتی؛ فایل خیلی آرام است، پیش از استفاده بلندش کن | مکانیکی، فن، چرخش | 2.0 | -40.8 / -29.7 | ۳ | نمای نزدیک فن 2.7 s |
| `missile-launch-desert-a.mp3` | شلیک موشک پدافند با پژواک دشت؛ برداشت الف | موشک، شلیک، نظامی | 5.0 | -14.0 / -0.4 | ۲ | لایهٔ دوم شلیک 11.2 s |
| `missile-launch-desert-b.mp3` | همان شلیک؛ برداشت ب | موشک، شلیک، نظامی | 5.0 | -16.2 / -1.2 | ۲ | لایهٔ اصلی شلیک 11.2 s |
| `trailer-impact-a.mp3` | ضربهٔ تریلری: برنج، تایکو و افت ساب؛ برداشت الف | ضربه، تریلر، کات | 3.0 | -20.9 / -4.9 | ۲ | 3.75، 7.5، 13.25 s |
| `trailer-impact-b.mp3` | همان ضربه؛ برداشت ب | ضربه، تریلر، کات | 3.0 | -18.2 / -3.0 | ۲ | 2.7، 4.7، 11.2 s |
| `armor-separate-a.mp3` | جدا شدن آرام قطعه‌های زره با جرینگ پیچ‌ها؛ برداشت الف | فلز، باز شدن قطعه‌ها | 3.0 | -15.6 / -1.0 | ۲ | 5.2 s |
| `armor-separate-b.mp3` | همان جدا شدن؛ برداشت ب | فلز، باز شدن قطعه‌ها | 3.0 | -12.2 / -0.4 | ۲ | 4.7 s |
| `parts-snap-lock-a.mp3` | جمع شدن تند قطعه‌ها و یک قفل سنگین؛ ضربه در 0.7 s | فلز، قفل، جمع شدن قطعه‌ها | 2.0 | -19.7 / -6.6 | ۲ | 6.8 s، ضربه روی 7.5 s |
| `parts-snap-lock-b.mp3` | همان جمع شدن؛ برداشت ب | فلز، قفل، جمع شدن قطعه‌ها | 2.0 | -15.0 / -0.4 | ۲ | استفاده نشد |
| `radar-turret-a.mp3` | چرخش برجک رادار: سروو، چرخ‌دنده و بوق آرام؛ برداشت الف | مکانیکی، رادار، چرخش | 2.0 | -14.5 / -0.9 | ۲ | 9.25 و 9.9 s |
| `radar-turret-b.mp3` | همان چرخش؛ برداشت ب | مکانیکی، رادار، چرخش | 2.0 | -16.9 / -1.6 | ۲ | استفاده نشد |
| `metal-hits-set.mp3` | چند ضربهٔ کوتاه فلزی جدا از هم؛ ضربهٔ اصلی 0.2 تا 0.65 s | ضربه، فلز، کات تند | 4.0 | -20.2 / -3.2 | ۲ | کات‌های 2.9 تا 10.9 s با زیر و بمی متفاوت |

### پرامپت‌ها

«نام اولیه» همان نام فایل در پروژه است. `prompt_influence` نسخهٔ ۲ تعیین نشده بود (پیش‌فرض مدل).

- `braam-brass` (نام اولیه `braam`)، prompt_influence 0.6
  > Massive low brass braam in D, distorted tubas and trombones, single long aggressive blast with sub bass tail
- `missile-launch-close` (نام اولیه `launch`)، prompt_influence 0.6
  > Large solid-fuel missile launching from a rail at close range, sharp ignition crack then deafening crackling roar tearing away into the sky, long rumbling tail
- `rocket-flyby` (نام اولیه `flyby`)، prompt_influence 0.6
  > Rocket whooshing past overhead very fast, violent screaming flyby with doppler and crackling exhaust fading in the distance
- `hydraulic-launcher-rise` (نام اولیه `servo`)، prompt_influence 0.6
  > Heavy hydraulic launcher arm rising, powerful servo motor whine climbing in pitch with pressurized fluid hiss, close-mic
- `vault-door-slam` (نام اولیه `vault`)، prompt_influence 0.7
  > Giant steel vault door locking shut, single colossal metallic slam with deep resonant ring
- `armor-burst` (نام اولیه `burst`)، prompt_influence 0.6
  > Many heavy steel armor plates and bolts bursting apart at once, sharp metallic explosion with ringing debris in the air
- `ratchet-assembly` (نام اولیه `ratchet`)، prompt_influence 0.6
  > Rapid sequence of heavy mechanical clacks and ratchets accelerating, steel parts snapping into place
- `tension-riser` (نام اولیه `riser`)، prompt_influence 0.6
  > Tension riser, reversed cymbal and rising brass cluster with accelerating low drums, ending abruptly at full volume
- `radar-lock-tone` (نام اولیه `lock`)، prompt_influence 0.6
  > Radar target lock tone, quickening electronic beeps turning into a solid high pitched tone
- `desert-wind` (نام اولیه `wind`)، prompt_influence 0.6
  > Strong desert wind gusting across open plain, low howling with fine sand hiss
- `turbine-fan` (نام اولیه `fan`)، prompt_influence 0.6
  > Industrial turbine fan spooling up fast, metallic blades whirring, close-mic
- `missile-launch-desert-a` (نام اولیه `launchA`)، `missile-launch-desert-b` (نام اولیه `launchB`)
  > Surface-to-air missile launch from truck launcher: sharp ignition crack, violent rocket motor roar blast, then the missile screams away into the sky with a doppler fade, rumbling echo across desert, cinematic, very powerful
- `trailer-impact-a` (نام اولیه `impactA`)، `trailer-impact-b` (نام اولیه `impactB`)
  > Huge cinematic trailer impact: deep braam brass hit layered with taiko boom and sub bass drop, long dark reverb tail
- `armor-separate-a` (نام اولیه `explA`)، `armor-separate-b` (نام اولیه `explB`)
  > Heavy military vehicle armor parts bursting apart in slow motion: metallic whoosh, steel plates separating, bolts and debris clinking and scattering, cinematic exploded view reveal
- `parts-snap-lock-a` (نام اولیه `reasA`)، `parts-snap-lock-b` (نام اولیه `reasB`)
  > Mechanical parts snapping back together fast: reverse whoosh, accelerating ratchet clicks, ending in one massive heavy steel lock slam with metallic ring
- `radar-turret-a` (نام اولیه `turA`)، `radar-turret-b` (نام اولیه `turB`)
  > Military radar turret rotating: hydraulic servo motor whine, heavy gear grinding, launcher arm elevating with hydraulic hiss, ending in a clunk, with faint electronic radar lock-on beeps
- `metal-hits-set` (نام اولیه `hits`)
  > Set of short punchy cinematic metal hits for fast camera cuts: heavy steel clank, camera shutter snap, deep thump, each distinct, separated by short silences
