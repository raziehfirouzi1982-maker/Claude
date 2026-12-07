import React from 'react';
import {C, FONT, jitter, pop} from '../theme';

export type Word = {t: string; color?: string; bg?: string};

type Props = {
  words: Word[];
  x: number;
  y: number;
  pf: number;
  at: number;
  seed: string;
  size: number;
  rot?: number;
  bg: string;
  fg: string;
  border: string;
  stick?: boolean;
  stagger?: number;
  exitAt?: number; // optional fast exit
};

/**
 * Protest-sign style placard (like the reference): pasted paper card that SLAMS in
 * (anticipation → overshoot → settle) then reveals its Persian words one by one, RTL.
 */
export const Placard: React.FC<Props> = ({
  words, x, y, pf, at, seed, size, rot = 0, bg, fg, border, stick, stagger = 3, exitAt,
}) => {
  if (pf < at - 2) return null;
  // anticipation: a tiny shrink 2 frames before the slam
  const anticip = pf < at ? 0.0 : 1;
  const p = pop(pf, at, {damping: 9, stiffness: 230, mass: 0.7});
  const j = jitter(seed, pf, 2.2, 0.5);
  const exit = exitAt !== undefined ? Math.min(1, Math.max(0, (pf - exitAt) / 6)) : 0;
  const exitEase = exit * exit * exit;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: `translate(-50%,-50%) translate(${j.x}px, ${j.y - exitEase * 900}px) rotate(${
          rot + j.r + (1 - p) * 22 - exitEase * 18
        }deg) scale(${anticip * (0.35 + 0.65 * p)})`,
        opacity: anticip * (1 - exit),
      }}
    >
      {stick && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '88%',
            width: size * 0.16,
            height: size * 3.4,
            transform: 'translateX(-50%)',
            background: `repeating-linear-gradient(90deg, ${C.slate}, ${C.slate} 6px, #7d90a8 6px, #7d90a8 9px)`,
            boxShadow: `6px 8px 0 ${C.navy}55`,
            zIndex: -1,
          }}
        />
      )}
      <div
        dir="rtl"
        style={{
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: size,
          lineHeight: 1.18,
          color: fg,
          background: bg,
          border: `${Math.round(size * 0.07)}px solid ${border}`,
          padding: `${size * 0.1}px ${size * 0.26}px ${size * 0.16}px`,
          boxShadow: `${size * 0.07}px ${size * 0.09}px 0 ${C.navy}`,
          display: 'flex',
          flexDirection: 'row',
          gap: size * 0.32,
          whiteSpace: 'nowrap',
          direction: 'rtl',
        }}
      >
        {words.map((w, i) => {
          const wp = pop(pf, at + 3 + i * stagger, {damping: 10, stiffness: 240, mass: 0.6});
          const vis = pf >= at + 3 + i * stagger;
          return (
            <span
              key={i}
              style={{
                display: 'inline-block',
                color: w.color ?? fg,
                background: w.bg,
                padding: w.bg ? `0 ${size * 0.12}px` : undefined,
                opacity: vis ? Math.min(1, wp * 1.6) : 0,
                filter: `blur(${Math.max(0, 1 - wp) * 8}px)`,
                transform: `translateY(${(1 - wp) * size * 0.5}px) scale(${0.55 + 0.45 * wp}) rotate(${(1 - wp) * -10}deg)`,
              }}
            >
              {w.t}
            </span>
          );
        })}
      </div>
    </div>
  );
};
