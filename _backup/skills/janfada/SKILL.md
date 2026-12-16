---
name: "janfada"
description: "Use for «جانفدا» edits: user sends a speech/talk clip for a pro TV edit with Peyda font, brand palette, kinetic Persian captions, split-screen graphics and cinematic SFX. Each new clip must beat the last."
---

# جانفدا — تدوین تلویزیونی سخنرانی (Persian TV speech edit)

Reference: clip 1 (۸۴ ثانیه سخنرانی پشت تریبون) → «TV_Edit_v2». Every new clip must be **better than the previous one**: before delivering, compare against the lessons log at the bottom and add at least one genuine improvement. Reply to the user in Persian.

## 0. Inputs & ground rules
- Input: one speech clip (usually 16:9 1080p, may have baked-in letterbox) + the user's **Peyda** fonts (Thin / Medium / ExtraBold / Black). Fonts persist only inside the same conversation's workspace (check `~/motion/public/Peyda-*.ttf` first); in a new conversation ask for them — never substitute another font. Every text element uses `fontFamily: 'Peyda'`.
- Per clip, build a separate composition (`src2/`, `src3/`… with its own `data.json`, id `Edit2`…) reusing the shared framework; keep earlier clips renderable.
- Music only if the user wants it (clip 3 was «music off»: voice + SFX only, no temp bed, no music prompt).
- Memory is ~7 GB: never run Whisper large-v3 in parallel with another model (OOM kills both silently). On long clips transcribe in ~25 s chunks with `condition_on_previous_text=False`.
- Long renders: render in frame-range segments of ~900 frames, each in its own foreground call (`--frames=a-b`, last frame = duration−1), then join with the concat demuxer inside the 2-pass encode — survives interruptions. Delete raw renders/segments you made afterwards (disk fills up).
- Output: **16:9 1920×1080, 25 fps** (TV — this overrides the general vertical-video preference), H.264 High 4.1, 2-pass ~5.8 Mbps (maxrate 6M), AAC 256k 48 kHz, BT.709 tags, loudness **−23 LUFS, TP ≤ −2**.
- Workflow is always: setup + transcription in parallel → design → **preview stills (14–16 frames, contact sheet + 4–5 full frames) + full audio preview MP3** → wait for approval → final render → QC → deliver.
- Be critical of your own work: before every preview, look at frames at full size and list problems yourself (text on face, overlaps, sync, legibility, consistency). Fix before sending.

## 1. Brand palette (70 / 20 / 10)
| role | hex | use |
|---|---|---|
| Neutral Dark | `#243447` (deep `#121B26`) | backgrounds, panels, caption gradient (70% neutrals) |
| Neutral Light | `#F8F9FA` | all body text |
| Secondary teal | `#2EC4B6` | highlighted words, lines, frames, bars (20%) |
| Primary red | `#8B1E24` (text-on-dark tint `#C4454C`) | stamp, underlines, brush bars, accents (10%) |
| Accent gold | `#E9B44C` | **only** stats/numbers and the occasion word (e.g. «عاشوراست») |
Red `#8B1E24` is unreadable on navy → put red text on a light (`#F8F9FA`) label, or use the tint.

