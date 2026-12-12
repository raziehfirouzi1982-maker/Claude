import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Extruded, FONT, Words, backOut, clamp, inCubic, inOut, lerp, outExpo, outQuint, prog, rnd, springAt, useSec, Sparkle} from './common';
import {BgGradient, CamRig, GradFloor, Stage3D} from './three-kit';
import {Earth, Flames, Person, Star3D, StarTrail, useFresnelMat} from './objects';
import {L} from './timing';
import * as THREE from 'three';
import {interpolate} from 'remotion';

export const Show: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => {
  const t = useSec();
  return t >= a && t < b ? <>{children}</> : null;
};

const L0 = L[0], L1 = L[1], L2 = L[2], L3 = L[3];

/* ───────────── S1: "ما اولین موجود هستیم … غلطه" — reference shot 1+2 (star around the house, house burns) ───────────── */
export const S1_END = 4.0;
const s1Star = (t: number): [number, number, number] => {
  // wandering arcs around the figure, then settles above its head
  const k = Math.min(1, Math.max(0, (t - 0.9) / 0.7));
  const e = 1 - Math.pow(1 - k, 3);
  const ang = t * 3.4 + 0.6;
  const wx = Math.sin(ang) * 1.15, wy = 0.75 + Math.cos(ang * 0.8) * 0.55 + (1 - Math.min(1, t / 0.6)) * -0.9, wz = Math.cos(ang) * 0.6;
  return [lerp(wx, 0, e), lerp(wy, 1.22, e) + Math.sin(t * 2.2) * 0.02 * e, lerp(wz, 0.2, e)];
};
export const S1: React.FC = () => {
  const t = useSec();
  const f = Math.round(t * 30);
  const tg = L0[6]; // غلطه
  const seq = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 1];
  const red = t >= tg && (seq[Math.floor((t - tg) * 30)] ?? 1) === 1;
  const white = prog(t, tg - 0.3, tg, inCubic) * (t < tg ? 1 : 0);
  const push = prog(t, 0, S1_END, inOut);
  const burn = prog(t, tg, tg + 0.5, outExpo);
  const starOut = prog(t, tg - 0.1, tg + 0.15, inCubic);
  const shake = t > tg && t < tg + 0.45 ? Math.sin(t * 90) * 12 * (1 - (t - tg) / 0.45) : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${shake}px, ${shake * 0.4}px)`}}>
      <Stage3D bloom={0.85} threshold={0.7} radius={0.55}>
        <BgGradient
          stops={red ? [[0, '#200100'], [0.35, '#6a0803'], [0.6, '#d4250f'], [1, '#ff6a3a']] : [[0, '#01040d'], [0.35, '#071c3e'], [0.6, '#0f3f7a'], [1, '#1a6aa0']]}
          glow={red ? '#ff4a1a' : white > 0.3 ? '#9ffff0' : '#1aa7c9'}
          glowY={0.62}
        />
        <CamRig pos={[0, 0.75 + push * 0.12, 6.6 - push * 0.9]} look={[0, 0.5, 0]} fov={34} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-3, 4, 5]} intensity={1.6} color={red ? '#ffd2b0' : '#d6fff3'} />
        <directionalLight position={[2, 2, -4]} intensity={2.2} color={red ? '#ff7a3a' : '#2bf0b8'} />
        <GradFloor near={red ? '#ff7a3a' : '#3fe8b8'} mid={red ? '#b81e0c' : '#0c7a72'} far={red ? '#2a0402' : '#041a2c'} d0={4.4} d1={7.0} edge={-0.45} />
        <Person p={[0, 0, 0]} s={0.55} color={red ? '#fff2e8' : white > 0.3 ? '#f4fffc' : '#3bf2b6'} emissive={red ? '#ff3b1a' : white > 0.3 ? '#bffff0' : '#0b8a62'} ei={red ? 0.5 : 0.15 + white * 1.6} />
        {/* flat flames like the reference burning house */}
        <Flames p={[0.0, 0.55, -0.15]} s={0.75} k={red ? burn * 1.15 : 0} frame={f + 3} color="#ff3a12" core="#ffc27a" />
        <Flames p={[-0.34, 0.15, -0.05]} s={0.32} k={red ? burn : 0} frame={f} color="#ff4a1a" core="#ff9a4a" />
        <Flames p={[0.36, 0.15, -0.05]} s={0.3} k={red ? burn * 0.9 : 0} frame={f + 1} color="#ff4a1a" core="#ff9a4a" />
        {starOut < 1 && <StarTrail t={t} path={s1Star} s={0.14 * (1 - starOut) + 0.001} />}
      </Stage3D>
      <FirstWord t0={L0[3]} cut={tg} />
      <Stamp word="غلطه" t0={tg} top={360} out={S1_END - 0.25} />
    </AbsoluteFill>
  );
};

/** "اولین": extruded mint word, sliced in half by a red cut on "غلطه" */
const FirstWord: React.FC<{t0: number; cut: number}> = ({t0, cut}) => {
  const t = useSec();
  const s = springAt(t, t0, {damping: 11, stiffness: 160});
  const c = prog(t, cut, cut + 0.5, outExpo);
  const slash = prog(t, cut - 0.06, cut + 0.08, inCubic);
  const fade = prog(t, cut + 0.35, cut + 0.6, inCubic);
  if (t < t0) return null;
  const half = (top: boolean) => (
    <div
      style={{
        position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center',
        clipPath: top ? 'polygon(0 0, 100% 0, 100% 38%, 0 62%)' : 'polygon(0 62%, 100% 38%, 100% 100%, 0 100%)',
        transform: `translate(${(top ? -1 : 1) * c * 70}px, ${(top ? -1 : 1) * c * 46}px) rotate(${(top ? -1 : 1) * c * 7}deg)`,
        filter: c > 0 ? `saturate(${1 - c * 0.8}) brightness(${1 - c * 0.3})` : undefined,
      }}
    >
      <Extruded text="اولین" size={250} face="#eafff8" side="#0f8f6a" depth={46} rx={14 - 14 * s} ry={-18 + 18 * s} glow="#26f0b0" sheen={prog(t, t0 + 0.2, t0 + 1.1, inOut)} />
    </div>
  );
  return (
    <div style={{position: 'absolute', top: 300, left: 0, right: 0, height: 330, perspective: 1200, opacity: (1 - fade) * Math.min(1, s * 1.3), transform: `scale(${0.6 + 0.4 * s})`}}>
      {half(true)}
      {half(false)}
      {/* red slash */}
      <div style={{position: 'absolute', left: 120, right: 120, top: '50%', height: 10, background: '#ff2a1a', boxShadow: '0 0 30px #ff2a1a, 0 0 80px #ff5a2a', transformOrigin: 'right center', transform: `rotate(-11deg) scaleX(${slash})`, opacity: 1 - c}} />
    </div>
  );
};

/** heavy red stamp word with squash and ink-splash ring */
export const Stamp: React.FC<{word: string; t0: number; top: number; color?: string; size?: number; out?: number}> = ({word, t0, top, color = '#ff2a1a', size = 230, out}) => {
  const t = useSec();
  if (t < t0 + 0.05) return null;
  const s = springAt(t, t0 + 0.05, {damping: 9, stiffness: 260, mass: 0.7});
  const sc = 2.4 - 1.4 * s;
  const ring = prog(t, t0 + 0.1, t0 + 0.7, outExpo);
  const o = out ? 1 - prog(t, out, out + 0.25, inCubic) : 1;
  return (
    <div style={{position: 'absolute', top, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{position: 'absolute', top: size * 0.62 - 200, width: 400, height: 400, borderRadius: '50%', border: `6px solid ${color}`, opacity: (1 - ring) * 0.9, transform: `scale(${0.3 + ring * 1.6})`}} />
      <div
        style={{
          fontFamily: FONT, fontWeight: 900, fontSize: size, color: '#fff', direction: 'rtl', lineHeight: 1.25,
          transform: `scale(${sc * (1 + Math.max(0, 1 - s) * 0.1)}, ${sc * (1 - Math.max(0, 1 - s) * 0.1)}) rotate(${-4 + 4 * s}deg)`,
          opacity: Math.min(1, s * 2),
          textShadow: `0 0 0 ${color}, 6px 6px 0 ${color}, 12px 12px 0 #5a0000, 0 0 60px ${color}, 0 0 120px ${color}`,
        }}
      >
        {word}
      </div>
    </div>
  );
};

