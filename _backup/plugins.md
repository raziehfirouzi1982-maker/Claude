# پلاگین‌ها و اسکیل‌های غیرشخصی

## پلاگین‌های نصب‌شده (از Anthropic plugin directory)
در claude.ai: **Settings ← Plugins** (یا Connections)، اسم را جست‌وجو و نصب کنید. در Claude Code: `/plugin` و همان اسم.

| پلاگین | ناشر | چه می‌کند | منبع |
|---|---|---|---|
| unity | Unity Technologies | اسکیل‌های بازی‌سازی Unity | github.com/Unity-Technologies/unity-agent-plugin (مجوز Unity Companion) |
| meshy-3d-agent | Meshy | ساخت مدل سه‌بعدی، تکسچر، ریگ، انیمیشن و آماده‌سازی پرینت با Meshy (نیاز به حساب Meshy) | github.com/meshy-dev/meshy-3d-agent (MIT) |
| design | Anthropic | نقد طراحی، دیزاین سیستم، UX copy، دسترس‌پذیری، تحقیق کاربر، handoff؛ اتصال اختیاری به Figma، Notion، Linear، Asana، Atlassian، Intercom | Anthropic plugin directory |
| frontend-design | Anthropic | طراحی رابط کاربری متمایز | Anthropic plugin directory (Apache 2.0) |
| github | GitHub | سرور MCP رسمی گیت‌هاب | Anthropic plugin directory |

محتوای این پلاگین‌ها کپی نشده، چون نصب دوباره از منبع نسخهٔ به‌روز را می‌دهد.

## اسکیل‌های داخلی Anthropic (در هر حساب هست، نصب لازم نیست)
docx، xlsx، pptx، pdf، docs، skill-creator، google-workspace، deep-research، import-memory، morning، computer-use، chrome-browser، built-in-browser، android-widget-builder، iphone-widget-builder، و اسکیل‌های مخصوص Claude Duet (aibo-skills).

## ابزارهای بیرونی که کارها به آن‌ها تکیه دارند
- Remotion و Whisper (large-v3، فارسی): راه‌اندازی در اسکیل `motion-setup`.
- Blender با `pip install bpy`، Three.js، GSAP، ffmpeg.
- Sculta: github.com/wrong-nebula/sculta (برای پایهٔ سه‌بعدی ساده).
- Z-Anatomy و Objaverse برای مدل‌های آزاد (memory/account/areas.md).
- ElevenLabs برای صدای فارسی (شناسهٔ صداها در memory/channels/main-channel.md).
