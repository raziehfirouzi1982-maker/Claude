import React from 'react';
import {AbsoluteFill} from 'remotion';
import {Extruded, FONT, Words, backOut, clamp, inCubic, inOut, lerp, outExpo, outQuint, prog, rnd, springAt, useSec, Sparkle} from './common';
import {BgGradient, CamRig, Stage3D} from './three-kit';
import {Earth, Person, Star3D, useFresnelMat} from './objects';
import {L} from './timing';
import * as THREE from 'three';
import {interpolate} from 'remotion';

export const Show: React.FC<{a: number; b: number; children: React.ReactNode}> = ({a, b, children}) => {
  const t = useSec();
  return t >= a && t < b ? <>{children}</> : null;
};

const L0 = L[0], L1 = L[1], L2 = L[2], L3 = L[3];

/* ───────────── S1: "ما اولین موجود هستیم … غلطه" ───────────── */
export const S1_END = 3.2;
export const S1: React.FC = () => {
  const t = useSec();
  const tg = L0[6]; // غلطه
  // red flicker like the reference house (blue ↔ red)
  const fl = t >= tg ? [1, 0, 1, 1, 0, 1, 1, 1][Math.min(7, Math.floor((t - tg) * 30))] : 0;
  const red = fl === 1;
  const push = prog(t, 0, S1_END, inOut);
  // star arcs in and lands above the figure
  const sp = prog(t, 0.0, 1.5, outQuint);
  const sx = lerp(1.6, 0, sp) + Math.sin(sp * Math.PI) * -0.9;
  const sy = lerp(-0.6, 1.25, sp) + Math.sin(sp * Math.PI) * 0.7;
  const starOut = prog(t, tg, tg + 0.3, inCubic);
  const crack = prog(t, tg, tg + 0.25, outExpo);
  const shake = t > tg && t < tg + 0.4 ? Math.sin(t * 90) * 10 * (1 - (t - tg) / 0.4) : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${shake}px, ${shake * 0.4}px)`}}>
      <Stage3D bloom={0.75} threshold={0.78} radius={0.5}>
        <BgGradient
          stops={red ? [[0, '#1a0202'], [0.45, '#a3120b'], [0.62, '#e3341d'], [0.8, '#ffb27a'], [1, '#fff3dc']] : [[0, '#020611'], [0.45, '#0b2a55'], [0.63, '#0e4a6e'], [0.8, '#29e0a5'], [1, '#e8fff8']]}
          glow={red ? '#ff5a2a' : '#1de9b6'}
          glowY={0.6}
        />
        <CamRig pos={[0, 0.75 + push * 0.1, 6.6 - push * 0.6]} look={[0, 0.45, 0]} fov={34} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-3, 4, 5]} intensity={1.6} color={red ? '#ffd2b0' : '#d6fff3'} />
        <pointLight position={[0, 0.6, 2]} intensity={2.5} color={red ? '#ff6a3a' : '#2bf0b8'} />
        {/* planet horizon */}
        <mesh position={[0, -40.3, -4]}>
          <sphereGeometry args={[40, 96, 64]} />
          <meshStandardMaterial color={red ? '#5a0a05' : '#061a2c'} roughness={0.9} emissive={red ? '#3a0500' : '#02131c'} />
        </mesh>
        <Person p={[0, 0, 0]} s={0.5} color={red ? '#ffe6da' : '#3bf2b6'} emissive={red ? '#ff3b1a' : '#0b8a62'} ei={red ? 0.45 : 0.15} />
        {/* pedestal "number one" */}
        <mesh position={[0, -0.15 - crack * 0.08, 0]} rotation={[0, 0, crack * 0.08]}>
          <cylinderGeometry args={[0.3, 0.36, 0.3, 6]} />
          <meshStandardMaterial color={red ? '#ff8a6a' : '#1bd39c'} emissive={red ? '#a8160a' : '#06523c'} flatShading />
        </mesh>
        {starOut < 1 && <Star3D p={[sx, sy, 0.3]} s={0.16 * (1 - starOut) + 0.001} rot={t * 1.3} spin={Math.sin(t * 2) * 0.4} />}
      </Stage3D>
      {/* typography */}
      <Words words={[{w: 'تصور', t: L0[0]}, {w: 'اینکه', t: L0[1]}, {w: 'ما', t: L0[2]}]} size={58} weight={400} top={300} color="#d9fff3" out={tg + 0.05} />
      <FirstWord t0={L0[3]} cut={tg} />
      <Words words={[{w: 'موجود', t: L0[4]}, {w: 'هستیم', t: L0[5]}]} size={58} weight={400} top={655} color="#d9fff3" out={tg + 0.05} />
      <Stamp word="غلطه" t0={tg} top={455} />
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
      <Extruded text="اولین" size={250} face="#eafff8" side="#0f8f6a" depth={46} rx={14 - 14 * s} ry={-18 + 18 * s} glow="#26f0b0" />
    </div>
  );
  return (
    <div style={{position: 'absolute', top: 360, left: 0, right: 0, height: 330, perspective: 1200, opacity: (1 - fade) * Math.min(1, s * 1.3), transform: `scale(${0.6 + 0.4 * s})`}}>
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
        <BgGradient stops={[[0, '#01040b'], [0.5, '#06162e'], [0.75, '#0a2c4c'], [1, '#0f5a6e']]} glow="#1b8cff" glowY={0.55} />
        <CamRig pos={[0, camY, camZ]} look={[0, lerp(0.45, -0.55, pull), 0]} fov={34} roll={Math.sin(t * 0.6) * 0.03} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-4, 3, 5]} intensity={2.2} color="#fff3e0" />
        <directionalLight position={[5, -2, -3]} intensity={1.2} color="#4fb6ff" />
        <group scale={1 - fadeOut * 0.3}>
          <Earth p={[0, cy, 0]} s={R} ry={t * 0.25} rx={0.0} glow={0.12} />
        </group>
        {/* the figure on top of the planet, shrinking into the world */}
        <Person p={[0, cy + R * 1.0, 0]} s={lerp(0.5, 0.05, pull)} color="#3bf2b6" emissive="#19ffb0" ei={0.6} />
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
      <Words words={[{w: 'ما', t: L1[0]}, {w: 'اولین', t: L1[1], style: {color: '#41f5bd'}}, {w: 'موجود', t: L1[2]}]} size={74} top={300} out={L1[3] - 0.15} weight={700} />
      <SmartWords t0={L1[3]} tYa={L1[4]} tNot={L1[5]} out={L1[6] - 0.15} />
      <Words words={[{w: 'روی', t: L1[6]}, {w: 'این', t: L1[7]}]} size={62} top={290} out={L1[10] - 0.15} weight={400} color="#cfe6ff" />
      <SoilWord t0={L1[8]} t1={L1[9]} out={L1[10] - 0.15} />
      <Words words={[{w: 'اقلاً', t: L1[10]}]} size={70} top={300} out={S2_END - 0.4} weight={300} color="#cfe6ff" />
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

/* ───────────── S3: "خدا اولین چیزی که آفرید، نوری بود" ───────────── */
export const S3_END = 14.95;
export const S3: React.FC = () => {
  const t = useSec();
  const tn = L2[5]; // نوری
  const ign = prog(t, tn - 0.25, tn + 0.5, outExpo);
  const pre = prog(t, 10.4, tn - 0.25, inOut);
  const rays = prog(t, tn - 0.1, tn + 1.0, outQuint);
  const starS = lerp(0.04, 0.55, ign) + Math.sin(t * 3) * 0.02 * ign;
  return (
    <AbsoluteFill>
      <Stage3D bloom={lerp(0.6, 1.5, ign)} threshold={0.6} radius={0.85}>
        <BgGradient stops={[[0, '#000000'], [0.5, ign > 0.3 ? '#120d05' : '#020203'], [1, '#000000']]} glow={ign > 0.3 ? '#3a2d12' : undefined} glowY={0.45} />
        <CamRig pos={[0, 0, lerp(9, 7.5, pre) - ign * 0.6]} look={[0, 0.4, 0]} fov={34} />
        <ambientLight intensity={0.1} />
        <Star3D p={[0, 0.4, 0]} s={starS} rot={t * 0.4} spin={t * 0.9} emissive={lerp(1, 3.2, ign)} color="#fff2cf" />
        {/* dust motes catching the light */}
        {Array.from({length: 60}).map((_, i) => {
          const r = 1 + rnd(i) * 5;
          const a = rnd(i * 3) * 6.28 + t * 0.08 * (rnd(i * 5) - 0.5);
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.4 + Math.sin(a) * r * 1.4, -rnd(i * 7) * 4]} scale={0.02 + rnd(i * 9) * 0.03}>
              <sphereGeometry args={[1, 6, 6]} />
              <meshBasicMaterial color="#ffe7b0" transparent opacity={ign * (0.4 + 0.6 * rnd(i * 2))} toneMapped={false} />
            </mesh>
          );
        })}
      </Stage3D>
      {/* god rays */}
      <AbsoluteFill style={{opacity: rays * 0.75, mixBlendMode: 'screen'}}>
        <div style={{position: 'absolute', left: 540 - 1300, top: 875 - 1300, width: 2600, height: 2600, borderRadius: '50%', background: 'repeating-conic-gradient(from 0deg, rgba(255,236,190,.22) 0deg 3deg, transparent 3deg 14deg)', transform: `rotate(${t * 6}deg) scale(${0.4 + rays * 0.6})`, WebkitMaskImage: 'radial-gradient(circle, #000 0%, transparent 60%)', maskImage: 'radial-gradient(circle, #000 0%, transparent 60%)'}} />
      </AbsoluteFill>
      <Words
        words={[{w: 'خدا', t: L2[0], style: {color: '#ffe6a8'}}, {w: 'اولین', t: L2[1]}, {w: 'چیزی', t: L2[2]}, {w: 'که', t: L2[3]}, {w: 'آفرید', t: L2[4]}]}
        size={70} top={300} weight={300} color="#f4ecdc" out={S3_END - 0.3}
      />
      <LightWord t0={tn} out={S3_END - 0.25} />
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
    <div style={{position: 'absolute', top: 1180, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o}}>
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

/* ───────────── S4: "که این نور، اشباحاً یعنی غیرقابل دید بود، غیرآشکار بود برای دیگر مخلوقاتی که بعداً میاد" ───────────── */
export const S4_END = 24.05;
export const S4: React.FC = () => {
  const t = useSec();
  const a = S3_END;
  const split = prog(t, L3[2] - 0.2, L3[3] + 0.4, outQuint); // light splits into ghosts
  const tEye = L3[5] - 0.35; // eye arrives with "غیرقابل"
  const eyeIn = prog(t, tEye, tEye + 0.8, outExpo);
  const invis = prog(t, L3[6], L3[8] + 0.6, inOut); // ghosts vanish to the eye
  const n = 9;
  const ghost = useFresnelMat('#c6b6ff', 1.6, 2.4, 0.06);
  ghost.uniforms.uOpacity.value = split * (1 - invis * 0.92);
  const camZ = lerp(8.5, 10.5, prog(t, a, S4_END, inOut));
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.91} threshold={0.63} radius={0.75}>
        <BgGradient stops={[[0, '#0a0a24'], [0.45, '#2a2766'], [0.7, '#4a3f8a'], [0.88, '#d1735a'], [1, '#2a1a3a']]} glow="#6e5cff" glowY={0.5} />
        <CamRig pos={[Math.sin(t * 0.3) * 0.4, 0.6, camZ]} look={[0, 0.8, 0]} fov={36} />
        <ambientLight intensity={0.3} />
        <Star3D p={[0, lerp(0.9, 3.2, split), 0]} s={lerp(0.5, 0.22, split)} rot={t * 0.5} spin={t} emissive={4} color="#fff0d0" />
        {Array.from({length: n}).map((_, i) => {
          const ang = (i / n) * Math.PI * 2 + t * 0.18;
          const r = lerp(0, 2.6 + (i % 3) * 0.5, split);
          const x = Math.sin(ang) * r, z = Math.cos(ang) * r * 0.7 - 0.5;
          const y = lerp(0.9, -0.4, split) + Math.sin(t * 1.3 + i * 1.7) * 0.18;
          return (
            <group key={i} position={[x, y, z]} scale={lerp(0.1, 0.95, split)} rotation={[0, -ang, 0]}>
              <mesh geometry={GHOST_GEO()}>
                <primitive object={ghost} attach="material" />
              </mesh>
            </group>
          );
        })}
      </Stage3D>
      <Words words={[{w: 'که', t: L3[0]}, {w: 'این', t: L3[1]}, {w: 'نور', t: L3[2], style: {color: '#ffe2a0', textShadow: '0 0 30px #ffb84d'}}]} size={66} top={300} weight={400} out={L3[3] - 0.15} color="#e9e4ff" />
      <GhostWord t0={L3[3]} out={L3[5] - 0.25} />
      <Words words={[{w: 'یعنی', t: L3[4]}]} size={60} top={300} weight={300} out={L3[5] - 0.25} color="#cfc8ff" />
      <EyeLayer tIn={tEye} eyeIn={eyeIn} out={S4_END - 0.3} />
      <InvisibleWords tA={L3[5]} tB={L3[6]} tC={L3[8]} out={L3[10] - 0.2} />
      <Words
        words={[{w: 'برای', t: L3[10]}, {w: 'دیگر', t: L3[11]}, {w: 'مخلوقاتی', t: L3[12], style: {color: '#ffb7a6'}}, {w: 'که', t: L3[13]}, {w: 'بعداً', t: L3[14], style: {color: '#ffd9a0'}}, {w: 'میاد', t: L3[15]}]}
        size={64} top={300} weight={500} out={S4_END - 0.3} color="#f1ecff"
      />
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

/** glowing eye (reference motif) that looks but cannot see */
const EyeLayer: React.FC<{tIn: number; eyeIn: number; out: number}> = ({tIn, eyeIn, out}) => {
  const t = useSec();
  if (t < tIn) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const blink = t > tIn + 2.2 && t < tIn + 2.5 ? Math.sin(((t - tIn - 2.2) / 0.3) * Math.PI) : 0;
  const open = eyeIn * (1 - blink);
  const look = Math.sin(t * 1.4) * 40;
  return (
    <div style={{position: 'absolute', top: 820, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o * Math.min(1, eyeIn * 1.5), transform: `scale(${0.7 + 0.3 * eyeIn})`}}>
      <svg width={760} height={420} viewBox="-380 -210 760 420" style={{overflow: 'visible', filter: 'drop-shadow(0 0 30px #ff3b5c) drop-shadow(0 0 80px #b0103a)'}}>
        <defs>
          <radialGradient id="sclera" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#fff4f4" />
            <stop offset="70%" stopColor="#ff9aa8" />
            <stop offset="100%" stopColor="#d42a4a" />
          </radialGradient>
          <clipPath id="lid">
            <path d={`M-330,0 Q0,${-190 * open} 330,0 Q0,${190 * open} -330,0Z`} />
          </clipPath>
        </defs>
        <path d={`M-330,0 Q0,${-190 * open} 330,0 Q0,${190 * open} -330,0Z`} fill="url(#sclera)" />
        <g clipPath="url(#lid)">
          <circle cx={look} cy={0} r={92} fill="#2a0610" />
          <circle cx={look} cy={0} r={92} fill="none" stroke="#ff5a74" strokeWidth={6} opacity={0.7} />
          <circle cx={look + 28} cy={-30} r={16} fill="#fff" opacity={0.9} />
        </g>
        {/* blood drip, like the reference */}
        <path d={`M150,${60 * open} C160,${110 * open + 20} 175,${140 + Math.sin(t * 2) * 10} 168,${170 + prog(t, tIn + 0.5, tIn + 3, outQuint) * 90} C160,${200 + prog(t, tIn + 0.5, tIn + 3, outQuint) * 90} 140,${150} 150,${60 * open}Z`} fill="#c0102e" opacity={open} />
      </svg>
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