## 2. Setup (run in background at start)
```bash
mkdir -p ~/motion && cd ~/motion && npm init -y >/dev/null && npm i remotion @remotion/cli @remotion/bundler @remotion/renderer react react-dom
pip install --break-system-packages -q openai-whisper faster-whisper stable-ts deepfilternet
pip install --break-system-packages -q "numpy>=2.1"   # deepfilternet downgrades numpy and breaks scipy
# DeepFilterNet fixes: torchaudio API + model download (raw.githubusercontent is blocked, git works)
python3 - <<'EOF'
p='/usr/local/lib/python3.13/site-packages/df/io.py'; s=open(p).read()
s=s.replace('from torchaudio.backend.common import AudioMetaData','try:\n    from torchaudio.backend.common import AudioMetaData\nexcept Exception:\n    AudioMetaData = object'); open(p,'w').write(s)
EOF
cd /tmp && git clone -q --depth 1 --filter=blob:none --sparse https://github.com/Rikorose/DeepFilterNet.git dfrepo && cd dfrepo && git sparse-checkout set models
mkdir -p ~/.cache/DeepFilterNet && cd ~/.cache/DeepFilterNet && cp /tmp/dfrepo/models/DeepFilterNet3.zip . && unzip -oq DeepFilterNet3.zip
```
Remotion: always `--browser-executable=/usr/bin/google-chrome`. Load Peyda via `FontFace` + `delayRender` (copy TTFs to `public/` as Peyda-Thin/Medium/ExtraBold/Black.ttf, weights 100/500/800/900). For stills use a node script with `bundle` + `renderStill` (one bundle, many frames).

## 3. Transcript & sync (the user checks sync closely)
1. Transcribe: faster-whisper large-v3 int8, `language='fa'`, run from /tmp (see motion-setup skill).
2. Correct the text by hand **without dropping anything** — repetitions like «بزرگان ما فرمودن، ائمه‌ی ما فرمودن» are real speech, not stutters. Keep the speaker's exact words (e.g. «با» not «از», «می‌شه» not «بشه»). Flag uncertain words to the user; adopt their correction.
3. **Forced-align the corrected text** (do not use raw Whisper timings for captions — they drift up to 0.8 s):
```python
import stable_whisper
m = stable_whisper.load_faster_whisper('large-v3', device='cpu', compute_type='int8', cpu_threads=2)
r = m.align('voice16k.wav', CORRECTED_TEXT, language='fa')  # write numbers as words (سی و سه), merge back to ۳۳ after
words = [[w.start, w.end, w.word.strip()] for s in r.segments for w in s.words]
```
4. Sanity-check alignment against faster-whisper word timestamps (beam 5) at the clip end and on repeated words — stable-ts can collapse the last words onto the final frame or duplicate a start time; fix those by hand.
5. Split into phrases (3–11 words), mark highlight words with `*`. Each word appears **0.08 s before** it is spoken (rise 14 px + blur 5→0, 0.3 s ease-out). Check stream `start_time` of audio/video in the source (must be 0).

## 4. Picture: grade + relight
- Crop baked-in letterbox (`cropdetect`), then grade to an intermediate (CRF 12, `-g 12`):
  `crop=1920:800:0:140,hqdn3d=1.5:1.5:4:4,colortemperature=temperature=5700:mix=0.5,curves=master='0/0 0.12/0.06 0.3/0.25 0.5/0.53 0.75/0.83 1/0.98',eq=contrast=1.12:saturation=1.12:gamma=0.99,unsharp=5:5:0.5` — always test on 2 stills (close + wide) first.
- In the composition, inside the video layer: a **face-tracking vignette** (radial, clear r = 0.28·min(box), dark `rgba(12,18,26,.58)` at 0.85·max(box)) centred on the face, plus a **soft-light key** on the face (`rgba(255,238,222,.55)` → 0 at 0.17·video height, `mix-blend-mode: soft-light`) — faces under caps go dark otherwise. On wide shots add a top-down navy gradient (.7 → 0 at 58%) so the white screen doesn't steal focus. Store face positions per shot (fraction of source frame).
- Max total zoom ≈ 1.25 on top of the fill scale (letterboxed 800-px sources are already upscaled 1.35×). Punch-ins only on 1–2 key words.
- **Wide-only / handheld sources (clip 3):** track the face per frame and drive the camera from it. MTCNN from `facenet-pytorch` (`pip install --no-deps facenet-pytorch torchvision`; weights ship in the wheel) on every 4th frame of the top 700 px; filter (p>0.9, plausible size/area); nearest-neighbour continuity within each shot; interpolate + 0.5 s moving average per shot (never across cuts). CSRT trackers drifted; OpenCV 5 has no Haar data. Place the face by screen target: `left = Xs·iw − faceX·vw` (clamped). Build a **virtual multicam** from one shot: wide (z 1.0) and tracked tight (z ≈1.55) alternating at phrase boundaries with push transitions; box framing z ≈2.0 with the face at (0.60, 0.36). Crop a black side band (cropdetect) in the intermediate and use the real active size (e.g. 1740×1080) as SW/SH.

