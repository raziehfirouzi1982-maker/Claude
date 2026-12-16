---
name: mahamotion
description: "Produce a new part (2, 3, …) of the «مها؛ مدرسه هویت\u200Cساز ایرانی» vertical 9:16 motion video in the locked Part-1 V4 identity, from narration audio, intro/logo clips and per-scene PNG layers. Covers layer animation, compositing, Persian typography, music/SFX and the final render."
---

# mahamotion: Maha series motion pipeline (locked to Part 1 Final V4)

The user sends, per episode:
- narration audio (and usually its script);
- the intro pen-writing clip and the end logo-motion clip (with its own audio);
- per-scene folders of aligned, transparent, full-canvas PNG layers.

You deliver a rendered 1080×1920 MP4 in exactly the Part 1 look:
- cream old-paper texture, olive watercolor ink, gold eslimi, crimson accents;
- word-by-word Vazirmatn text with a soft shadow, glued to the scene plane;
- calm 2.5D camera, layer-by-layer paint-on reveal, forward-dolly or glide transitions;
- the same intro, mid logo build and clean logo ending.

Reply in Persian. Keep chat replies short.

## Files
- `scripts/setup.sh`: copies the engine to `/root/scripts`, the assets to `/root/assets`, installs deps, and extracts the clips.
- `scripts/compose.py`: the frame renderer. Episode sections are listed in `references/episode_config.md`. Run it as `compose.py <start> <end> <outdir> [step]`.
- `scripts/scenes.py`: per-scene layer timelines. The Part 1 scenes are kept as worked examples.
- `scripts/layered.py`: the 2.5D layers, reveal fields, depth of field and dolly.
- `scripts/lib.py`: palette, paper, fonts and easing. Locked.
- `scripts/audio.py`: music, SFX, ducking and mixing. Writes `/root/out/mix_raw.wav`.
- `scripts/place_text.py`: finds the empty area of each scene for each text block and writes `/root/work/textpos.json`.
- `scripts/prep_scene.py`: PNG layers → Maha palette → element space (1440×2580).
- `scripts/stills.py`, `scripts/mont.py`: stills at global times, and a contact sheet.
- `references/tokens.json`: the locked visual, type, motion, audio and render tokens.
- `references/archetypes.md`: the 6 layout archetypes and the transition rules.
- `references/episode_config.md`: exactly what to edit for a new episode.
- `references/qa_checklist.md`: the checklist to run before the final render.

## Workflow

### 0. Intake (ask once, in one message, only for what is missing)
Collect and name the files as follows:
- `/root/in/narr.mp3`: the narration.
- `/root/in/intro.mp4`: the pen-writing clip. If none is sent, reuse the Part 1 clip if the user agrees.
- `/root/in/logo_motion.mp4`: the end clip.
- `/root/in/scenes/<NN_key>/*.png`: one folder per scene, with layers in back-to-front order.

Also take the narration script text. Keep its punctuation and the scene order. If the user marks which sentence goes with which scene folder, use it. Otherwise map scenes yourself from the folder names and the content.

### 1. Setup and transcription (in parallel)
- Run `bash <skill>/scripts/setup.sh`.
- Transcribe the narration with the `motion-setup` skill (faster-whisper large-v3, fa) to get word times, even when the script is given.
- Correct the Whisper spelling against the script. The script's words and punctuation win; Whisper only supplies the times.

### 2. Prepare the layers
- Run `python3 /root/scripts/prep_scene.py /root/in/scenes/<NN_key> <key>` for each scene.
- Make a contact sheet of every scene's composite next to its reference image.
- Repair broken or partial layers from the composite, or remove them. If you remove one, also clean its leftovers in the other layers.

### 3. Plan (show the user before building)
Make one table with these columns:
- scene;
- archetype;
- narration span;
- on-screen text blocks;
- layer order with the trigger word of each layer;
- transition into the next scene.

Plan against these rules:
- every scene stays on screen at least 4 s;
- use at least 4 archetypes, never 3 identical in a row;
- alternate dolly and glide transitions;
- the intro, mid logo and end follow the V4 structure (see `tokens.json → structure_locked`).

### 4. Build
Edit only the episode sections listed in `episode_config.md`: the cams, PLATES, TRANS, BLOCKS, SCENE_ARCH, logo times and V10T in `compose.py`, the scenes in `scenes.py`, and the times in `audio.py`. Then:
1. Run `place_text.py` and read its occupancy values. Anything above 0.05 means you change the archetype, FRAME or camera, or drop the layer under the text, then run it again.
2. Run `audio.py`.

### 5. Preview (always, before the final render)
- Render about 20 s at low quality and send it:
  1. render the frames with `compose.py 0 600 /root/work/p20` (split over 3 processes);
  2. encode with `ffmpeg … -vf scale=540:960 -b:v 1200k`, adding `mix_raw.wav`.
- Wait for approval.

### 6. QA, then the final render
- Run `references/qa_checklist.md` on stills and fix every failure. Be ruthless: drop elements that hurt readability.
- Full render: run 3 processes, `compose.py <o> <N> /root/work/full 3` for o = 0, 1, 2, where N = (OFF + TOTAL) × 30. Run them with nohup and poll.
- Encode with the grade from `tokens.json → render`, at 5 Mbps.
- Run the QA sheet on the final MP4, then deliver it with SendUserFile.
- In 2–3 lines, list what changed and what was removed.

## Hard rules (identity)
- 1080×1920, 30 fps. Cream paper and grain; olive, gold and crimson only. Text is never green.
- Typography: use the `ST` styles in `compose.py` unchanged. Words appear on their narration times, with the soft shadow and the paper wash. Text sticks to the scene plane and sits at depth `Z_TEXT`.
- Safe zone for body text: y 300–1420 px, x 35–1045 px. Below y 1100, keep x > 945 clear. Element labels (`near=`) fade out before the safe edge instead of being cut.
- Keep the script's punctuation (، ؛ . and «و») in the on-screen words.
- Never draw rings, ripples, copies, blots or any other decoration over letters (`kw_fx` stays disabled).
- The body starts with the organic `ink_bloom` diffusion that turns into the first ribbon stroke, never a vector blot sprite.
- No shake, bob, swing, flicker or twinkle loops. The only motion is calm camera movement, reveals, slow parallax and rack focus.
- Transitions are forward `dolly` (`kind='3d'`) or `glide` only. Never ink-splash, plane-flip, or zoom-blur twice in a row when a glide fits.
- Show elements complete, in wide framing. Feather every cut edge. Leave no holes from removed layers.
- Audio: the voice is always on top. Music is ducked 55% and SFX 45% under the voice, with whoosh at 0.30 and shimmer at 0.08. The music hook starts on frame 0. Nothing at all plays over the logo clip except its own audio.
- Output: H.264 at 4–6 Mbps, AAC 192k, color-graded. Respect the Instagram safe zone.

## Gotchas
- Remotion isn't used here; the engine is numpy/OpenCV. About 0.3–1.5 s per frame; three processes handle an 85 s video in about 18 min.
- A `grow` layer needs its `ref` stroke and that stroke's `start`. If the ornaments grow from the wrong end, set `start=` on the grow layer.
- `place_text.py` imports `compose`, so re-run it after any change to cams, FRAME or archetypes, and delete the old `textpos.json` first.
- An empty-looking scene start usually means the camera looks where the stroke hasn't arrived yet. Start the stroke from the camera side, or bring a background layer in earlier.
