import React from 'react';
import {AbsoluteFill} from 'remotion';
import {C, H, W} from '../theme';

/** Cream paper with halftone dot field (denser toward the edges). */
export const PaperBackground: React.FC<{pf: number}> = ({pf}) => (
  <AbsoluteFill style={{background: C.cream}}>
    <svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
      <defs>
        <pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <circle cx="7" cy="7" r="2.6" fill={C.cobalt} />
        </pattern>
        <radialGradient id="htMask" cx="50%" cy="48%" r="75%">
          <stop offset="0.35" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id="m">
          <rect width={W} height={H} fill="url(#htMask)" />
        </mask>
        <filter id="fibers">
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.08" numOctaves={3} seed={7} />
          <feColorMatrix type="matrix" values="0 0 0 0 0.55  0 0 0 0 0.45  0 0 0 0 0.3  0 0 0 0.22 0" />
        </filter>
      </defs>
      <rect width={W} height={H} filter="url(#fibers)" />
      <rect width={W} height={H} fill="url(#ht)" mask="url(#m)" opacity={0.16} />
    </svg>
    {/* tiny sky wash at the top, like the reference's pale sky */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(180deg, ${C.slate}33 0%, transparent 45%)`,
        opacity: 0.9 + 0.1 * Math.sin(pf),
      }}
    />
  </AbsoluteFill>
);

/** Animated film / paper grain + vignette + registration tint. Re-seeded each held frame. */
export const GrainOverlay: React.FC<{pf: number; vignette?: number}> = ({pf, vignette = 1}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.6}}>
      <filter id={`grain${pf}`}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={pf + 1} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.08  0 0 0 0 0.2  0 0 0 1.6 -0.72" />
      </filter>
      <rect width={W} height={H} filter={`url(#grain${pf})`} />
    </svg>
    {/* dust specks */}
    <svg width={W} height={H} style={{position: 'absolute', inset: 0, opacity: 0.7}}>
      <filter id={`dust${pf}`}>
        <feTurbulence type="turbulence" baseFrequency="0.02" numOctaves={1} seed={pf * 3 + 11} />
        <feColorMatrix type="matrix" values="0 0 0 0 0.12  0 0 0 0 0.1  0 0 0 0 0.25  14 0 0 0 -8.6" />
      </filter>
      <rect width={W} height={H} filter={`url(#dust${pf})`} />
    </svg>
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse 75% 70% at 50% 50%, transparent 62%, ${C.navy}99 140%)`,
        opacity: vignette,
      }}
    />
    {/* light-leak flicker on held frames */}
    <AbsoluteFill
      style={{
        background: `linear-gradient(120deg, ${C.cream}00 40%, #fff6 50%, ${C.cream}00 60%)`,
        opacity: (Math.sin(pf * 1.7) + 1) * 0.06,
        mixBlendMode: 'screen',
      }}
    />
  </AbsoluteFill>
);
