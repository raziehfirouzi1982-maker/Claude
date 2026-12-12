import React from 'react';
import {AbsoluteFill, Easing, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import '@fontsource/vazirmatn/300.css';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/900.css';

export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
export const outQuint = Easing.bezier(0.22, 1, 0.36, 1);
export const inOut = Easing.bezier(0.65, 0, 0.35, 1);
export const inCubic = Easing.bezier(0.55, 0, 1, 0.45);
export const backOut = Easing.bezier(0.34, 1.56, 0.64, 1);

/** current time in seconds (global, since scenes use absolute times) */
export const useSec = () => useCurrentFrame() / FPS;

/** eased 0..1 between two times (seconds) */
export const prog = (t: number, a: number, b: number, ease = outQuint) =>
  interpolate(t, [a, b], [0, 1], {...clamp, easing: ease});

export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

export const springAt = (t: number, start: number, cfg: {damping?: number; stiffness?: number; mass?: number} = {}) =>
  spring({frame: Math.round((t - start) * FPS), fps: FPS, config: {damping: 12, stiffness: 170, mass: 0.8, ...cfg}});

/** deterministic pseudo random */
export const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const FONT = 'Vazirmatn';

/** Word-by-word blur-in, RTL. words: [text, time, style?] */
export type Wd = {w: string; t: number; style?: React.CSSProperties; key?: boolean};
export const Words: React.FC<{
  words: Wd[];
  size?: number;
  color?: string;
  weight?: number;
  top?: number;
  out?: number; // exit time
  gap?: number;
  style?: React.CSSProperties;
  glow?: string;
}> = ({words, size = 64, color = '#fff', weight = 700, top = 330, out, gap = 0.28, style, glow}) => {
  const t = useSec();
  const ex = out !== undefined ? prog(t, out, out + 0.3, inCubic) : 0;
  return (
    <div
      style={{
        position: 'absolute', top, left: 80, right: 135, direction: 'rtl', display: 'flex', flexWrap: 'wrap',
        justifyContent: 'center', alignItems: 'baseline', columnGap: size * gap, rowGap: size * 0.1,
        fontFamily: FONT, fontSize: size, fontWeight: weight, color, lineHeight: 1.35,
        opacity: 1 - ex, transform: `translateY(${-30 * ex}px)`, filter: `blur(${ex * 10}px)`, ...style,
      }}
    >
      {words.map((wd, i) => {
        const p = prog(t, wd.t, wd.t + 0.38, outExpo);
        return (
          <span
            key={i}
            style={{
              display: 'inline-block', opacity: p, filter: `blur(${(1 - p) * 12}px)`,
              transform: `translateY(${(1 - p) * 26}px) scale(${0.9 + 0.1 * p})`,
              textShadow: glow ? `0 0 24px ${glow}, 0 0 60px ${glow}` : undefined,
              ...wd.style,
            }}
          >
            {wd.w}
          </span>
        );
      })}
    </div>
  );
};

/** CSS-3D extruded text: stack of copies for real depth */
export const Extruded: React.FC<{
  text: string; size: number; face: string; side: string; depth?: number; layers?: number;
  weight?: number; style?: React.CSSProperties; faceStyle?: React.CSSProperties; rx?: number; ry?: number; glow?: string; sheen?: number;
}> = ({text, size, face, side, depth = 40, layers = 16, weight = 900, style, faceStyle, rx = 0, ry = 0, glow, sheen}) => (
  <div style={{position: 'relative', transformStyle: 'preserve-3d', transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, ...style}}>
    {Array.from({length: layers}).map((_, i) => (
      <div
        key={i}
        style={{
          position: i === layers - 1 ? 'relative' : 'absolute', inset: 0, fontFamily: FONT, fontWeight: weight, fontSize: size,
          direction: 'rtl', whiteSpace: 'nowrap', lineHeight: 1.2, textAlign: 'center',
          transform: `translateZ(${(i - layers + 1) * (depth / layers)}px)`,
          color: i === layers - 1 ? face : side,
          filter: i === layers - 1 ? undefined : `brightness(${0.55 + 0.45 * (i / layers)})`,
          textShadow: i === layers - 1 && glow ? `0 0 30px ${glow}, 0 0 80px ${glow}` : undefined,
          ...(i === layers - 1 && sheen !== undefined
            ? {backgroundImage: `linear-gradient(105deg, ${face} 0%, ${face} ${sheen * 140 - 30}%, #ffffff ${sheen * 140 - 18}%, #ffe2b0 ${sheen * 140 - 14}%, ${face} ${sheen * 140 - 4}%, ${face} 100%)`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'}
            : {}),
          ...(i === layers - 1 ? faceStyle : {}),
        }}
      >
        {text}
      </div>
    ))}
  </div>
);

/** film grain + vertical streaks + vignette, like the reference */
export const Finish: React.FC<{vignette?: number; grain?: number}> = ({vignette = 0.45, grain = 0.16}) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <AbsoluteFill style={{mixBlendMode: 'soft-light', opacity: 0.3}}>
        <Img src={staticFile('streaks.png')} style={{width: '100%', height: '100%', transform: `translateX(${Math.sin(f * 0.07) * 6}px)`}} />
      </AbsoluteFill>
      <AbsoluteFill style={{mixBlendMode: 'overlay', opacity: grain}}>
        <Img src={staticFile(`grain${f % 6}.png`)} style={{width: '100%', height: '100%'}} />
      </AbsoluteFill>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 75% 60% at 50% 48%, transparent 45%, rgba(0,0,0,${vignette}) 100%)`}} />
    </AbsoluteFill>
  );
};

/** flash overlay (whiteout) peaking at time t */
export const Flash: React.FC<{t: number; color?: string; pre?: number; post?: number}> = ({t: at, color = '#fff', pre = 0.2, post = 0.4}) => {
  const t = useSec();
  const o = t < at ? prog(t, at - pre, at, inCubic) : 1 - prog(t, at, at + post, outQuint);
  if (o <= 0.001) return null;
  return <AbsoluteFill style={{background: color, opacity: o, pointerEvents: 'none'}} />;
};

/** 4-point sparkle star as SVG (2D twin of the 3D guide star) */
export const Sparkle: React.FC<{size: number; color?: string; glow?: string; style?: React.CSSProperties}> = ({size, color = '#fff', glow = '#bfe9ff', style}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{overflow: 'visible', filter: `drop-shadow(0 0 ${size * 0.08}px ${glow}) drop-shadow(0 0 ${size * 0.25}px ${glow})`, ...style}}>
    <path d="M0,-50 C4,-12 12,-4 50,0 C12,4 4,12 0,50 C-4,12 -12,4 -50,0 C-12,-4 -4,-12 0,-50Z" fill={color} />
  </svg>
);