## 5. Layout system (the core of the look)
**Rule #1: no text ever covers the speaker's face.**
**Rule #2 (zero-jump motion — the user reviews frame by frame):**
- Every word of a line/phrase is in the DOM from the first frame of its sequence (inline-block); reveal only with opacity + translateY ≤10 px + blur ≤5 px. Nothing moves after it has appeared.
- In Rise/Slam/Word components, spread the style first and then set opacity as animated × style opacity — a static `opacity` in a style must never override the animation (this bug made words show early and blurred, read as «jumps»).
- Entrance scale ≤ 1.15 with ease-out (no back/overshoot); box moves with `bezier(.22,1,.36,1)`.
- Every element exits with a 0.25–0.35 s fade (8–12 frames) — no hard disappear, no dead/empty frames. Hook→title is a direct cross-fade (never a dip to navy); title words start only after the hook video has faded, so no title text lands on the face.
- The teal frame is the **border of the video container itself** (`box-sizing: border-box`, `overflow: hidden`, border width animated 0→3 px with the box) — never a separate, lagging outline element.
- No letterbox bars anywhere; the video always covers its container and is on screen from frame 0 with a 12-frame fade-in.
- Prefer one continuous box per section (morph square→circle in place) over FF↔box↔FF back-and-forth within a few seconds. If the source cuts inside a static box, soften it with a 0.3 s push + 3 px blur + small dip.
- Panel reading order top→bottom: lead-in phrase (with bar) at the top, hero items below it.
- **Full-frame (FF)** moments: centred framing, bottom captions only (Medium 52, `#F8F9FA`, highlight words ExtraBold teal, strong text-shadow, navy bottom gradient). Captions are shown **only in FF** and fade around split windows.
- **Split** moments (every graphic beat): the video shrinks into a box on the **right** (square `x1040 y150 760×760 r34`, or circle `x1060 y170 720×720`) with a teal 3 px outline offset 16 px. The speaker sits on the **right side inside the box, looking left** into the panel (look room). Choose framing per shot: `fx = faceX − 0.12·visibleWidth`, `fy = faceY + ~0.12·visibleHeight`.
- The **left panel** (x 120–930, right-aligned RTL) carries: a hero element at the top (stamp, number, list, quote, keyword) + a **speech block** at the bottom (spoken phrase word-by-word, Medium 54–70, with a 6 px teal→red vertical bar flush on the right). Never duplicate the same words in two places at once.
- Box timing: in 0.7 s (back-ease overshoot), out 0.55 s; panel content fades in at a+0.3 and **fully fades out before the box starts growing**. Put shot cuts **inside the box expansion** (cut on motion) — never a hard cut inside a static box.
- Vary shapes (square / circle) between splits; keep ~35–45% of the runtime full-frame so the speaker breathes.
- **FF accent graphics in negative space**: frame the speaker slightly right (fx ≈ .40) and put a small hero object (e.g. a road sign ~300 px, soft spring-in + gentle float `sin(frame/15)*4px`) in the empty background at x 130–460 — graphics without a split and without touching the face.
- Find the speech's **central metaphor** and make it the episode's visual system (clip 2: road / «پیچ تاریخی» → title road curves, warning sign, perspective line-art road whose lanes widen, sway, then cross-fade into a narrow bent road). Line-art: dark asphalt fill, glowing edges, dashed teal lanes moving, top faded by a mask — never a bare triangle; overlap old/new graphic states, never swap them.
- Check every hero text width against the 810 px panel (3 Black words at 150 px overflow; use ~116).

