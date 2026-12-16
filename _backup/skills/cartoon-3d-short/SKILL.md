---
name: "cartoon-3d-short"
description: "Make a ~55-70 s vertical cartoon story short: flat 2D ink-outlined characters in a colourful painted 3D world, rendered with three.js inside Remotion, with narration, synthesized SFX and music. Use when the user says use the cartoon short skill."
---

# Cartoon 3D story short (three.js + Remotion)

Source repo: https://github.com/mromidev/claude-animated-shorts — clone it into the workspace at the start (`git clone --depth=1 https://github.com/mromidev/claude-animated-shorts ~/cas`) for references/ and templates/scripts/. Note: the repo currently does NOT contain templates/bridge/ or templates/audio/ that the original pipeline copies from; build those files (lights.ts, shade.ts, build.ts, paint.ts, world.ts, toon.ts, cast.ts, cardshade.ts, ink.ts, lensblur.ts, grade.ts, story.ts) from scratch following the values below.

The reference frames in references/ are style-study material only: never publish or send them, never copy their scripts, characters or shots. Story, characters and voice are always original.

For this user: narration and on-screen text may be Persian (Vazirmatn, RTL, word-by-word); use the motion-setup skill for Remotion/Whisper setup and narration transcription. Final hold at least 1 s; no linear easing.

## Pipeline
1. **Topic and facts.** One surprising true story with a visual physical cause and effect, plus an everyday analogy. Write facts with sources at the top of SCRIPT.md.
2. **Script** (~55-70 s). Beats: Hook (absurd fact in one line) → Setting (year, place, pride) → Action (3-4 escalating beats) → Snap → Deadpan double line ("Luckily… / Unluckily…") → Explanation via everyday analogy → Consequence → Callback twist. Never narrate what the viewer already sees.
3. **Voice.** voice.wav + word timings words.json (Whisper word timestamps). Hand-fix timings; everything is timed to words.
4. **Shot plan** in story.ts: SHOTS (id, frames, light day/golden, crowd mode), XFADE at place/time changes, FLASH_AT after hook, CAMS per-shot keys {f, dur?, cut?, s: f => {pos, look, fov, roll}}, KICKS impact shakes, DOF/dofAt lens blur per beat, FOREGROUND props. Every visual reaction lands 0-3 frames before its word.
5. **World.** lights.ts (LIGHTS + LOOK palette), shade.ts (two-tone shading), build.ts (town, houses, Kenney CC0 props recoloured, sight-line culling), paint.ts (Canvas2D painted textures), world.ts (sky shader, fog = horizon colour, river, sun frozen per shot, camera-relative).
6. **Characters.** toon.ts (Canvas2D Pen API, 600x1000 canvas, soles at y=975, bean heads, stick limbs, plum variable-width outline, face library), cast.ts (camera-facing billboards on NOINK layer, crowds, blinks, walk cycles), cardshade.ts (cards lit by scene light).
7. **Post.** Composer: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4). Pixel params scale with output height / 1920.
8. **Sound.** Event table → synthesized SFX + original score ducked under voice → mix.wav 48 kHz exact length. Mix: music +3 dB, SFX −6 dB, voice unchanged. Lock picture timing before sound.
9. **Look checks.** Render stills (`node ~/cas/templates/scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`), side-by-sides vs reference frames (`python ~/cas/templates/scripts/sbs_sheet.py out.jpg --ours ... --ref ...`), have a fresh verifier agent score and list fixes.
10. **Final render.** `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333 --browser-executable=/usr/bin/google-chrome` (1440x2560). Mux audio with `-map 0:v:0 -map 1:a:0`. QA: `python ~/cas/templates/scripts/short_qa.py final.mp4 out/<name>/qa shots.json` (black/white/frozen/pop frames, loudness).
11. **Deliver** with SendUserFile.

## Look values
- **Light day:** sun az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint only in shade), sky #3e7fd2 → horizon #b8d0ec, fog = horizon 25→300 m, sat 1.08.
- **Light golden:** az 6 / el 7 backlit, key #FFB36B ×1.5, violet-blue shade (~#444380), sky #ffc47c → #8a6f8a, peach fog past 50 m, sun disc #ffcf9e + bloom.
- **Albedos:** muted brick / cream / ochre / terracotta houses with plinth, cornice, sills, chimney; heights 7 / 8.4 / 9.8 m; warm grey stone; ochre wood with near-black seams. Never lemon, never lavender lit faces.
- **Ink:** #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases from 35°, depth jumps from 1 %; character cards on NOINK with their own plum ink #241726. Ink is its own pass before blur.
- **Lens:** blur px at 1080: close-ups 12-16, medium 10-12, wides/aerials 0. Focus on front-row eyes.
- **Bloom:** threshold 1.0, intensity .5, radius .6. No film grain.
- **Characters:** bean head h/w .94, eyes .26 W apart, no blush, ~3.5 head-heights, legs 1.4 HH, limbs .055 head width, ink-dot hands, walk bob 3-7 %, lean 1-7°, planted feet, blinks every 0.5-2.3 s lasting 4 f, contact shadow under feet, golden rim inner only.
- **Camera:** hard cuts on big jumps, otherwise smootherstep glides 18-40 f; every hold creeps 0.15-0.35 %/f (0.6 %/f on punch words), no static hold ≥4 f; impact kicks flip sign every frame, decay over 7 f; rolls 4-5°; foreground props in ~1/3 of shots.

## Gotchas
- Kenney nature-kit materials are teal: recolour by material name.
- Cameras inside houses: cull anything blocking a camera ray.
- Render temp bundles fill disk (each copies public/): clean remotion-webpack-bundle-* temp folders after a project.
- Remotion writes a silent audio track: mux with -map.
- Stills at --scale 0.5 still render a 1080x1920 buffer (R3F clamps dpr ≥ 1).

## Readability traps
- A swing with one rope reads as a hanging: two ropes, wide plank, A-frames.
- Props closer than ~2 m to the lens become blobs; re-check when cameras move.
- Foreground props cut by the frame must be recognisable or removed.
- Use period-correct flags.
- Painted signs need an unlit material to stay readable.
- Railings at chest height: raise the lens so rails cross legs, not torsos.
- Flat holds read as freezes: every hold needs a creeping push-in.