import React from 'react';
import {Img} from 'remotion';
import {C, jitter, pop} from '../theme';

/** Brand logo pasted on a cream card with masking tape — pops in like a sticker slap. */
export const LogoCard: React.FC<{
  src: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pf: number;
  at: number;
  seed: string;
  rot: number;
  border: string;
}> = ({src, x, y, w, h, pf, at, seed, rot, border}) => {
  if (pf < at) return null;
  const p = pop(pf, at, {damping: 8, stiffness: 260, mass: 0.6});
  const j = jitter(seed, pf, 2.5, 0.8);
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: h,
        transform: `translate(-50%,-50%) translate(${j.x}px,${j.y}px) rotate(${rot + j.r + (1 - p) * -30}deg) scale(${Math.max(0, p)})`,
        background: '#FBF5E6',
        border: `7px solid ${border}`,
        boxShadow: `10px 12px 0 ${C.navy}`,
        padding: 16,
        boxSizing: 'border-box',
      }}
    >
      <Img src={src} style={{width: '100%', height: '100%', objectFit: 'contain'}} />
      {/* masking tape */}
      <div
        style={{
          position: 'absolute',
          top: -18,
          left: '50%',
          width: w * 0.42,
          height: 30,
          transform: `translateX(-50%) rotate(${seed.length % 2 ? -6 : 5}deg)`,
          background: `${C.slate}bb`,
          mixBlendMode: 'multiply',
        }}
      />
    </div>
  );
};
