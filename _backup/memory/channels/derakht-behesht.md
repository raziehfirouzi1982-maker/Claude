# حافظهٔ چنل «درخت بهشت» — under روایت انسان, repo revayat-ensan/projects/derakht-behesht/ (merged to main)

کپی MEMORY.md آن چنل در ۱۶ دسامبر ۲۰۲۶.

- 2026-12-13: User sent final 01.mp4 (720x1280, 24fps, 38.5s). Asks: review audio+text; motion title; end with روایت انسان wordmark WITHOUT round badge.
- Review: transcript + word timings in repo. Audio −21 LUFS (needs ~−14), verse 1 ~5 dB quiet, sibilance; Whisper heard «زبان‌ناپذیر» (not زوال‌ناپذیر) at 25.3s, flagged.
- Hanging-words-on-branches version rejected. Chosen concept «دو دنیای جدا» (frame splits warm/red at «اما» 12.3s, rejoins 29.6s). Renderer motion/scripts/render3.py.
- v2 delivered with exact word sync (wav2vec2 CTC forced alignment, repo transcript/words-forced-aligned.json) + stabilised source jumps (zoom 1.035): derakht-behesht-do-donya-v2.mp4. Merged to main (merge e9088bd).
- Lesson: for word sync always use forced alignment, not raw Whisper word times.
