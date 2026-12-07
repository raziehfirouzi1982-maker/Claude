import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, interpolate, random, useCurrentFrame} from 'remotion';
import {BEAT, C, E, FONT, LOGO, clamp, fontFaces, jitter, pop, posterize, tween} from './theme';
import {GrainOverlay, PaperBackground} from './components/Paper';
import {Beat1Industries} from './beats/Beat1Industries';
import {Beat2Ecosystem} from './beats/Beat2Ecosystem';
import {SepinaLogo} from './components/SepinaLogo';

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    Promise.all([
      document.fonts.load(`900 100px ${FONT}`),
      document.fonts.load(`800 100px ${FONT}`),
      document.fonts.load(`500 100px ${FONT}`),
    ]).then(() => continueRender(handle));
  }, [handle]);
};

/** camera shake impulses (decaying, re-rolled per held frame) */
const shake = (pf: number, hits: number[], amp = 18) => {
  let x = 0;
  let y = 0;
  for (const h of hits) {
    const d = pf - h;
    if (d < 0 || d > 9) continue;
    const k = Math.pow(1 - d / 9, 2) * amp;
    x += (random(`sx${pf}`) - 0.5) * 2 * k;
    y += (random(`sy${pf}`) - 0.5) * 2 * k;
  }
  return {x, y};
};

const Corner: React.FC<{pf: number}> = ({pf}) => {
  const j = jitter('corner', pf, 1, 0);
  const s: React.CSSProperties = {position: 'absolute', fontFamily: FONT, fontWeight: 800, fontSize: 22, color: C.cobalt, letterSpacing: 0.5};
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translate(${j.x}px,${j.y}px)`}}>
      <div dir="rtl" style={{...s, top: 46, right: 64}}>گروه سپینا</div>
      <div dir="rtl" style={{...s, top: 46, left: 64, color: C.crimson}}>۰۰ · اینترو</div>
      <div dir="rtl" style={{...s, bottom: 46, right: 64, fontWeight: 500}}>۳۰ سال همراهی</div>
      <div style={{...s, bottom: 46, left: 64, fontWeight: 500, direction: 'ltr'}}>SEPINA GROUP</div>
    </div>
  );
};

export const Scene00_Intro: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const pf = posterize(frame); // whole scene on ~12fps stop-motion

  // ── Beat 1 camera: punch-in start, slow parallax pan, whip-out ──
  const punch1 = pop(pf, 0, {damping: 13, stiffness: 120, mass: 1});
  const cam1X = tween(pf, [0, 72], [150, -150], E.inOut);
  const cam1Y = tween(pf, [0, 72], [40, -30], E.inOut);
  const whipOut = tween(pf, [68, 77], [0, 1], E.in);

  // ── Beat 2 camera: whip-in, zoom punch, push, mini punch on placard ──
  const whipIn = tween(pf, [70, 80], [0, 1], E.outExpo);
  const punch2 = pop(pf, 78, {damping: 10, stiffness: 150, mass: 0.9});
  const punch3 = pop(pf, BEAT.b2[0] + 38, {damping: 8, stiffness: 220, mass: 0.6});
  const cam2X = tween(pf, [74, 150], [-110, 110], E.inOut);
  const cam2Y = tween(pf, [74, 150], [-20, 30], E.inOut);
  const push2 = tween(pf, [80, 146], [1, 1.08], E.inOut);

  // ── Implode (anticipation → suck to centre) ──
  const antic = tween(pf, [BEAT.implode, BEAT.implode + 3], [0, 1], E.outQuint);
  const suck = tween(pf, [BEAT.implode + 3, BEAT.implode + 12], [0, 1], E.inOut);

  const whipBlur = interpolate(pf, [68, 76, 78, 86], [0, 80, 80, 0], {...clamp, easing: E.inOut});
  const sh = shake(pf, [0, 4, 22, 38, 78, 112, 156], 16);

  // ── Burst + logo ──
  const L = BEAT.logo;
  const burstRed = tween(pf, [L - 3, L + 3], [0, 1], E.outExpo);
  const burstCream = tween(pf, [L + 1, L + 8], [0, 1], E.outExpo);
  const ring = tween(pf, [L, L + 20], [0, 1], E.outQuint);
  const logoS = 0.74 * tween(pf, [L, 240], [0.95, 1.03], E.outQuint);
  const lj = jitter('logo', pf, 1.2, 0.15);
  const holdCalm = tween(pf, [L, BEAT.hold], [1, 0.55], E.inOut);

  return (
    <AbsoluteFill style={{background: C.cream, overflow: 'hidden'}}>
      <style>{fontFaces}</style>
            <PaperBackground pf={pf} />

      {/* camera rig */}
      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
        {pf < 80 && (
          <AbsoluteFill
            style={{
              transform: `translateX(${-2600 * whipOut}px) scaleX(${1 + whipBlur / 90}) scale(${1.38 - 0.38 * punch1 + whipOut * 0.1}) rotate(${(1 - punch1) * -4}deg)`,
            }}
          >
            <Beat1Industries pf={pf} camX={cam1X} camY={cam1Y} />
          </AbsoluteFill>
        )}

        {pf >= 68 && pf < L + 2 && (
          <AbsoluteFill
            style={{
              transform: `translateX(${2600 * (1 - whipIn)}px) scaleX(${1 + whipBlur / 90}) scale(${
                (1.3 - 0.3 * punch2) * push2 * (1 + (1 - punch3) * 0.05 * (pf > 112 ? 1 : 0)) * (1 + antic * 0.07) * (1 - suck * 0.97)
              }) rotate(${suck * 40 + (1 - punch2) * 3}deg)`,
            }}
          >
            <Beat2Ecosystem pf={pf} camX={cam2X} camY={cam2Y} />
          </AbsoluteFill>
        )}

        {/* burst: crimson disc → cream disc wipes the frame clean */}
        {pf >= L - 3 && (
          <AbsoluteFill>
            <div style={{position: 'absolute', left: 960, top: 540, width: 2400, height: 2400, borderRadius: '50%',
              background: C.crimson, transform: `translate(-50%,-50%) scale(${burstRed})`}} />
            <div style={{position: 'absolute', left: 960, top: 540, width: 2400, height: 2400, borderRadius: '50%',
              background: C.cream, transform: `translate(-50%,-50%) scale(${burstCream})`}} />
          </AbsoluteFill>
        )}

        {pf >= L && (
          <>
            <PaperBackground pf={pf} />
            {/* shockwave + halftone halo */}
            <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
              <circle cx={960} cy={540} r={120 + ring * 900} fill="none" stroke={C.crimson}
                strokeWidth={30 * (1 - ring)} opacity={1 - ring} />
              <circle cx={960} cy={540} r={80 + ring * 640} fill="none" stroke={C.cobalt}
                strokeWidth={10 * (1 - ring)} strokeDasharray="4 18" opacity={1 - ring} />
            </svg>
            <div
              style={{
                position: 'absolute',
                left: 960 + lj.x,
                top: 540 + lj.y,
                width: LOGO.canvasW,
                height: LOGO.canvasH,
                transformOrigin: '0 0',
                transform: `scale(${logoS}) rotate(${lj.r}deg) translate(${-LOGO.bboxCenter.x}px, ${-LOGO.bboxCenter.y}px)`,
              }}
            >
              <SepinaLogo t={pf - L} />
            </div>
          </>
        )}
      </AbsoluteFill>

      <Corner pf={pf} />
      <GrainOverlay pf={pf} vignette={holdCalm} />
    </AbsoluteFill>
  );
};
