---
name: "gsap-core"
description: "Use when writing GSAP animation: tweens, easing, stagger, timelines, ScrollTrigger, SVG/DOM animation, responsive or reduced-motion animation, in vanilla JS or React."
---

# GSAP Core

Adapted from the official greensock/gsap-skills (gsap-core). GSAP 3 is free including all plugins; load from https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js (plugins: .../dist/ScrollTrigger.min.js, SplitText.min.js, etc.) and register with gsap.registerPlugin(...).

## Core methods
- gsap.to(targets, vars) — current → vars (most common).
- gsap.from(targets, vars) — vars → current (entrances).
- gsap.fromTo(targets, fromVars, toVars) — explicit both ends.
- gsap.set(targets, vars) — instant.
- Property names in camelCase (backgroundColor, not background-color).

## Common vars
duration, delay, ease, stagger (number or {each, from:"center", grid}), repeat, yoyo, overwrite:"auto", onStart/onUpdate/onComplete, immediateRender.

## Transforms & fades
- Prefer GSAP aliases: x, y, xPercent, yPercent, scale, scaleX, rotation, rotationX, skewX, transformOrigin.
- Use autoAlpha (opacity + visibility) for fades.
- Animate transforms instead of width/height/top/left.
- On SVG, don't combine svgOrigin and transformOrigin on the same element.

## Easing
- Built-ins: power1-4 (.in/.out/.inOut), expo, circ, back.out(1.7), elastic.out(1,0.3), sine, steps(n).
- Entrances: power3.out / expo.out. Exits: power2.in. Moves: power2.inOut.
- CustomEase for signature curves.

## Timelines (preferred over chained delays)
```js
const tl = gsap.timeline({ defaults: { ease: "power3.out", duration: 0.6 }, paused: true });
tl.from(".title span", { yPercent: 100, stagger: 0.05 })
  .from(".sub", { autoAlpha: 0, y: 20 }, "-=0.3")
  .addLabel("hit")
  .to(".logo", { scale: 1, ease: "back.out(1.7)" }, "hit");
```
Position parameter: absolute (1.2), relative ("+=0.2", "-=0.3"), label ("hit"), "<" start of previous, ">" end of previous.

## Rules
- Multiple from()/fromTo() on the same property: set immediateRender:false on the later ones.
- Store tweens/timelines to control them: play, pause, reverse, seek, progress, kill.
- Responsive + accessibility: gsap.matchMedia() with breakpoints and "(prefers-reduced-motion: reduce)".
- ScrollTrigger: { trigger, start:"top 80%", end, scrub:true, pin:true }; call ScrollTrigger.refresh() after layout changes.
- React: use useGSAP from @gsap/react (or gsap.context in useLayoutEffect) and revert on unmount.
- Utilities: gsap.utils.toArray, clamp, mapRange, interpolate, random, snap, wrap.