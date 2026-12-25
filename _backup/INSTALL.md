# نصب اسکیل‌ها و پلاگین‌ها در حساب یا ابزار دیگر

## ۱. claude.ai (وب، دسکتاپ، موبایل، Claude Duet)
1. در claude.ai بروید به **Settings ← Capabilities** و **Code execution and file creation** را روشن کنید (اسکیل‌ها بدون آن کار نمی‌کنند).
2. در همان صفحه، بخش **Skills**، دکمهٔ **Upload skill** را بزنید.
3. از پوشهٔ `_backup/skills-zip/` هر فایل zip را یکی‌یکی آپلود کنید (۲۸ فایل) و هر اسکیل را روشن کنید.
   - zip را از گیت‌هاب دانلود کنید: روی فایل بزنید، بعد **Download raw file**. یا کل ریپو را با **Code ← Download ZIP** بگیرید.
   - هر zip یک پوشه با نام اسکیل دارد و SKILL.md داخل آن است؛ همان شکلی که claude.ai می‌خواهد.
4. اگر نام منو در نسخهٔ شما فرق دارد، دنبال بخش Skills یا Capabilities در Settings بگردید.

## ۲. Claude Code (ترمینال، روی کامپیوتر خودتان)
```bash
git clone https://github.com/raziehfirouzi1982-maker/claude.git
cd claude
bash _backup/install-skills.sh
```
اسکریپت همهٔ اسکیل‌ها را در `~/.claude/skills/` کپی می‌کند. برای یک پروژهٔ خاص می‌شود به‌جای آن در `.claude/skills/` همان پروژه گذاشت. Claude Code در این ریپو `CLAUDE.md` ریشه را هم خودکار می‌خواند.

## ۳. Codex (OpenAI)
- همان اسکریپت بالا اسکیل‌ها را در `~/.agents/skills/` و `~/.codex/skills/` هم کپی می‌کند (نسخه‌های مختلف Codex یکی از این دو مسیر را می‌خوانند). Codex فایل SKILL.md با همین قالب را می‌شناسد.
- Codex فایل `AGENTS.md` ریشهٔ ریپو را خودکار می‌خواند؛ پس کافی است Codex را داخل پوشهٔ ریپو باز کنید.
- اگر نسخهٔ Codex شما اسکیل را نشناخت، بگویید: «قبل از کار، `_backup/skills/<نام>/SKILL.md` را بخوان و طبقش عمل کن.»

## ۴. پلاگین‌های نصب‌شده
فهرست و منبع هر پلاگین در `plugins.md` است. پلاگین‌ها از دایرکتوری پلاگین‌های Anthropic دوباره نصب می‌شوند و کپی محتوایشان لازم نیست.

## ۵. حافظه
حافظه خودکار منتقل نمی‌شود. در حساب جدید:
- یک چت باز کنید و محتوای `_backup/memory/account/preferences.md` و `profile.md` را بچسبانید و بگویید «این‌ها را به خاطر بسپار». یا اسکیل داخلی **import-memory** را صدا بزنید.
- قانون‌های سبک کار را می‌شود در Settings، بخش personal preferences هم گذاشت.
- برای هر پروژه/چنل، فایل همان شرکت در `_backup/projects/` را در دستورالعمل (Instructions) پروژه بچسبانید.

## ۶. اتصال‌ها (connectorها)
در حساب جدید دوباره وصل کنید: GitHub (و دسترسی به همین ریپو)، Google Drive، Gmail، ElevenLabs، Canva. هیچ رمز یا کلیدی در این ریپو نیست و نباید باشد.
