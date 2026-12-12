# منابع و کتاب‌شناسی

**تاریخ تحقیق:** ۴ آذر ۱۴۰۵ (۲۵ نوامبر ۲۰۲۶)

نام مدل‌ها، قابلیت‌ها و الزامات در این حوزه سریع تغییر می‌کنند. پیش از هر کلاس، صفحه‌های رسمی زیر را دوباره بررسی کنید.

## نشانه‌گذاری وضعیت ادعاها

| برچسب | معنا |
|---|---|
| **مستند** | در صفحهٔ رسمی ارائه‌دهنده دیده شد |
| **آزمایش عملی** | در منبع رسمی تأیید نشد؛ باید در کلاس شنیده و قضاوت شود |
| **دسترسی ویژه** | نیاز به درخواست، تأیید یا پلن خاص دارد |

## مدل‌های زبانی و اکوسیستم‌ها

| موضوع | ادعای استفاده‌شده در ارائه | وضعیت | منبع |
|---|---|---|---|
| OpenAI | GPT-6.2 Astra (پرچمدار) و GPT-6.2 Sol (نقطهٔ شروع پیشنهادی در API)؛ معرفی ۱۷ نوامبر ۲۰۲۶ | مستند | [Models](https://developers.openai.com/api/docs/models) · [Model selection](https://developers.openai.com/api/docs/guides/model-selection) · [Release notes](https://help.openai.com/en/articles/9624314-model-release-notes) |
| Anthropic | Claude Fable 5.2، Opus 5.5، Sonnet 5.5، Haiku 5.5؛ پنجرهٔ زمینهٔ ۱ میلیون توکن | مستند | [Models overview](https://platform.claude.com/docs/en/models/overview) |
| Google | Gemini 3.1 Pro (model card فوریهٔ ۲۰۲۶)، Gemini 3.8 Flash؛ خانوادهٔ Gemini 4 در صفحهٔ model cards | مستند (ردهٔ Gemini 4 تأیید نشد) | [Model cards](https://deepmind.google/models/model-cards/) · [Gemini 3.8 Flash](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash) · [Changelog](https://ai.google.dev/gemini-api/docs/changelog) |
| مدل‌های وزن‌باز | Llama، Qwen، DeepSeek، Mistral (بدون شمارهٔ نسخه) | معرفی کلی | [Hugging Face Models](https://huggingface.co/models) · [Mistral Docs](https://docs.mistral.ai/models/) |
| Whisper | مدل متن‌باز گفتار به متن | مستند | [whisper-large-v3](https://huggingface.co/openai/whisper-large-v3) |

## ابزارهای صوتی

| موضوع | ادعای استفاده‌شده در ارائه | وضعیت | منبع |
|---|---|---|---|
| ElevenLabs — زبان | فارسی در فهرست زبان‌های Eleven v3؛ در فهرست Multilingual v2 و Flash v2.5 نیست؛ نسل v4 معرفی شده و پشتیبانی فارسی‌اش باید بررسی شود | مستند | [Models](https://elevenlabs.io/docs/overview/models) |
| ElevenLabs — کلونینگ | Instant: حدود ۱ تا ۲ دقیقه صدای تمیز؛ Professional: حداقل ۳۰ دقیقه، بهینه ۲ تا ۳ ساعت | مستند | [Instant](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/instant-voice-cloning) · [Professional](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/professional-voice-cloning) · [Overview](https://elevenlabs.io/docs/eleven-creative/voices/voice-cloning/) |
| ElevenLabs — TTS | قابلیت‌های متن به گفتار | مستند | [Text to Speech](https://elevenlabs.io/docs/overview/capabilities/text-to-speech) |
| OpenAI TTS | tts-1، tts-1-hd و gpt-4o-mini-tts منسوخ‌اند و ۶ ژانویهٔ ۲۰۲۷ خاموش می‌شوند؛ جایگزین: gpt-realtime-2.1-mini از طریق Realtime API؛ پشتیبانی از instructions | مستند | [TTS guide](https://developers.openai.com/api/docs/guides/text-to-speech) · [gpt-4o-mini-tts](https://developers.openai.com/api/docs/models/gpt-4o-mini-tts) · [openai.fm](https://openai.fm/) |
| Gemini TTS | مدل‌های Flash TTS؛ تک‌گوینده و چندگوینده؛ اشاره به ۸۰+ locale در Cloud | مستند | [Gemini-TTS (Cloud)](https://docs.cloud.google.com/text-to-speech/docs/gemini-tts) · [Flash Audio card](https://deepmind.google/models/model-cards/gemini-3-1-flash-audio/) |
| Gemini TTS — فارسی | پشتیبانی فارسی | **آزمایش عملی** | — |
| Azure AI Speech | صداهای fa-IR-DilaraNeural (زن) و fa-IR-FaridNeural (مرد) | مستند | [Language support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support) |
| Azure Custom Neural Voice | دسترسی محدود (Limited Access)؛ نیاز به درخواست | دسترسی ویژه | [Custom neural voice](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/custom-neural-voice) |

## پلتفرم‌ها و رابط‌ها

- [ChatGPT](https://chatgpt.com/) · [Claude](https://claude.ai/) · [Gemini](https://gemini.google.com/) · [Google AI Studio](https://aistudio.google.com/)
- [Poe](https://poe.com/) · [OpenRouter](https://openrouter.ai/) · [Hugging Face](https://huggingface.co/) · [Together AI](https://www.together.ai/) · [Replicate](https://replicate.com/)
- [ElevenLabs](https://elevenlabs.io/) · [ElevenLabs Docs](https://elevenlabs.io/docs/overview/intro) · [Azure Speech](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/)
- آموزش: [Hugging Face Learn](https://huggingface.co/learn) · [OpenAI Prompt engineering](https://developers.openai.com/api/docs/guides/prompt-engineering) · [Audacity](https://www.audacityteam.org/)

## آنچه عمداً در ارائه نیامده

- **امتیاز عددی یا بنچمارک:** هیچ نمره یا رتبهٔ عددی ساختگی برای مدل‌ها یا ابزارها درج نشده است.
- **قیمت دقیق:** فقط مدل قیمت‌گذاری (بر اساس توکن، کاراکتر یا اشتراک) آمده؛ قیمت‌ها مرتب تغییر می‌کنند.
- **اسکرین‌شات رابط:** هیچ تصویر ساختگی از رابط ابزارها ساخته نشده؛ رابط‌ها باید در کلاس زنده نمایش داده شوند.
- **نمونهٔ صوتی:** هیچ فایل صوتی ساختگی وجود ندارد (پوشهٔ `audio/` را ببینید).
