# حافظهٔ چنل «روایت انسان» — repo folder revayat-ensan/

کپی MEMORY.md آن چنل در ۱۶ دسامبر ۲۰۲۶.

### Origin (2026-12-11)
- Channel made from main chat to bring in the old claude.ai project «روایت انسان» (claude_proj_011Ch88HgcLRViYNgUjz2eFb). Read-only; chats stay there. No project instructions.
- Old project holds code docs under claude/<series>/ (Main.tsx, audio.py, timeline.py, README.md...) for: mokhataban (parts 1,2,6), rooz-zan, hodhod, jang-do-erade.
### Project
- Promo clips / motion for «روایت انسان» (audio course «هویت تاریخی»), site revayate-ensan.ir. Vertical 1080×1920, 30fps, Remotion + numpy audio, Whisper large-v3 fa word timing.
- Series: مخاطبان دربارهٔ دوره (3D phone chat; parts 1,2,6 done, 6 = real-voice version), آمار (part 1 2D, part 2 Three.js kits per scene), تیزر مناسبتی (روز زن, روز مادر done), هدهد سلیمان (80s), جنگ دو اراده (88s, colour version of DigiSanchaar ref), موشن ترکیبی/کاراکتر+زمین, معلمی, کلیپ با لوگو, زیرنویس اینستاگرام, Noah سکانس آب.
- Skills: mokhataban-series, amar-3d-series, occasion-gift-teaser.
### Approved specs
- Font: Kahroba (8 weights; all 8 in repo revayat-ensan/fonts/kahroba/).
- Colours: Colors.jpg = brand teal row + brown/beige row, campaign blue + red rows. Logos: teal, navy, brown round badges + cream wordmark.
- Text top, elements below, never text on elements; IG safe zone; word-by-word blur-in RTL; preview frames before final render; 4–6 Mbps; colour correction.
- Render: direct Remotion mp4 tiles/breaks → render JPEG sequence or ≤120-frame chunks, concurrency 1–2, then ffmpeg encode; 8GB SIGKILL on full render.
### Decisions (user approved 2026-12-11)
1. Palette: Colors.jpg is the reference (not brand.md palette, which is another org's; old gold F2C25B/E9B44C retired).
2. Font: Kahroba everywhere, never Vazirmatn.
3. Logo: «Group 13178» retired; use teal (end), navy (avatar), brown badges + cream wordmark.
4. Render: chunked/sequence render (concurrency ≤2, swangle if tiling), then ffmpeg concat + eq colour grade, 5M (max 6M), aac 192k, loudnorm.
5. mokhataban-series skill update proposed (parts any number, voice variant, Kahroba, new logos).
6. Kahroba full 8 weights: pull from repo when needed.