/* ───────────── S2: "ما اولین موجود هوشمند یا غیرهوشمند روی این سیاره خاکی اقلاً نیستیم" ───────────── */
export const S2_END = 10.5;
export const S2: React.FC = () => {
  const t = useSec();
  const a = S1_END;
  const pull = prog(t, a - 0.05, a + 1.6, outExpo); // whip pull-back
  const camZ = lerp(6.0, 8.0, pull) + prog(t, a + 1.6, S2_END, inOut) * 0.7;
  const camY = lerp(0.85, 0.3, pull);
  const R = lerp(40, 1.0, Math.pow(pull, 0.45));
  const cy = -R * (1 - pull) - 0.75 * pull;
  // the beings that were here before: glowing dots popping all over the planet
  const n = 70;
  const before = prog(t, L1[10] - 0.4, L1[11] + 0.4, outQuint);
  const fadeOut = prog(t, S2_END - 0.6, S2_END, inCubic);
  const tn = L1[11];
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.8} threshold={0.72} radius={0.6}>
        <BgGradient stops={[[0, '#01040d'], [0.4, '#071c3e'], [0.68, '#0f3f7a'], [0.86, '#1a8fc0'], [1, '#2fe0c0']]} glow="#1fb6ff" glowY={0.6} />
        <CamRig pos={[0, camY, camZ]} look={[0, lerp(0.45, -0.55, pull), 0]} fov={34} roll={Math.sin(t * 0.6) * 0.03} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-4, 3, 5]} intensity={2.2} color="#fff3e0" />
        <directionalLight position={[5, -2, -3]} intensity={1.2} color="#4fb6ff" />
        <group scale={1 - fadeOut * 0.3}>
          <Earth p={[0, cy, 0]} s={R} ry={t * 0.25} rx={0.0} glow={0.12} />
        </group>
        {/* the figure on top of the planet, shrinking into the world */}
        <Person p={[0, cy + R * 1.0, 0]} s={lerp(0.55, 0.05, pull)} color="#ffffff" emissive="#ff5a2a" ei={lerp(0.6, 1.2, pull)} />
        {/* previous beings */}
        {Array.from({length: n}).map((_, i) => {
          const ph = rnd(i * 3.1) * Math.PI * 2 + t * 0.25, th = Math.acos(2 * rnd(i * 7.7) - 1);
          const k = Math.min(1, Math.max(0, (before - rnd(i * 1.3) * 0.7) * 3.5));
          if (k <= 0) return null;
          const RR = R * 1.04;
          const x = Math.sin(th) * Math.cos(ph) * RR, y = Math.cos(th) * RR + cy, z = Math.sin(th) * Math.sin(ph) * RR;
          if (z < -0.3) return null;
          const col = i % 3 === 0 ? '#ffd36b' : i % 3 === 1 ? '#ff7d6b' : '#8ff7ff';
          return (
            <mesh key={i} position={[x, y, z]} scale={0.025 * (1 + Math.sin(k * Math.PI) * 0.8)}>
              <icosahedronGeometry args={[1, 1]} />
              <meshBasicMaterial color={col} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage3D>
      <SmartWords t0={L1[3]} tYa={L1[4]} tNot={L1[5]} out={L1[6] - 0.15} />
      <SoilWord t0={L1[8]} t1={L1[9]} out={L1[10] - 0.15} />
      <NotWord t0={tn} out={S2_END - 0.35} />
    </AbsoluteFill>
  );
};

/** "هوشمند" with neural constellation; "یا غیر" slides in and the network goes dark */
const SmartWords: React.FC<{t0: number; tYa: number; tNot: number; out: number}> = ({t0, tYa, tNot, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s = springAt(t, t0, {damping: 13});
  const net = prog(t, t0, t0 + 0.8, outQuint);
  const neg = prog(t, tNot, tNot + 0.35, outExpo);
  const nodes = Array.from({length: 14}).map((_, i) => ({x: 120 + rnd(i * 4.1) * 840, y: 40 + rnd(i * 2.9) * 300}));
  return (
    <div style={{position: 'absolute', top: 250, left: 0, right: 0, height: 420, opacity: o}}>
      <svg width={1080} height={420} style={{position: 'absolute', inset: 0, opacity: 1 - neg * 0.75}}>
        {nodes.map((a, i) =>
          nodes.slice(i + 1, i + 3).map((b, j) => {
            const len = Math.hypot(b.x - a.x, b.y - a.y);
            const k = Math.min(1, Math.max(0, net * 1.6 - i / 14));
            return <line key={`${i}-${j}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={neg > 0.5 ? '#ff5a4a' : '#5ff7ff'} strokeWidth={2} strokeDasharray={len} strokeDashoffset={len * (1 - k)} opacity={0.65} />;
          }),
        )}
        {nodes.map((a, i) => (
          <circle key={i} cx={a.x} cy={a.y} r={7 * Math.min(1, Math.max(0, net * 1.6 - i / 14)) * (1 + 0.3 * Math.sin(t * 6 + i))} fill={neg > 0.5 ? '#ff7a6a' : '#bffcff'} style={{filter: 'drop-shadow(0 0 8px #5ff7ff)'}} />
        ))}
      </svg>
      <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', direction: 'rtl', alignItems: 'baseline', gap: 26}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#ff6b5b', textShadow: '0 0 40px #ff3b2b', opacity: neg, transform: `translateX(${(1 - neg) * 260}px) scale(${0.7 + 0.3 * neg})`, filter: `blur(${(1 - neg) * 14}px)`}}>غیر</div>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 150, color: '#eaffff', textShadow: '0 0 30px #3fe9ff, 0 0 90px #1b8cff', transform: `scale(${0.6 + 0.4 * s}) translateX(${-neg * 10}px)`, opacity: Math.min(1, s * 1.5)}}>هوشمند</div>
      </div>
      <div style={{position: 'absolute', top: 290, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 300, fontSize: 64, color: '#cfe6ff', opacity: prog(t, tYa, tYa + 0.3), direction: 'rtl'}}>یا</div>
    </div>
  );
};

/** "سیاره خاکی": letters filled with earth tones, crumbling dust */
const SoilWord: React.FC<{t0: number; t1: number; out: number}> = ({t0, t1, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const w1 = springAt(t, t0, {damping: 12});
  const w2 = springAt(t, t1, {damping: 10, stiffness: 200});
  const fill: React.CSSProperties = {
    backgroundImage: 'linear-gradient(170deg, #7df7c0 0%, #2fbf7a 30%, #d9b37a 55%, #8a5a2b 80%, #4b2a12 100%)',
    WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
    filter: 'drop-shadow(0 6px 0 #2b1607) drop-shadow(0 0 30px rgba(120,255,190,.35))',
  };
  return (
    <div style={{position: 'absolute', top: 380, left: 0, right: 0, height: 360, opacity: o, direction: 'rtl', display: 'flex', justifyContent: 'center', gap: 34, fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1.3}}>
      <span style={{...fill, display: 'inline-block', transform: `translateY(${(1 - w1) * 80}px) scale(${0.7 + 0.3 * w1})`, opacity: Math.min(1, w1 * 1.4)}}>سیاره</span>
      <span style={{...fill, display: 'inline-block', position: 'relative', transform: `translateY(${(1 - w2) * -120}px) rotate(${(1 - w2) * 8}deg)`, opacity: Math.min(1, w2 * 1.4)}}>
        خاکی
      </span>
      {/* dust particles falling from letters */}
      {t > t1 &&
        Array.from({length: 40}).map((_, i) => {
          const life = ((t - t1) * 0.9 + rnd(i)) % 1;
          return (
            <div key={i} style={{position: 'absolute', left: 140 + rnd(i * 3) * 760, top: 170 + life * 170 + rnd(i * 5) * 30, width: 6, height: 6, borderRadius: 3, background: i % 2 ? '#d9b37a' : '#7a4a20', opacity: (1 - life) * 0.9}} />
          );
        })}
    </div>
  );
};

/** "نیستیم": big word, a negation bar draws through "اولین" ghost behind */
const NotWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.1 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s = springAt(t, t0, {damping: 10, stiffness: 210});
  const ghost = prog(t, t0 - 0.1, t0 + 0.6, outQuint);
  return (
    <div style={{position: 'absolute', top: 380, left: 0, right: 0, height: 360, opacity: o, perspective: 1000}}>
      <div style={{position: 'absolute', top: 10, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 210, color: 'transparent', WebkitTextStroke: '3px rgba(65,245,189,.55)', direction: 'rtl', opacity: ghost * 0.8, transform: `scale(${1.25 - 0.1 * ghost})`, filter: 'blur(1px)'}}>اولین</div>
      <div style={{position: 'absolute', top: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(1, s * 1.5)}}>
        <Extruded text="نیستیم" size={190} face="#ffffff" side="#1b5cff" depth={36} rx={10 * (1 - s)} glow="#4f8bff" />
      </div>
    </div>
  );
};

/* ───────────── S3: "خدا اولین چیزی که آفرید، نوری بود" — the light is born, then flies into the lens ───────────── */
export const S3_END = 14.95;
const s3Star = (t: number): [number, number, number] => {
  // drifts in from deep darkness on a slow spiral toward the centre
  const k = Math.min(1, Math.max(0, (t - 10.5) / 2.6));
  const e = 1 - Math.pow(1 - k, 2);
  const ang = (1 - e) * 7 + t * 0.2;
  const r = (1 - e) * 2.2;
  return [Math.cos(ang) * r * 0.8, 0.45 + Math.sin(ang) * r * 1.3, lerp(-8, 0, e)];
};
export const S3: React.FC = () => {
  const t = useSec();
  const tn = L2[5]; // نوری
  const ign = prog(t, tn - 0.2, tn + 0.5, outExpo);
  const rays = prog(t, tn - 0.1, tn + 1.0, outQuint);
  const dive = prog(t, S3_END - 0.55, S3_END, inCubic); // star flies into the lens (reference transition)
  const camZ = 8.5 - ign * 0.6;
  const base = s3Star(t);
  const pos: [number, number, number] = [base[0] * (1 - dive), lerp(base[1], 0.55, dive), lerp(base[2], camZ - 0.35, dive)];
  const starS = lerp(0.05, 0.42, ign) + Math.sin(t * 3) * 0.015 * ign;
  return (
    <AbsoluteFill>
      <Stage3D bloom={lerp(0.7, 1.35, ign)} threshold={0.6} radius={0.85}>
        <BgGradient stops={ign > 0.3 ? [[0, '#050301'], [0.5, '#2a1a06'], [0.75, '#5a3a10'], [1, '#110a02']] : [[0, '#000000'], [0.5, '#030308'], [1, '#000000']]} glow={ign > 0.3 ? '#a8701e' : undefined} glowY={0.47} />
        <CamRig pos={[0, 0.45, camZ]} look={[0, 0.45, 0]} fov={34} />
        <ambientLight intensity={0.1} />
        <StarTrail t={t} path={(tt) => (tt < tn - 0.2 ? s3Star(tt) : pos)} s={starS} emissive={lerp(2, 3.4, ign)} color="#fff2cf" rotSpeed={0.9} n={ign > 0.5 && dive === 0 ? 1 : 9} />
        {Array.from({length: 70}).map((_, i) => {
          const r = 1 + rnd(i) * 5;
          const a = rnd(i * 3) * 6.28 + t * 0.08 * (rnd(i * 5) - 0.5);
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.45 + Math.sin(a) * r * 1.4, -rnd(i * 7) * 4]} scale={0.02 + rnd(i * 9) * 0.03}>
              <sphereGeometry args={[1, 6, 6]} />
              <meshBasicMaterial color="#ffe7b0" transparent opacity={ign * (0.4 + 0.6 * rnd(i * 2))} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage3D>
      <AbsoluteFill style={{opacity: rays * 0.7 * (1 - dive), mixBlendMode: 'screen'}}>
        <div style={{position: 'absolute', left: 540 - 1300, top: 960 - 1300, width: 2600, height: 2600, borderRadius: '50%', background: 'repeating-conic-gradient(from 0deg, rgba(255,236,190,.22) 0deg 3deg, transparent 3deg 14deg)', transform: `rotate(${t * 6}deg) scale(${0.4 + rays * 0.6})`, WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 60%)', maskImage: 'radial-gradient(circle, #000 0%, transparent 60%)'}} />
      </AbsoluteFill>
      <LightWord t0={tn} out={S3_END - 0.45} />
    </AbsoluteFill>
  );
};

/** "نور": letters drawn by light then blooming */
const LightWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05) return null;
  const draw = prog(t, t0 - 0.05, t0 + 0.45, outQuint);
  const bloom = prog(t, t0 + 0.2, t0 + 0.9, outExpo);
  const o = 1 - prog(t, out, out + 0.25, inCubic);
  return (
    <div style={{position: 'absolute', top: 290, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{position: 'relative', fontFamily: FONT, fontWeight: 900, fontSize: 260, direction: 'rtl', lineHeight: 1.2}}>
        {/* outline written right→left */}
        <span style={{color: 'transparent', WebkitTextStroke: '4px #fff4d6', clipPath: `inset(0 0 0 ${(1 - draw) * 100}%)`, filter: 'drop-shadow(0 0 14px #ffd88a)'}}>نور</span>
        {/* filled light */}
        <span style={{position: 'absolute', inset: 0, color: '#fffaf0', opacity: bloom, textShadow: `0 0 ${20 + bloom * 40}px #ffe2a0, 0 0 ${60 + bloom * 120}px #ffb84d, 0 0 200px #ff9a2a`}}>نور</span>
        {/* writing spark */}
        {draw < 1 && <Sparkle size={90} color="#fff" glow="#ffd27a" style={{position: 'absolute', top: 90, left: `${(1 - draw) * 100}%`, transform: `translate(-50%, -50%) rotate(${t * 200}deg)`}} />}
      </div>
    </div>
  );
};

/* ───────────── S4: "که این نور، اشباحاً …" — light splits into ghost-forms (sword-scene palette) ───────────── */
export const S4B_START = 18.1;
export const S4_END = 24.05;
export const S4: React.FC = () => {
  const t = useSec();
  const a = S3_END;
  const split = prog(t, a + 0.1, L3[3] + 0.5, outQuint);
  const n = 9;
  const ghost = useFresnelMat('#ffd2b8', 1.5, 2.2, 0.07);
  ghost.uniforms.uOpacity.value = split;
  const camZ = lerp(9.5, 8.2, prog(t, a, S4B_START, inOut));
  const sweep = ((t - a) * 0.45) % 1; // light band sweeping across, like the sword sheen
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.85} threshold={0.62} radius={0.75}>
        <BgGradient stops={[[0, '#120f33'], [0.4, '#2c2870'], [0.7, '#5a46a6'], [0.9, '#c8708a'], [1, '#ff9a6a']]} glow="#ff9a6a" glowY={0.4} />
        <CamRig pos={[Math.sin(t * 0.3) * 0.4, 1.0, camZ]} look={[0, 0.7, 0]} fov={36} />
        <ambientLight intensity={0.3} />
        <Star3D p={[0, lerp(0.9, 3.0, split), 0]} s={lerp(0.42, 0.18, split)} rot={t * 0.5} spin={t} emissive={3} color="#fff0d0" />
        {Array.from({length: n}).map((_, i) => {
          const ang = (i / n) * Math.PI * 2 + t * 0.18;
          const r = lerp(0, 2.5 + (i % 3) * 0.5, split);
          const x = Math.sin(ang) * r, z = Math.cos(ang) * r * 0.7 - 0.5;
          const y = lerp(0.9, -0.45, split) + Math.sin(t * 1.3 + i * 1.7) * 0.15;
          return (
            <group key={i} position={[x, y, z]} scale={lerp(0.1, 0.95, split)} rotation={[0, -ang, 0]}>
              <mesh geometry={GHOST_GEO()}>
                <primitive object={ghost} attach="material" />
              </mesh>
            </group>
          );
        })}
      </Stage3D>
      <AbsoluteFill style={{mixBlendMode: 'screen', opacity: 0.35, background: `linear-gradient(115deg, transparent ${sweep * 160 - 40}%, rgba(255,170,120,.55) ${sweep * 160 - 25}%, transparent ${sweep * 160 - 10}%)`}} />
      <GhostWord t0={L3[3]} out={S4B_START - 0.2} />
    </AbsoluteFill>
  );
};

/* ───────────── S4B: "غیرقابل دید بود، غیرآشکار بود …" — the reference eye, star in the pupil ───────────── */
export const S4B: React.FC = () => {
  const t = useSec();
  const a = S4B_START;
  const eyeIn = prog(t, a, a + 0.6, outExpo);
  const ghost = useFresnelMat('#ff4a6a', 1.4, 1.6, 0.02);
  ghost.uniforms.uOpacity.value = 0.55 * (1 - prog(t, L3[6], L3[8] + 0.6, inOut) * 0.85);
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.9} threshold={0.6} radius={0.8}>
        <BgGradient stops={[[0, '#030000'], [0.45, '#120103'], [0.6, '#2a0208'], [1, '#050000']]} glow="#5a0614" glowY={0.6} />
        <CamRig pos={[0, 1.0, 9]} look={[0, 0.7, 0]} fov={36} />
        {[-2.6, -1.7, 1.8, 2.7, -3.2, 3.3].map((x, i) => (
          <group key={i} position={[x, -0.6 + Math.sin(t + i) * 0.1, -1.5 - (i % 2)]} scale={0.95}>
            <mesh geometry={GHOST_GEO()}>
              <primitive object={ghost} attach="material" />
            </mesh>
          </group>
        ))}
      </Stage3D>
      <EyeLayer tIn={a} eyeIn={eyeIn} out={S4_END - 0.2} />
      <InvisibleWords tA={L3[5]} tB={L3[6]} tC={L3[8]} out={S4_END - 0.3} />
    </AbsoluteFill>
  );
};

let _gg: THREE.BufferGeometry | null = null;
import {makePersonGeo} from './three-kit';
const GHOST_GEO = () => (_gg ??= makePersonGeo(2));

/** "اشباحاً": ectoplasm echoes */
const GhostWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const p = prog(t, t0, t0 + 0.7, outQuint);
  const o = 1 - prog(t, out, out + 0.35, inCubic);
  const copies = [0, 1, 2, 3, 4];
  return (
    <div style={{position: 'absolute', top: 420, left: 0, right: 0, height: 320, opacity: o}}>
      {copies.map((c) => {
        const drift = Math.sin(t * 1.6 + c * 1.3) * 18 * c;
        const dy = -c * 14 * p - Math.sin(t * 2 + c) * 6;
        return (
          <div
            key={c}
            style={{
              position: 'absolute', inset: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 200, direction: 'rtl', lineHeight: 1.3,
              color: c === 0 ? 'rgba(240,236,255,.92)' : 'transparent',
              WebkitTextStroke: c === 0 ? undefined : `2px rgba(190,170,255,${0.5 - c * 0.08})`,
              transform: `translate(${drift}px, ${dy}px) scale(${1 + c * 0.04 * p})`,
              filter: `blur(${c * 2.5 + (1 - p) * 16}px)`,
              opacity: p * (c === 0 ? 0.55 + 0.25 * Math.sin(t * 7) ** 2 : 1),
              textShadow: c === 0 ? '0 0 40px #9a86ff, 0 0 100px #6e5cff' : undefined,
            }}
          >
            اشباحاً
          </div>
        );
      })}
    </div>
  );
};

/** glowing eye (reference motif): the star spins inside the pupil, leaves, hovers above, then dives back in */
const EyeLayer: React.FC<{tIn: number; eyeIn: number; out: number}> = ({tIn, eyeIn, out}) => {
  const t = useSec();
  if (t < tIn) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const blink = t > tIn + 3.0 && t < tIn + 3.3 ? Math.sin(((t - tIn - 3.0) / 0.3) * Math.PI) : 0;
  const open = eyeIn * (1 - blink);
  const leave = prog(t, tIn + 1.0, tIn + 1.7, inOut);
  const hover = prog(t, tIn + 1.7, tIn + 2.4, inOut);
  const dive = prog(t, tIn + 4.0, tIn + 4.6, inCubic);
  const pupil = prog(t, tIn + 0.8, tIn + 1.4, outQuint) * (1 - dive);
  const look = Math.sin(t * 1.4) * 40 * leave * (1 - dive);
  // star path: pupil → upper right → above centre → back into the pupil
  const sx = lerp(lerp(0, 230, leave), 0, hover);
  const sy = lerp(lerp(0, -190, leave), -255, hover);
  const starX = lerp(sx, 0, dive), starY = lerp(sy, 0, dive);
  const starS = lerp(1, 0.6, leave) * lerp(1, 1.25, dive);
  const drip = prog(t, tIn + 0.5, tIn + 3.5, outQuint);
  return (
    <div style={{position: 'absolute', top: 760, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o * Math.min(1, eyeIn * 1.5), transform: `scale(${0.75 + 0.25 * eyeIn})`}}>
      <svg width={760} height={420} viewBox="-380 -210 760 420" style={{overflow: 'visible', filter: 'drop-shadow(0 0 26px #ff3b5c) drop-shadow(0 0 80px #b0103a)'}}>
        <defs>
          <radialGradient id="sclera" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#fff4f4" />
            <stop offset="65%" stopColor="#ff9aa8" />
            <stop offset="100%" stopColor="#d42a4a" />
          </radialGradient>
          <clipPath id="lid">
            <path d={`M-330,0 Q0,${-190 * open} 330,0 Q0,${190 * open} -330,0Z`} />
          </clipPath>
        </defs>
        {/* upper lid rim like the reference */}
        <path d={`M-345,-4 Q0,${-208 * open} 345,-4`} fill="none" stroke="#3a0612" strokeWidth={16} strokeLinecap="round" />
        <path d={`M-330,0 Q0,${-190 * open} 330,0 Q0,${190 * open} -330,0Z`} fill="url(#sclera)" />
        <g clipPath="url(#lid)">
          <circle cx={look} cy={0} r={95 * pupil} fill="#240409" />
          <circle cx={look + 30} cy={-30} r={14 * pupil} fill="#fff" opacity={0.9} />
          {/* inner shadow from the upper lid */}
          <path d={`M-330,0 Q0,${-190 * open} 330,0 Q0,${-120 * open} -330,0Z`} fill="#8a0a24" opacity={0.35} />
        </g>
        {/* blood drips */}
        <path d={`M120,${70 * open} C130,${110 * open + 20} 150,${130} 146,${160 + drip * 110} C140,${195 + drip * 110} 118,${150} 122,${70 * open}Z`} fill="#c0102e" opacity={open} />
        <path d={`M-40,${110 * open} C-34,${140} -26,${150} -28,${170 + drip * 50} C-30,${190 + drip * 50} -44,${150} -40,${110 * open}Z`} fill="#a00a26" opacity={open * 0.9} />
      </svg>
      <div style={{position: 'absolute', left: '50%', top: 210, transform: `translate(${starX - 80}px, ${starY - 80}px) rotate(${t * 140}deg) scale(${starS})`}}>
        <Sparkle size={160} color="#fff3f5" glow="#ff4a6a" />
      </div>
    </div>
  );
};

/** "غیرقابل دید" / "غیرآشکار": scan beam erases the words to nothing */
const InvisibleWords: React.FC<{tA: number; tB: number; tC: number; out: number}> = ({tA, tB, tC, out}) => {
  const t = useSec();
  if (t < tA - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const a = springAt(t, tA, {damping: 13});
  const erase = prog(t, tB + 0.2, tB + 1.1, inOut); // beam sweeps right→left
  const b = prog(t, tC, tC + 0.5, outQuint);
  const frost = prog(t, tC + 0.3, tC + 1.0, inOut);
  return (
    <div style={{position: 'absolute', top: 290, left: 0, right: 0, height: 480, opacity: o, direction: 'rtl'}}>
      <div style={{position: 'relative', display: 'flex', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 150, lineHeight: 1.3, transform: `scale(${0.7 + 0.3 * a})`, opacity: Math.min(1, a * 1.5)}}>
        {/* solid part (left of beam) */}
        <span style={{color: '#fff', textShadow: '0 0 30px #ff3b5c', clipPath: `inset(0 ${erase * 100}% 0 0)`}}>غیرقابل دید</span>
        {/* dotted ghost outline after erase */}
        <span style={{position: 'absolute', color: 'transparent', WebkitTextStroke: '2px rgba(255,140,160,.45)', clipPath: `inset(0 0 0 ${(1 - erase) * 100}%)`, filter: 'blur(.5px)'}}>غیرقابل دید</span>
        {erase > 0 && erase < 1 && (
          <div style={{position: 'absolute', top: 0, bottom: 0, width: 14, right: `${erase * 100}%`, background: '#fff', boxShadow: '0 0 30px #ff3b5c, 0 0 80px #ff3b5c', borderRadius: 7}} />
        )}
      </div>
      <div style={{position: 'relative', marginTop: 10, display: 'flex', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 130, opacity: b, transform: `translateY(${(1 - b) * 40}px)`}}>
        <span style={{color: '#ffe8ee', textShadow: '0 0 24px #ff6a88', filter: `blur(${frost * 9}px)`, opacity: 1 - frost * 0.55}}>غیرآشکار</span>
        {/* frosted glass slab */}
        <div style={{position: 'absolute', top: 10, bottom: 10, left: 170, right: 170, borderRadius: 28, background: 'linear-gradient(120deg, rgba(255,255,255,.18), rgba(255,255,255,.04))', border: '1px solid rgba(255,255,255,.35)', transform: `translateX(${(1 - frost) * -700}px)`, opacity: frost, boxShadow: 'inset 0 0 30px rgba(255,255,255,.12)'}} />
      </div>
    </div>
  );
};

export {clamp, backOut, interpolate};
