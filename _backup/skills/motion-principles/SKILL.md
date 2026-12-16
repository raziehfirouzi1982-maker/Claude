---
name: "motion-principles"
description: "Use for ANY animation, motion graphic, animated intro, kinetic text, video title, transition or animated UI: applies the 12 animation principles and the 4 S's for professional timing and easing."
---

# Motion Principles

Adapted from dylantarre/animation-principles (video-motion-graphics) and rohitg00/manim-video-generator (motion-graphics). Apply these to every motion piece, whatever the tool (HTML/CSS, GSAP, SVG, Remotion, After Effects advice).

## The 4 S's (design check before building)
- **Style**: one consistent visual language — palette (max 3-4 colors + neutrals), one or two typefaces, one easing family.
- **Surprise**: at least one unexpected, signature move per piece (a mask reveal, a morph, a camera push), not just fades.
- **Smoothness**: never linear motion for objects; every move eased; transitions overlap instead of hard cuts.
- **Simplicity**: one focal point at a time; remove anything that doesn't serve the message.

## The 12 principles, translated to motion graphics
1. **Squash & stretch** — subtle scale (e.g. scaleY 0.92 / scaleX 1.06) on impact; elastic overshoot for bouncy UI.
2. **Anticipation** — a small reverse move (5-10% of travel) before the main move.
3. **Staging** — one hero element per beat; dim/blur the rest; strong contrast on the focal point.
4. **Pose-to-pose** — define key states first, then tween between them (motion graphics is mostly pose-to-pose).
5. **Follow-through & overlap** — child elements settle after the parent stops; stagger related elements 40-120 ms.
6. **Slow in / slow out** — ease-out for entrances, ease-in for exits, ease-in-out for moves on screen.
7. **Arcs** — move along curves, not straight diagonals, for organic objects.
8. **Secondary action** — small supporting motion (glow pulse, particle drift, underline draw) that never competes with the hero.
9. **Timing** — see table below; at 30fps, 1 frame ≈ 33 ms.
10. **Exaggeration** — push key moves ~20% further than realistic, then settle.
11. **Solid drawing** — consistent depth cues: shadows, perspective, z-order.
12. **Appeal** — clean geometry, generous negative space, deliberate typographic hierarchy.

## Timing defaults
| Element | Duration | Ease |
|---|---|---|
| Micro UI (hover, toggle) | 150-250 ms | out |
| Text reveal per line | 400-700 ms, stagger 60-100 ms | power3.out / cubic-bezier(.22,1,.36,1) |
| Logo sting | 1.5-3 s total | expo.out with overshoot |
| Scene transition | 500-900 ms | power2.inOut |
| Lower third in/out | 500 ms in, hold 3-5 s, 400 ms out | out / in |
| Hold on final frame | ≥ 1 s | — |

## Craft rules
- Animate transforms and opacity only (translate, scale, rotate, opacity) for smoothness; avoid animating width/top/left.
- Use motion blur feel for fast moves (brief scaleX stretch or CSS filter blur on the fastest frames).
- Keep text readable: each text block on screen at least long enough to read it twice.
- Keep important content inside a ~5% safe margin.
- Respect prefers-reduced-motion in anything interactive.

## Quality checklist before delivering
- Is there a clear opening, a signature move, and a final hold?
- Any linear easing left on objects? Fix it.
- Do things arrive with stagger and settle with follow-through?
- Watch at real speed (not slowed): does any beat feel rushed or dead?