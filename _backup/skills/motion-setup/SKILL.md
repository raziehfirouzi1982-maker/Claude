---
name: "motion-setup"
description: "Set up Remotion and Whisper in a fresh session for Persian motion projects, and transcribe narration audio to text. Use at the start of any motion/video work or when narration audio is provided."
---

# Motion setup (Remotion + Whisper, Persian)

Each new session starts empty. Run setup in the background in parallel with design work; don't make the user wait.

## 1. Install (one Bash call, run_in_background)
```bash
mkdir -p ~/motion && cd ~/motion && npm init -y >/dev/null && \
npm i remotion @remotion/cli react react-dom @fontsource/vazirmatn && \
pip install --break-system-packages -q openai-whisper faster-whisper
```
Allowed domains needed (user already set them): openaipublic.azureedge.net, huggingface.co, *.huggingface.co, *.hf.co.

## 2. Remotion gotchas
- Remotion cannot download its own Chrome (remotion.media is blocked). Always pass `--browser-executable=/usr/bin/google-chrome` (or a Playwright headless_shell if Chrome is missing) to `render` and `still`.
- Fonts: don't use @remotion/google-fonts. Import `@fontsource/vazirmatn/400.css` (all subsets, otherwise Latin falls back to serif) plus `@fontsource/vazirmatn/arabic-800.css` for bold. Set `fontFamily:'Vazirmatn'`, `direction:'rtl'`.
- Animate Persian text word by word, never letter by letter. No linear easing; use Easing.bezier(.22,1,.36,1), spring with overshoot, stagger, anticipation, and a final hold of at least 1 s. Load the motion-principles skill before building.
- Render: `npx remotion render src/index.ts <Comp> out.mp4 --crf 20 --browser-executable=/usr/bin/google-chrome`. Check a few frames with `remotion still` before delivering.

## 3. Narration transcription (run in parallel with design)
The user wants narration audio transcribed accurately so they never have to paste the script.

The workspace has ~7 GB RAM: openai-whisper large-v3 gets OOM-killed. Use faster-whisper large-v3 in int8 with low-memory settings. faster-whisper's own audio decoder breaks with the installed `av` version, so decode with whisper.load_audio.

Save as ~/fw.py:
```python
import sys, whisper
from faster_whisper import WhisperModel
m = WhisperModel('large-v3', device='cpu', compute_type='int8', cpu_threads=2)
segs, _ = m.transcribe(whisper.load_audio(sys.argv[1]), language='fa', beam_size=1, vad_filter=True)
def t(s):
    h, r = divmod(s, 3600); mi, se = divmod(r, 60)
    return f"{int(h):02}:{int(mi):02}:{int(se):02},{int((se%1)*1000):03}"
txt, srt = [], []
for i, s in enumerate(segs, 1):
    txt.append(s.text.strip()); srt.append(f"{i}\n{t(s.start)} --> {t(s.end)}\n{s.text.strip()}\n")
open(sys.argv[2]+'.txt','w').write('\n'.join(txt))
open(sys.argv[2]+'.srt','w').write('\n'.join(srt))
```
Run: `cd /tmp && python3 ~/fw.py <audio> ~/out/<name>` (run from /tmp, ~2 min per minute of audio).
Fallback if it gets killed: `whisper <audio> --model large-v3-turbo --language fa --fp16 False --output_format all --output_dir ~/out` (similar quality, stable).

## 4. Clean the transcript
Whisper output still has Persian spelling errors (e.g. سنف→صنف, گذینه→گزینه, امزا→امضا, عرز→عرض, missing ی/ه‌ی). Correct spelling and punctuation by reading in context, keep the speaker's wording, and keep the SRT timings. Use the corrected text and timings to drive on-screen text and beat timing in the motion.