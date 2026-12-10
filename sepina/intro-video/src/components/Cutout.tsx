import React from 'react';
import {Img} from 'remotion';
import {C, duoSrc, jitter, pop} from '../theme';

export type EnterFrom = 'pop' | 'up' | 'down' | 'left' | 'right' | 'drop';

export type CutoutProps = {
  src: string;
  x: number; // centre x
  y: number; // centre y
  w: number;
  pf: number; // posterized frame
  seed: string;
  at?: number; // entrance frame
  from?: EnterFrom;
  dist?: number;
  rot?: number;
  dx?: number; // extra motion offsets supplied by parent (drive, orbit…)
  dy?: number;
  extraRot?: number;
  extraScale?: number;
  duo?: 'cobalt' | 'crimson';
  blur?: number;
  opacity?: number;
  shadow?: boolean;
  flip?: boolean;
  jit?: number;
  origin?: string; // transform-origin for pivots (e.g. robotic arm base)
  z?: number;
};

/** A halftone cut-out pasted on paper: spring entrance with overshoot + stop-motion jitter. */
export const Cutout: React.FC<CutoutProps> = ({
  src, x, y, w, pf, seed, at = 0, from = 'pop', dist = 420, rot = 0,
  dx = 0, dy = 0, extraRot = 0, extraScale = 1, duo, blur = 0, opacity = 1,
  shadow = false, flip = false, jit = 3, origin, z,
}) => {
  const p = pop(pf, at, {damping: 11, stiffness: 230, mass: 0.7});
  if (pf < at) return null;
  const j = jitter(seed, pf, jit, 0.7);
  let tx = 0;
  let ty = 0;
  let s = 1;
  const q = 1 - p;
  switch (from) {
    case 'up': ty = q * dist; break;
    case 'down': ty = -q * dist; break;
    case 'left': tx = -q * dist; break;
    case 'right': tx = q * dist; break;
    case 'drop': ty = -q * dist; s = 0.7 + 0.3 * p; break;
    default: s = Math.max(0, p);
  }
  // squash on landing (follow-through)
  const squash = from === 'pop' ? 1 : 1 + Math.max(0, p - 1) * 0.6;
  const filters = [
    blur ? `blur(${blur}px)` : '',
    shadow ? `drop-shadow(8px 10px 0 ${C.navy}55)` : '',
  ].filter(Boolean).join(' ');
  return (
    <Img
      src={duo ? duoSrc(src, duo) : src}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width: w,
        height: 'auto',
        opacity,
        zIndex: z,
        transformOrigin: origin,
        filter: filters || undefined,
        transform: `translate(-50%,-50%) translate(${tx + dx + j.x}px, ${ty + dy + j.y}px) rotate(${
          rot + extraRot + j.r + q * (seed.length % 2 ? 14 : -14)
        }deg) scale(${s * extraScale * (flip ? -1 : 1)}, ${s * extraScale / squash})`,
      }}
    />
  );
};

/** Parallax layer: moves children by the camera offset × depth factor k. */
export const Layer: React.FC<{k: number; camX: number; camY: number; children: React.ReactNode; style?: React.CSSProperties}> = ({
  k, camX, camY, children, style,
}) => (
  <div style={{position: 'absolute', inset: 0, transform: `translate(${camX * k}px, ${camY * k}px)`, ...style}}>
    {children}
  </div>
);