## 6. Structure template
1. **Hook (≈5–6 s)**: strongest sentence of the speech — prefer one continuous passage over a jump cut; no letterbox; face framed at ~68% x, text block right-aligned (left ≈115, width ≈640) on a left navy gradient; first line fades out over 8 frames before the second enters. Numbers in gold, key verb on a red skewed brush bar (no glow).
2. **Title (≈3.5 s)**: order = title words (blur + scale 1.1→1, ≤4-frame stagger, fixed positions) → red underline wipe from the right → subtitle rises 10 px; background lines draw with stroke-dashoffset; fade out ≥0.3 s. Navy backdrop (radial `#314a63→#243447→#0f1720`), faint teal 8-point star lattice (opacity .06), slow dust particles; title Black 170 with the occasion word in gold, red underline wipe, Medium subtitle. Hook→title: dip to navy (no white flash).
3. **Body**: whole speech untouched, alternating FF and splits on the key beats. Typical heroes: Arabic/quote lines, «نقطه‌ی عطفی» + inflection curve, stamp «ثبت‌نام» (light label, red double border, falls from 3.2× with −22° rotation & blur, squash on impact, debris burst, camera shake), numbered list (Black 86 with ۰۱… teal numbers, previous items dim), count-up number (gold Black 250 + teal→gold progress bar), «جان بدیم» on red brush bar with pulses, ink-bloom (SVG feTurbulence + feDisplacementMap red ink) for «خون».
4. **Outro (≈3.5 s)**: video dims + blurs, teal star ornament draws, title repeats small, ≥1 s hold, fade to black.
- Transitions on FF cuts: 0.16 s push-in + 0.32 s settle, max blur 3 px, brightness dip 0.85 for ±2 frames. No white flashes, no heavy blur, no light leaks.
- Motion: no linear easing (`bezier(.22,1,.36,1)` out, `(.65,0,.35,1)` in-out, `(.34,1.56,.64,1)` back), word-by-word Persian text, stagger, follow-through. Small labels never Thin (Medium ≥ 40 px); lines ≥ 3 px (TV twitter).

## 7. Sound
- **Voice**: DeepFilterNet (`enhance(model, st, x, atten_lim_db=14)`) → `highpass=f=80,equalizer=f=170:t=q:w=0.9:g=1.8,equalizer=f=380:t=q:w=1.2:g=-2.8,equalizer=f=3300:t=q:w=1.0:g=2.2,equalizer=f=10000:t=h:w=0.7:g=1.2,deesser=i=0.35,acompressor=threshold=-21dB:ratio=3:attack=6:release=140:makeup=2.5,alimiter=limit=0.89`. Send before/after samples.
- **SFX**: only on key words/graphic beats, layered & cinematic: trailer hit (transient + 55 Hz body + sub drop 85→30 Hz + big reverb), braam (detuned saws D1/D2/A2, closing filter, sub), riser before stamp/number, reversed swell before title/ink, soft low-passed «air» for box moves, low thumps for list items. **No** cartoon whooshes, ticks, pops or glitches. Key hits at −3…−5 dB, others −12…−20 dB; SFX ducked −6 dB under voice; peak ≤ ~0.5 of voice peak.
- **Music**: the user generates it with AI. Write an English Suno/Udio prompt matched to the edit's timeline (style line + timestamped [sections] + exclusions: no vocals, no EDM, no piano arpeggios, sparse mid-range). Until it arrives, use a temp synth bed (drone + string pads Dm–Bb–Gm–A, low frame-drum pulse, Hijaz ney phrase on title/outro). When the WAV arrives: fit to timeline, duck −12 dB under voice (sidechain from voice activity, 60 ms attack / 500 ms release), remux audio only (no re-render).
- **Dramatic stop**: on the hardest line (clip 2: «کار تمومه») hit a braam and drop the music to ~8% for ~1 s, then ramp back over 0.8 s.
- Mix → `loudnorm=I=-23:TP=-2:LRA=15`; verify with `ebur128=peak=true`.

