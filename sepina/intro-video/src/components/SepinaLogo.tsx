import React from 'react';
import {Img} from 'remotion';
import {A, E, LOGO, pop, tween} from '../theme';

const full: React.CSSProperties = {position: 'absolute', left: 0, top: 0, width: LOGO.canvasW, height: LOGO.canvasH};

/**
 * Layer-by-layer assembly of the 14 aligned Sepina logo layers (1600×819 canvas).
 * Order: arcs & ring spin in → 5 diagonal bars pop one by one → wordmark reveals RTL → 6 dots pop.
 * `t` = frames since assembly start (posterized).
 */
export const SepinaLogo: React.FC<{t: number}> = ({t}) => {
  const {x: px, y: py} = LOGO.emblemPivot;
  const origin = `${px}px ${py}px`;

  const spinLayer = (src: string, start: number, fromDeg: number, key: string) => {
    if (t < start) return null;
    const s = pop(t, start, {damping: 12, stiffness: 120, mass: 0.9});
    return (
      <Img
        key={key}
        src={src}
        style={{
          ...full,
          transformOrigin: origin,
          transform: `rotate(${(1 - s) * fromDeg}deg) scale(${0.4 + 0.6 * s})`,
          opacity: Math.min(1, s * 2),
        }}
      />
    );
  };

  // wordmark: clip reveal from right → left (Persian writing direction) + slide out from behind emblem
  const wStart = 18;
  const wp = tween(t, [wStart, wStart + 10], [0, 1], E.outExpo);
  const {x0, x1} = LOGO.wordmark;
  const clipLeft = x0 + (x1 - x0) * (1 - wp) - 20;

  return (
    <div style={{position: 'relative', width: LOGO.canvasW, height: LOGO.canvasH}}>
      {spinLayer(A.logo.outerArc, 0, -240, 'outer')}
      {spinLayer(A.logo.ring, 2, 300, 'ring')}
      {spinLayer(A.logo.innerArc, 4, -360, 'inner')}

      {A.logo.bars.map((src, i) => {
        const st = 8 + i * 2.5;
        if (t < st) return null;
        const b = pop(t, st, {damping: 8, stiffness: 300, mass: 0.55});
        const c = LOGO.bars[i];
        return (
          <Img
            key={src}
            src={src}
            style={{
              ...full,
              transformOrigin: `${c.cx}px ${c.cy}px`,
              transform: `translate(${(1 - b) * -90}px, ${(1 - b) * 90}px) scale(${Math.max(0, b)})`,
            }}
          />
        );
      })}

      {t >= wStart && (
        <Img
          src={A.logo.letters}
          style={{
            ...full,
            clipPath: `inset(0 0 0 ${clipLeft}px)`,
            transform: `translateX(${(1 - wp) * 140}px)`,
            filter: `blur(${(1 - wp) * 10}px)`,
          }}
        />
      )}

      {/* 6 dots: each clipped from the dots layer, popped right → left */}
      {[...LOGO.dots]
        .map((d, i) => ({d, i}))
        .sort((a, b) => b.d[0] - a.d[0])
        .map(({d, i}, order) => {
          const st = wStart + 5 + order * 1.5;
          if (t < st) return null;
          const s = pop(t, st, {damping: 7, stiffness: 320, mass: 0.5});
          const [l, tp, r, bt] = d;
          const cx = (l + r) / 2;
          const cy = (tp + bt) / 2;
          return (
            <Img
              key={i}
              src={A.logo.dots}
              style={{
                ...full,
                clipPath: `inset(${tp - 4}px ${LOGO.canvasW - r - 4}px ${LOGO.canvasH - bt - 4}px ${l - 4}px)`,
                transformOrigin: `${cx}px ${cy}px`,
                transform: `translateY(${(1 - s) * -60}px) scale(${Math.max(0, s)})`,
              }}
            />
          );
        })}
    </div>
  );
};
