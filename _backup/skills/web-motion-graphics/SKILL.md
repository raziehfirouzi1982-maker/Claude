---
name: "web-motion-graphics"
description: "Use when asked for a short motion graphic: kinetic typography, stat count-up, logo sting, lower third, animated headline/quote, animated chart hit or title card, built as a playable HTML/GSAP piece."
---

# Web Motion Graphics

Adapted from HeyGen's hyperframes motion-graphics skill, reworked to run in the Claude web/cloud environment without the HyperFrames CLI: output is one self-contained HTML composition driven by a single GSAP timeline. Also load the motion-principles skill.

## Scope
- One short, design-led, unnarrated piece where motion carries the message. Usually under 10 s, max ~30 s.
- Styles: kinetic typography, hero number count-up, chart hit, logo sting (from the user's own logo), lower third, animated tweet/headline/quote, simple UI or map motion.
- Longer, narrated or multi-scene video: say so and suggest a video pipeline (e.g. Remotion) instead.

## Workflow
1. **Brief**: ask at most ONE clarifying question (usually the text/message or brand colors), then build without intermediate check-ins.
2. **Shot plan** (write it briefly before code): format (16:9 1920x1080, 9:16 1080x1920, or 1:1), duration, beats with timestamps — opening, signature move, final hold (≥1 s).
3. **Compose**: a single HTML file:
   - fixed-size stage scaled to fit the viewport (CSS transform scale), dark or brand background;
   - GSAP from a CDN (https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js) — all motion on ONE master timeline, created paused;
   - controls: play/pause, restart, and a scrubber bound to timeline.progress();
   - optional ?t=<seconds> URL param to seek, useful for checking frames.
4. **Verify**: check the opening, signature move and final hold frames; fix overlaps, clipped text, linear easing, unreadable holds. Never shorten the fixed duration to hide a problem — fix the composition.
5. **Deliver**: publish as an artifact (or file if asked). If the user needs an MP4, explain how to screen-record the playing page at full size, or offer a Remotion/video pipeline.

## Recipes
- **Kinetic type**: split text into words/chars in spans; stagger y:100%→0 inside overflow-hidden masks, power4.out, 0.04 s per char; emphasize one keyword with color + scale 1.1.
- **Count-up**: tween an object {v:0} to target with snap or Math.round in onUpdate; format with toLocaleString; land with a small scale pulse + underline draw.
- **Logo sting**: shapes/strokes draw on (stroke-dashoffset), assemble with overshoot (back.out(1.7)), light sweep via a moving gradient mask, hold 1 s.
- **Lower third**: bar wipes in (scaleX from 0, transform-origin left), name then title rise in with 0.1 s stagger, hold, reverse out.
- **Headline/quote card**: card scales in from 0.94 with blur 8px→0, quote text by line, attribution last.

## Rules
- Fonts: Google Fonts link or system stack; for Persian/Arabic text use Vazirmatn and dir="rtl", and animate by word, not by character (keeps letters joined).
- Transforms + opacity only; will-change sparingly.
- Respect a 5% safe margin; text never smaller than ~3% of stage height.