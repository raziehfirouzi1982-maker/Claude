import React from 'react';
import {C, pop, spin} from '../theme';

/** Halftone-print wind turbine drawn in SVG so its rotor can genuinely spin (stop-motion steps). */
export const Turbine: React.FC<{x: number; y: number; h: number; pf: number; speed?: number; phase?: number; color?: string}> = ({
  x, y, h, pf, speed = 240, phase = 0, color = C.cobalt,
}) => {
  const r = h * 0.42;
  const rot = spin(pf, speed) + phase;
  return (
    <svg width={r * 2 + 20} height={h + r + 20} style={{position: 'absolute', left: x - r - 10, top: y - r - 10, overflow: 'visible'}}>
      <defs>
        <pattern id={`tdot${phase}`} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect width="6" height="6" fill={color} />
          <circle cx="3" cy="3" r="1.3" fill={C.cream} opacity={0.5} />
        </pattern>
      </defs>
      <g transform={`translate(${r + 10},${r + 10})`}>
        <path d={`M -${h * 0.025} 0 L ${h * 0.025} 0 L ${h * 0.045} ${h} L -${h * 0.045} ${h} Z`} fill={`url(#tdot${phase})`} />
        <g transform={`rotate(${rot})`}>
          {[0, 120, 240].map((a) => (
            <path key={a} transform={`rotate(${a})`} d={`M 0 -4 Q ${r * 0.12} ${-r * 0.5} 0 ${-r} Q ${-r * 0.06} ${-r * 0.5} -${r * 0.05} -4 Z`}
              fill={color} stroke={C.navy} strokeWidth={1.5} />
          ))}
          <circle r={h * 0.035} fill={C.crimson} stroke={C.navy} strokeWidth={2} />
        </g>
      </g>
    </svg>
  );
};

/** Megaphone sound waves: crimson arcs pulsing outward on held frames. */
export const SoundWaves: React.FC<{x: number; y: number; pf: number; dir?: 1 | -1}> = ({x, y, pf, dir = 1}) => {
  const step = Math.floor(pf / 2.5) % 3;
  return (
    <svg width={260} height={300} style={{position: 'absolute', left: dir > 0 ? x : x - 260, top: y - 150, overflow: 'visible'}}>
      {[0, 1, 2].map((i) => (
        <path key={i}
          d={dir > 0 ? `M ${30 + i * 55} 70 Q ${80 + i * 70} 150 ${30 + i * 55} 230` : `M ${230 - i * 55} 70 Q ${180 - i * 70} 150 ${230 - i * 55} 230`}
          fill="none" stroke={C.crimson} strokeWidth={14 - i * 3} strokeLinecap="round" opacity={i <= step ? 1 - i * 0.2 : 0.15} />
      ))}
    </svg>
  );
};

/** Radar rings pulsing out of a point. */
export const RadarRings: React.FC<{pf: number; x: number; y: number; size?: number; start: number}> = ({pf, x, y, size = 600, start}) => (
  <svg width={size} height={size} style={{position: 'absolute', left: x - size / 2, top: y - size / 2, overflow: 'visible'}}>
    {[0, 1, 2, 3].map((i) => {
      const ph = (((pf - start) / 18 + i / 4) % 1 + 1) % 1;
      const e = 1 - Math.pow(1 - ph, 3);
      return (
        <circle key={i} cx={size / 2} cy={size / 2} r={size * 0.07 + e * size * 0.42} fill="none" stroke={C.crimson}
          strokeWidth={14 * (1 - e) + 2} opacity={(1 - e) * 0.9} />
      );
    })}
  </svg>
);

/** Paper lane strips for vehicles. */
export const Lane: React.FC<{y: number; pf: number; at: number}> = ({y, pf, at}) => {
  const p = Math.max(0, Math.min(1, pop(pf, at, {damping: 14, stiffness: 160, mass: 0.8})));
  return (
    <div style={{position: 'absolute', left: -40, top: y, width: 2000 * p, height: 18, background: C.slate, opacity: 0.55,
      transform: `rotate(${y % 2 ? -0.6 : 0.5}deg)`,
      backgroundImage: `repeating-linear-gradient(90deg, transparent 0 60px, ${C.cream} 60px 100px)`, backgroundSize: '100% 4px', backgroundRepeat: 'no-repeat', backgroundPosition: 'center'}} />
  );
};
