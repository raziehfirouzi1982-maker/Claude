import React, {useEffect, useState} from 'react';
import {AbsoluteFill, continueRender, delayRender, random, useCurrentFrame} from 'remotion';
import {C, E, FINALE, FONT, LOGO, SECTIONS, TransitionKind, fontFaces, jitter, pop, posterize, tween} from './theme';
import {GrainOverlay, PaperBackground} from './components/Paper';
import {SepinaLogo} from './components/SepinaLogo';
import {S1Heavy} from './sections/S1Heavy';
import {S2Logistics} from './sections/S2Logistics';
import {S3Data} from './sections/S3Data';
import {S4Clients} from './sections/S4Clients';
import {S5Tech} from './sections/S5Tech';
import {SectionProps} from './sections/types';

const SECTION_COMPONENTS: React.FC<SectionProps>[] = [S1Heavy, S2Logistics, S3Data, S4Clients, S5Tech];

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
const shake = (pf: number, hits: number[], amp = 16) => {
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

const FA_NUM = ['۰۱', '۰۲', '۰۳', '۰۴', '۰۵', '۰۶'];

const Corner: React.FC<{pf: number}> = ({pf}) => {
  const j = jitter('corner', pf, 1, 0);
  const idx = pf >= FINALE.logo - 2 ? 5 : SECTIONS.findIndex((s) => pf < s.to);
  const start = idx === 5 ? FINALE.logo - 2 : SECTIONS[Math.max(0, idx)].from;
  const title = idx === 5 ? 'سپینا' : SECTIONS[Math.max(0, idx)].title;
  const tp = pop(pf, start, {damping: 9, stiffness: 260, mass: 0.6});
  const s: React.CSSProperties = {position: 'absolute', fontFamily: FONT, fontWeight: 800, fontSize: 22, color: C.cobalt, letterSpacing: 0.5,
    background: C.cream, padding: '4px 14px', border: `2px solid ${C.cobalt}`, boxShadow: `4px 4px 0 ${C.navy}55`};
  return (
    <div style={{position: 'absolute', inset: 0, transform: `translate(${j.x}px,${j.y}px)`}}>
      <div dir="rtl" style={{...s, top: 40, right: 60}}>گروه سپینا</div>
      <div dir="rtl" style={{...s, top: 40, left: 60, color: C.crimson, borderColor: C.crimson, transformOrigin: 'left center', transform: `scale(${0.6 + 0.4 * tp})`, opacity: Math.min(1, tp * 1.5)}}>
        {FA_NUM[Math.max(0, idx)]} · {title}
      </div>
      <div dir="rtl" style={{...s, bottom: 40, right: 60, fontWeight: 500}}>۳۰ سال همراهی</div>
      <div style={{...s, bottom: 40, left: 60, fontWeight: 500, direction: 'ltr'}}>SEPINA GROUP</div>
    </div>
  );
};

/** In/out transform for a section given the transitions on either side. */
const sectionTransform = (pf: number, from: number, to: number, inK: TransitionKind, outK: TransitionKind) => {
  let tx = 0;
  let ty = 0;
  let sx = 1;
  let sy = 1;
  let s = 1;
  let rot = 0;
  let opacity = 1;
  // IN
  if (inK === 'whipX' || inK === 'whipY') {
    const p = tween(pf, [from - 3, from + 6], [0, 1], E.outExpo);
    if (inK === 'whipX') { tx += 2300 * (1 - p); sx += 0.7 * (1 - p); } else { ty += 1400 * (1 - p); sy += 0.7 * (1 - p); }
  } else if (inK === 'zoom') {
    s *= 1.5 - 0.5 * pop(pf, from, {damping: 10, stiffness: 170, mass: 0.8});
    rot += (1 - pop(pf, from, {damping: 10, stiffness: 170, mass: 0.8})) * -4;
  } else if (inK === 'cut') {
    const p = pop(pf, from, {damping: 8, stiffness: 300, mass: 0.6});
    s *= 1.12 - 0.12 * p;
    rot += (1 - p) * 3;
  }
  // OUT
  if (outK === 'whipX' || outK === 'whipY') {
    const q = tween(pf, [to - 5, to + 3], [0, 1], E.in);
    if (outK === 'whipX') { tx -= 2300 * q; sx += 0.7 * q; } else { ty -= 1400 * q; sy += 0.7 * q; }
  } else if (outK === 'zoom') {
    const q = tween(pf, [to - 6, to + 1], [0, 1], E.in);
    s *= 1 + 2.2 * q;
    rot += q * 8;
    opacity = 1 - Math.max(0, q - 0.6) * 2.5;
  }
  return {transform: `translate(${tx}px, ${ty}px) scale(${s * sx}, ${s * sy}) rotate(${rot}deg)`, opacity};
};

export const Scene00_Intro: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const pf = posterize(frame); // whole scene on ~12fps stop-motion

  const L = FINALE.logo;
  const hits = [0, 6, 60, 68, 120, 138, 180, 184, 204, 224, 246, 250, L];
  const sh = shake(pf, hits, 16);

  // finale: anticipation → suck to centre
  const antic = tween(pf, [FINALE.implode, FINALE.implode + 3], [0, 1], E.outQuint);
  const suck = tween(pf, [FINALE.implode + 3, FINALE.implode + 12], [0, 1], E.inOut);
  const burstRed = tween(pf, [L - 4, L + 2], [0, 1], E.outExpo);
  const burstCream = tween(pf, [L - 1, L + 6], [0, 1], E.outExpo);
  const ring = tween(pf, [L, L + 20], [0, 1], E.outQuint);
  const logoS = 0.74 * tween(pf, [L, 390], [0.95, 1.03], E.outQuint);
  const lj = jitter('logo', pf, 1.2, 0.15);
  const holdCalm = tween(pf, [L, FINALE.hold], [1, 0.55], E.inOut);

  // paper-rip flash on the hard cut into section 4→5
  const cutAt = SECTIONS[4].from;
  const rip = tween(pf, [cutAt - 1, cutAt + 5], [0, 1], E.in);

  return (
    <AbsoluteFill style={{background: C.cream, overflow: 'hidden'}}>
      <style>{fontFaces}</style>
      <PaperBackground pf={pf} />

      <AbsoluteFill style={{transform: `translate(${sh.x}px, ${sh.y}px)`}}>
        {SECTIONS.map((sec, i) => {
          const inK: TransitionKind = i > 0 ? SECTIONS[i - 1].out : 'none';
          const outK: TransitionKind = sec.out;
          const pre = inK === 'whipX' || inK === 'whipY' ? 3 : 0;
          const post = outK === 'whipX' || outK === 'whipY' ? 3 : outK === 'zoom' ? 1 : 0;
          const end = i === 4 ? L + 1 : sec.to + post;
          if (pf < sec.from - pre || pf >= end) return null;
          const C2 = SECTION_COMPONENTS[i];
          const tr = sectionTransform(pf, sec.from, sec.to, inK, outK);
          const fin =
            i === 4 ? ` scale(${(1 + antic * 0.07) * (1 - suck * 0.97)}) rotate(${suck * 40}deg)` : '';
          return (
            <AbsoluteFill key={sec.id} style={{transform: tr.transform + fin, opacity: tr.opacity}}>
              <C2 pf={pf} from={sec.from} to={sec.to} />
            </AbsoluteFill>
          );
        })}

        {/* paper rip across the hard cut */}
        {rip > 0 && rip < 1 && (
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
            <polygon
              transform={`translate(${2200 - rip * 4400},0)`}
              points="0,0 520,0 470,120 540,260 460,400 530,560 450,720 520,880 470,1080 0,1080 60,900 -10,720 70,540 0,360 60,180"
              fill={C.cream} stroke={C.navy} strokeWidth={4} />
          </svg>
        )}

        {/* burst: crimson disc → cream disc wipes the frame clean */}
        {pf >= L - 4 && (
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
            <svg width={1920} height={1080} style={{position: 'absolute', inset: 0}}>
              <circle cx={960} cy={540} r={120 + ring * 900} fill="none" stroke={C.crimson} strokeWidth={30 * (1 - ring)} opacity={1 - ring} />
              <circle cx={960} cy={540} r={80 + ring * 640} fill="none" stroke={C.cobalt} strokeWidth={10 * (1 - ring)} strokeDasharray="4 18" opacity={1 - ring} />
            </svg>
            <div
              style={{
                position: 'absolute', left: 960 + lj.x, top: 540 + lj.y, width: LOGO.canvasW, height: LOGO.canvasH, transformOrigin: '0 0',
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