## 8. QC checklist (run every time, at full size)
- [ ] No text on face/mouth/mic in any frame (check hook, every card, every split exit).
- [ ] Panel content gone before box grows; no overlapping layers on exits.
- [ ] Every spoken word appears in captions or panel, spelled as spoken; sync ±0.1 s (forced alignment).
- [ ] Look room correct; box framing tight enough on wide shots.
- [ ] Only Peyda; no Thin below 70 px; brand palette ratios; gold only for stats/occasion.
- [ ] Transitions clean (no flash/blur that reads as a render error).
- [ ] Voice clearly on top; SFX purposeful; −23 LUFS; no black frames (`blackdetect`); 1920×1080 25 fps; ~6 Mbps.
- [ ] Honest note to the user about what is still weak.

## 9. Lessons log (grow this after every clip)
**Clip 1, v1 → v2 (user's frame-by-frame critique):** text over the face (worst error); hook words missing/too short; dropped spoken phrase «ائمه‌ی ما فرمودن»; wrong small words in captions; inconsistent Arabic diacritics → write Arabic without harakat; wide shot too small inside the square; jump cut inside a static box; circle placed on the side the speaker looks toward; quote bar misaligned; list stayed on screen while the box grew over it; flat SVG tulip looked cheap → ink bloom; flash+blur transition looked like a render bug; raw grade too flat; SFX cheap and too loud; captions not synced → forced alignment.
**Still to beat next time:** procedurally synthesized SFX have a quality ceiling (ask the user for a real SFX pack); 23.976→25 fps uses frame duplication (consider motion-interpolated conform); ~65% of runtime was split-screen — aim for more full-frame breathing room; the ink bloom is good but can be richer (layered textures).
**Clip 2 «پیچ تاریخی» (58 s → 71 s):** continuous hook sentence; road-metaphor system; music stop after the punch line; stable-ts end-of-clip collapse fixed with Whisper word times; self-caught: road read as a pyramid, CTA overflowed, sign overlapped a label, speaker leaned out of the box (keep end-of-split zoom ≤1.2).
**Clip 2 v1 → v2 (user's frame-by-frame critique):** style-opacity override bug (words visible early, read as jumps); separate outline lagged behind the box; letterbox bars; empty first frames; navy dead frame hook→title; subtitle before title; FF for 2.5–4 s between boxes felt jarring → continuous boxes with a square→circle morph; lead-in placed below its list; two road states swapped without overlap. Verified false: captions did not shift horizontally, list rows did not jump — always verify a claim with consecutive rendered frames before changing code and tell the user which claims were not reproducible. Brand palette wins over off-palette suggestions (#38bdf8 → brighter/heavier brand teal).
**Still to beat next time:** real SFX pack instead of synthesized; motion-interpolated 25 fps conform; wide shot inside a box is small when the source has no close angle; one hero moment with true depth (parallax layers); with continuous boxes the FF share drops to ~35% — compensate with FF negative-space graphics.
**Clip 3 «میدان‌دار» (132 s → 146 s, no music):** face-tracked virtual camera; data-story heroes (40 dots of which only 4 fill with «دو/سه/چهار نفر», ledger with handwriting + check, count-up «۲۴۶ شب»), title on plaza rings, final CTA in negative space. Bugs caught: highlight `*` placed before a comma rendered literally (always put `*` last); the « glyph renders oddly in Peyda (use a bar instead); final FF text overlapped the outro (end FF accents before the outro starts).
**Still to beat next time:** real SFX pack; motion-interpolated 25 fps conform; digital close-ups from wide footage are soft — test a light AI upscale/sharpen on the tracked crop; one hero moment with real depth (parallax).
**Clip 3 (میدان‌دار), v1 → v2 (user: speaker not centred in box, image jumps):**
- Source clips are often pre-edited with many hidden jump cuts. Detect them all: `select='gt(scene,0.06)'` + per-frame face jumps (>14 px while neighbours are steady). Clip 3 had 25, not 4.
- Face track: MTCNN (facenet-pytorch) on **every** frame; build the track **per shot** (reset at every cut, never smooth across a cut), nearest-neighbour continuity inside a shot (threshold grows with missed frames), interpolate gaps. Keep two tracks: tight (σ≈2 frames) for boxes, smooth (σ≈7) for the full-frame camera; blend by box progress.
- Frame mapping: the frame on screen is `floor(t·srcFps + 0.02)` where t is the real sequence time (`(frame − round(BODY·FPS))/FPS`) — using `round` or ignoring the half-frame Sequence offset puts the camera one frame off at cuts.
- Inside circles/squares the speaker sits **centred** (Xs .5, Ys .42).
- Cut treatment: big camera changes → ring-iris (frozen pre-cut frame underneath, circle opens on the face, teal ring). Small jump cuts on locked-face shots (boxes / tight) → morph-cut: frozen pre-cut frame slides + scales onto the new face position while dissolving (0.36 s). Small jump cuts on wide full-frame → punch-in settle (+6.5 % → 1.0 over 0.55 s, tiny dip). Virtual wide↔tight changes → 1 s eased dolly, never a hard switch.
- Depth («دوربری»): SegFormer `mattmdjaga/segformer_b2_clothes` (native transformers, no remote code; RMBG remote code is not allowed) → keep the component at the face, cut below the chest, PNG per frame; giant word/number behind the speaker. Place it so the head covers only its lower part and it stays fully inside the frame (e.g. «۴۰» 480 px, top = fy − 215).
- Speech blocks: the outgoing phrase must lift + fade out **before** the next phrase starts (no overlapping words). Don't show empty props (blank card, empty progress track) — bring them in on the word that uses them.
- Remotion leaves ~0.8 GB bundles in /tmp per render/still run — clean them or the disk fills.

**Clip 07 «تاب‌آوری» (76 s → 85 s, two-camera source, no music):**
- 23.976 → 25 fps by retiming, not frame duplication: intermediate with `setpts=N/25/TB -r 25` (every source frame = one output frame), voice with `atempo=1.0427083`; author all timings in source seconds and convert with `bodyFrame = t·23.976`.
- Real multicam sources (wide + close): put splits only on close shots, start box-in/box-out so the camera cut falls inside the box move; wide shots stay full-frame with the smoothed face track (σ≈14 frames, per shot) and a slow 6 % push.
- A countdown/timecode on the venue screen can show in close shots: do not use `delogo` (leaves a smear); frame it out (close FF z 1.25 top-aligned, box z 1.3).
- The skill's default curve crushed a capped face; softer grade used: `curves=master='0/0 0.12/0.095 0.3/0.3 0.5/0.56 0.75/0.84 1/0.98',eq=contrast=1.05:saturation=1.12:gamma=1.06`.
- faster-whisper `transcribe(path)` fails with the installed PyAV (`metadata_errors`): load the WAV with scipy and pass the float32 array.
- `~` is /root in this workspace (not /home/claude); Read needs /root/... paths.
- A panel's last spoken word needs ≥0.5 s on screen before the panel fades for the box-out; if a cut forces an early box-out, end the split earlier and carry the next phrase as a full-frame caption.
- Single-pass `loudnorm` flattened the SFX dynamics (LRA ≈2 LU): use two-pass/linear loudnorm next time.
**Still to beat next time:** real SFX pack; two-pass loudnorm; depth hero (segmentation) was skipped; captions over the podium on wide shots need a stronger bottom gradient.

After each new clip, propose an update to this skill with the new lessons.