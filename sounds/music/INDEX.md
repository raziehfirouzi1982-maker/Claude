# فهرست موسیقی

5 صدا. راهنما، مجوزها و روش افزودن: [`../README.md`](../README.md). طول به ثانیه؛ بلندی = LUFS کل فایل / اوج واقعی dBTP. «جای پخش» زمان صدا در همان ویدیو است.

## ساخته‌شده با کد (فایل در همین پوشه، آزاد برای هر استفاده)

قالب: MP3، ۴۸ کیلوهرتز، استریو، ۱۹۲ کیلوبیت. ساخت: `sounds/tools/synth_mastic.py`.

| فایل | توضیح | برچسب | طول | بلندی | پروژه و تاریخ | جای پخش |
|---|---|---|---|---|---|---|
| [`industrial-groove-dm.mp3`](industrial-groove-dm.mp3) | بستر صنعتی و پرانرژی در ر مینور، ۱۰۰ ضرب در دقیقه: شروع سرد و خلوت، ضرب اصلی از 8.4 s، پایان روشن در ر ماژور از 69.6 s؛ بدون نریشن و افکت | صنعتی، پرانرژی، معرفی محصول، بستر | 77.2 | -16.3 / -2.2 | «ماستیک گرم اوژن» نسخهٔ ۳، ۲۲ دسامبر ۲۰۲۶ | کل ویدیو |

## ساختهٔ ElevenLabs (فایل فقط در ریپوی خصوصی)

مسیر فایل‌ها: `claude-private-fonts/sounds/music/`. محدودیت: انتشار جدا ممنوع و با طرح رایگان استفادهٔ تجاری ممنوع؛ [جزئیات](../README.md#مجوزها).

قالب: MP3، ۴۴.۱ کیلوهرتز، استریو، ۱۲۸ کیلوبیت (فایل اصلی، بدون تبدیل). مدل: `eleven_text_to_sound_v3`، بدون loop. پروژهٔ همه: «سامانه سوم خرداد»؛ نسخهٔ ۲ ساختهٔ ۱۸ دسامبر و نسخهٔ ۳ ساختهٔ ۲۱ و ۲۲ دسامبر ۲۰۲۶.

| فایل | توضیح | برچسب | طول | بلندی | نسخه | جای پخش |
|---|---|---|---|---|---|---|
| `war-drums-dohol-daf.mp3` | طبل جنگ حماسی با دهل، دف و تایکو؛ ۱۲۰ ضرب در دقیقه، رو به اوج | طبل، حماسی، نظامی، ایرانی، بستر | 16.0 | -17.9 / -1.4 | ۳ | 0.0 تا 10.8 s و دوباره از 12.5 s |
| `male-choir-heroic.mp3` | کر مردانهٔ بم و بی‌کلام در ر مینور؛ از آرام تا اوج | کر، حماسی، باشکوه، بستر | 16.0 | -16.0 / -2.5 | ۳ | از 0.8 s و دوباره از 11.25 s |
| `trailer-bed-war-a.mp3` | بستر تریلری جنگی: تایکو، برنج بم و زهی؛ برداشت الف | تریلر، حماسی، نظامی، بستر | 14.0 | -15.3 / -2.4 | ۲ | 7.5 s تا پایان |
| `trailer-bed-war-b.mp3` | همان بستر تریلری؛ برداشت ب | تریلر، حماسی، نظامی، بستر | 14.0 | -15.9 / -1.2 | ۲ | 0.0 تا 7.5 s |

### پرامپت‌ها

«نام اولیه» همان نام فایل در پروژه است. `prompt_influence` نسخهٔ ۲ تعیین نشده بود (پیش‌فرض مدل).

- `war-drums-dohol-daf` (نام اولیه `drums`)، prompt_influence 0.5
  > Epic war drum ensemble, huge dohol and Persian daf frame drums with taiko, driving 120 bpm battle rhythm growing in intensity, deep hall, no melody
- `male-choir-heroic` (نام اولیه `choir`)، prompt_influence 0.5
  > Deep male choir sustained heroic chant in D minor, wordless low voices swelling slowly to a powerful fortissimo, cathedral reverb
- `trailer-bed-war-a` (نام اولیه `musicA`)، `trailer-bed-war-b` (نام اولیه `musicB`)
  > Epic cinematic trailer music bed: tense war taiko drums building, deep low brass ostinato, rising strings, dark heroic military mood, no vocals, steady pulse that intensifies
