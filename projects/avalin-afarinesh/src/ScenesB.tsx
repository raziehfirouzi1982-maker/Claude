import React, {useMemo} from 'react';
import {AbsoluteFill} from 'remotion';
import * as THREE from 'three';
import {Extruded, FONT, Words, inCubic, inOut, lerp, outExpo, outQuint, prog, rnd, springAt, useSec, Sparkle} from './common';
import {BgGradient, CamRig, Stage3D, makePersonGeo} from './three-kit';
import {Crowd, Earth, Person, Star3D, Worlds, useFresnelMat} from './objects';
import {L} from './timing';
import {S4_END} from './ScenesA';

const L4 = L[4], L5 = L[5], L6 = L[6], L7 = L[7], L8 = L[8], L9 = L[9];
const fa = (n: number) => n.toLocaleString('fa-IR');

/* ───────────── S5: "تو غیب عالم اون‌ها رو قرار داد. اول این رو آفرید." ───────────── */
export const S5_END = 29.05;
let _pg: THREE.BufferGeometry | null = null;
const PG = () => (_pg ??= makePersonGeo(2));
export const S5: React.FC = () => {
  const t = useSec();
  const a = S4_END;
  const suck = prog(t, L4[1], L4[6], inOut); // ghosts drawn into the unseen
  const close = prog(t, L4[6] - 0.05, L4[6] + 0.35, inCubic);
  const riftOpen = prog(t, a, a + 0.8, outExpo) * (1 - close);
  const reborn = prog(t, L4[7] - 0.2, L4[7] + 0.6, outExpo);
  const ghost = useFresnelMat('#c6b6ff', 1.6, 2.4, 0.06);
  ghost.uniforms.uOpacity.value = 0.85 * (1 - prog(t, L4[5], L4[6] + 0.1, inCubic));
  const riftMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
        uniforms: {uT: {value: 0}, uO: {value: 1}},
        vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
        fragmentShader: `varying vec2 vUv; uniform float uT; uniform float uO;
          void main(){ float x=abs(vUv.x-.5)*2.; float y=abs(vUv.y-.5)*2.;
            float core=exp(-x*x*90.)*1.1 + exp(-x*x*10.)*.18; float fade=smoothstep(1.,.2,y);
            float flick=.85+.15*sin(uT*9.+vUv.y*20.);
            vec3 c=mix(vec3(.55,.45,1.),vec3(1.,.95,.9),exp(-x*x*80.));
            gl_FragColor=vec4(c*core*fade*flick*uO, core*fade*uO);}`,
      }),
    [],
  );
  riftMat.uniforms.uT.value = t;
  riftMat.uniforms.uO.value = riftOpen + close * (1 - close) * 3;
  const n = 9;
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.98} threshold={0.6} radius={0.8}>
        <BgGradient stops={[[0, '#05040f'], [0.5, '#17123a'], [0.8, '#2a1e52'], [1, '#07050f']]} glow="#3b2a8a" glowY={0.5} />
        <CamRig pos={[0, 0.6, 10.5 - prog(t, a, S5_END, inOut) * 1.5]} look={[0, 0.7, 0]} fov={36} />
        <ambientLight intensity={0.3} />
        <mesh position={[0, 0.7, -0.5]} scale={[lerp(0.2, 1.2, riftOpen), 7, 1]}>
          <planeGeometry args={[1, 1]} />
          <primitive object={riftMat} attach="material" />
        </mesh>
        {Array.from({length: n}).map((_, i) => {
          const ang = (i / n) * Math.PI * 2 + 2.7 + t * 0.18 + suck * 2.5;
          const r = (2.6 + (i % 3) * 0.5) * (1 - suck);
          const k = Math.min(1, Math.max(0, suck * 1.4 - rnd(i) * 0.4));
          const x = Math.sin(ang) * r, z = Math.cos(ang) * r * 0.7 - 0.5;
          const y = lerp(-0.4, 0.7, k) + Math.sin(t * 1.3 + i * 1.7) * 0.18;
          return (
            <group key={i} position={[x, y, z]} scale={[0.95 * (1 - k * 0.9), 0.95 * (1 + k * 1.2), 0.95]} rotation={[0, -ang, 0]}>
              <mesh geometry={PG()}>
                <primitive object={ghost} attach="material" />
              </mesh>
            </group>
          );
        })}
        {reborn > 0 && <Star3D p={[0, lerp(0.7, 0.2, reborn), 0.5]} s={0.28 * reborn} rot={t * 0.6} spin={t * 1.3} emissive={3} color="#fff1d2" />}
      </Stage3D>
      <Words words={[{w: 'تو', t: L4[0]}]} size={62} top={300} weight={300} out={L4[3] - 0.2} color="#d8d0ff" />
      <UnseenWord t0={L4[1]} out={L4[6] + 0.3} />
      <Words words={[{w: 'عالم', t: L4[2]}]} size={74} top={720} weight={300} out={L4[3] - 0.2} color="#d8d0ff" />
      <Words words={[{w: 'اون‌ها', t: L4[3]}, {w: 'رو', t: L4[4]}, {w: 'قرار', t: L4[5]}, {w: 'داد', t: L4[6], style: {color: '#ffffff', fontWeight: 900}}]} size={70} top={330} weight={400} out={L4[7] - 0.2} color="#e6e0ff" />
      <FirstBadge t0={L4[7]} rest={[{w: 'این', t: L4[8]}, {w: 'رو', t: L4[9]}, {w: 'آفرید', t: L4[10]}]} out={S5_END - 0.3} />
    </AbsoluteFill>
  );
};

/** "غیب": a dark veil slides over the word, letters leak light into the rift */
const UnseenWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const s = springAt(t, t0, {damping: 12});
  const veil = prog(t, t0 + 0.5, t0 + 1.6, inOut);
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  return (
    <div style={{position: 'absolute', top: 400, left: 0, right: 0, height: 320, display: 'flex', justifyContent: 'center', opacity: o}}>
      <div style={{position: 'relative', transform: `scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.4)}}>
        <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 260, lineHeight: 1.2, color: '#fff', direction: 'rtl', textShadow: '0 0 40px #8f7bff, 0 0 120px #5a3cff', filter: `blur(${veil * 3}px)`}}>غیب</div>
        {/* veil */}
        <div style={{position: 'absolute', top: -20, bottom: -20, left: -60, right: -60, transformOrigin: 'right', transform: `scaleX(${veil})`, background: 'linear-gradient(90deg, rgba(10,8,30,.96), rgba(30,22,70,.88) 60%, rgba(120,100,255,.25))', borderRadius: 16, boxShadow: '0 0 60px rgba(90,60,255,.4)', backdropFilter: 'blur(6px)'}} />
        {/* light leaking through the veil edge */}
        {veil > 0 && veil < 1 && <div style={{position: 'absolute', top: -20, bottom: -20, width: 6, right: `${veil * 100}%`, background: '#fff', boxShadow: '0 0 30px #b9a8ff, 0 0 70px #7c5cff'}} />}
        {veil >= 0.999 && (
          <div style={{position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 260, lineHeight: 1.2, color: 'transparent', WebkitTextStroke: '2px rgba(185,168,255,.35)', direction: 'rtl'}}>غیب</div>
        )}
      </div>
    </div>
  );
};

/** "اول": golden ordinal badge with a sparkle */
const FirstBadge: React.FC<{t0: number; rest: {w: string; t: number}[]; out: number}> = ({t0, rest, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const s = springAt(t, t0, {damping: 10, stiffness: 200});
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const ring = prog(t, t0, t0 + 1.2, outExpo);
  return (
    <div style={{position: 'absolute', top: 300, left: 0, right: 0, height: 500, opacity: o}}>
      <div style={{position: 'absolute', top: 30, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
        <div style={{position: 'relative', transform: `scale(${0.4 + 0.6 * s}) rotate(${(1 - s) * -20}deg)`}}>
          <div style={{position: 'absolute', left: '50%', top: '50%', width: 380, height: 380, marginLeft: -190, marginTop: -190, borderRadius: '50%', border: '3px solid rgba(255,214,140,.8)', transform: `scale(${0.6 + ring * 0.5}) rotate(${t * 40}deg)`, borderStyle: 'dashed', opacity: 0.8}} />
          <Extruded text="اول" size={230} face="#fff6dd" side="#b87a1a" depth={40} glow="#ffc65a" />
          <Sparkle size={110} color="#fff" glow="#ffd27a" style={{position: 'absolute', top: -30, right: -70, transform: `rotate(${t * 90}deg) scale(${s})`}} />
        </div>
      </div>
      <Words words={rest} size={64} top={360} weight={400} color="#efe8ff" />
    </div>
  );
};

/* ───────────── S6: "جز شما انسان‌ها، خدا موجودی نیافرید؟" ───────────── */
export const S6_END = 33.15;
export const S6: React.FC = () => {
  const t = useSec();
  const a = S5_END;
  const cam = prog(t, a, S6_END, inOut);
  const spot = prog(t, a, a + 0.7, outExpo);
  const coneMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
        uniforms: {uO: {value: 1}},
        vertexShader: `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
        fragmentShader: `varying vec2 vUv; uniform float uO; void main(){ float a = (1.0 - vUv.y) * 0.35 + 0.05; gl_FragColor = vec4(vec3(1.0,.55,.5)*a*uO, a*uO);}`,
      }),
    [],
  );
  coneMat.uniforms.uO.value = spot;
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.84} threshold={0.68} radius={0.7}>
        <BgGradient stops={[[0, '#050001'], [0.55, '#2a0208'], [0.75, '#5a0712'], [1, '#100103']]} glow="#7a0a1a" glowY={0.66} />
        <CamRig pos={[Math.sin(t * 0.4) * 0.6, 1.4, lerp(8.5, 7.2, cam)]} look={[0, 0.2, 0]} fov={34} />
        <ambientLight intensity={0.15} />
        <spotLight position={[0, 6, 0.5]} angle={0.35} penumbra={0.6} intensity={180 * spot} color="#ffd1c8" />
        <mesh position={[0, 2.6, 0]}>
          <cylinderGeometry args={[0.15, 1.5, 6, 48, 1, true]} />
          <primitive object={coneMat} attach="material" />
        </mesh>
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[30, 64]} />
          <meshStandardMaterial color="#3a0610" roughness={0.35} metalness={0.4} />
        </mesh>
        <Person p={[0, 0, 0]} s={0.75} color="#ffe2dc" emissive="#ff2a40" ei={0.35} ry={Math.sin(t * 0.7) * 0.4} />
      </Stage3D>
      <Words words={[{w: 'جز', t: L5[0]}, {w: 'شما', t: L5[1]}]} size={66} top={290} weight={300} out={S6_END - 0.25} color="#ffd9d4" />
      <HumansWord t0={L5[2]} out={S6_END - 0.25} />
      <Words words={[{w: 'خدا', t: L5[3]}, {w: 'موجودی', t: L5[4]}, {w: 'نیافرید', t: L5[5], style: {color: '#ff6a7a'}}]} size={64} top={1345} weight={500} out={S6_END - 0.25} color="#ffe6e3" />
      <QMark t0={L5[5]} out={S6_END - 0.2} />
    </AbsoluteFill>
  );
};

const HumansWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const s = springAt(t, t0, {damping: 12});
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  return (
    <div style={{position: 'absolute', top: 380, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: o * Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * 50}px)`, perspective: 1100}}>
      <Extruded text="انسان‌ها" size={170} face="#fff2ef" side="#8a0a1e" depth={34} rx={8} ry={Math.sin(t * 0.8) * 8} glow="#ff3a52" />
    </div>
  );
};

/** giant extruded question mark that swings in */
const QMark: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.1) return null;
  const s = springAt(t, t0 - 0.1, {damping: 8, stiffness: 140});
  const o = 1 - prog(t, out, out + 0.25, inCubic);
  return (
    <div style={{position: 'absolute', top: 560, right: 150, perspective: 1000, opacity: o * Math.min(1, s * 2)}}>
      <Extruded text="؟" size={420} face="#ff4a5e" side="#4a0010" depth={70} layers={22} ry={-50 + 50 * s + Math.sin(t * 1.5) * 14} rx={Math.sin(t * 1.1) * 6} glow="#ff2a40" style={{transform: `scale(${0.3 + 0.7 * s})`}} />
    </div>
  );
};

/* ───────────── S7: "هزار هزار موجود آدم‌گونه آفریده." ───────────── */
export const S7_END = 37.2;
export const S7: React.FC = () => {
  const t = useSec();
  const a = S6_END;
  const g1 = prog(t, L6[0], L6[0] + 0.9, outQuint) * 3.2;
  const g2 = prog(t, L6[1], L6[4] + 0.8, inOut) * 26;
  const crane = prog(t, a, S7_END, inOut);
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.77} threshold={0.73} radius={0.6}>
        <BgGradient stops={[[0, '#080008'], [0.45, '#3a0a2a'], [0.7, '#a33a3a'], [0.85, '#ffb27a'], [1, '#2a0a1a']]} glow="#ff6a4a" glowY={0.72} />
        <CamRig pos={[0, lerp(3.2, 14, crane), lerp(10, 21, crane)]} look={[0, lerp(0.4, -1, crane), lerp(0, -8, crane)]} fov={34} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-3, 6, 4]} intensity={1.8} color="#ffe0d0" />
        <hemisphereLight args={['#ffb08a', '#2a0010', 0.8]} />
        <mesh position={[0, -0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[80, 64]} />
          <meshStandardMaterial color="#2a0612" roughness={0.6} />
        </mesh>
        <Person p={[0, 0, 0]} s={0.75} color="#ffe2dc" emissive="#ff2a40" ei={0.35} />
        <Crowd count={2500} spacing={1.1} grow={g1 + g2} color="#ffd0c0" emissive="#c2203a" />
      </Stage3D>
      <CounterWords t1={L6[0]} t2={L6[1]} out={L6[2] - 0.15} />
      <Words words={[{w: 'موجود', t: L6[2]}]} size={66} top={300} weight={300} out={S7_END - 0.3} color="#ffe2d6" />
      <HumanoidWord t0={L6[3]} out={S7_END - 0.3} />
      <Words words={[{w: 'آفریده', t: L6[4]}]} size={66} top={640} weight={500} out={S7_END - 0.3} color="#ffe2d6" />
    </AbsoluteFill>
  );
};

/** "هزار × هزار" counter rolling to a million */
const CounterWords: React.FC<{t1: number; t2: number; out: number}> = ({t1, t2, out}) => {
  const t = useSec();
  if (t < t1 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s1 = springAt(t, t1, {damping: 11});
  const s2 = springAt(t, t2, {damping: 9, stiffness: 220});
  const cnt = Math.round(1000 * Math.pow(1000, prog(t, t2 + 0.1, t2 + 0.55, inOut)));
  return (
    <div style={{position: 'absolute', top: 290, left: 0, right: 0, height: 420, opacity: o, direction: 'rtl', textAlign: 'center', fontFamily: FONT}}>
      <div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 28}}>
        <span style={{fontWeight: 900, fontSize: 150, color: '#fff', textShadow: '0 0 40px #ff6a4a', transform: `scale(${s1})`, display: 'inline-block'}}>هزار</span>
        <span style={{fontWeight: 300, fontSize: 110, color: '#ffb27a', opacity: s2, transform: `rotate(${(1 - s2) * 180}deg) scale(${s2})`, display: 'inline-block'}}>×</span>
        <span style={{fontWeight: 900, fontSize: 150, color: '#fff', textShadow: '0 0 40px #ff6a4a', transform: `translateY(${(1 - s2) * -90}px) scale(${s2})`, opacity: Math.min(1, s2 * 1.5), display: 'inline-block'}}>هزار</span>
      </div>
      <div style={{fontWeight: 700, fontSize: 86, color: '#ffd7b0', marginTop: 4, opacity: prog(t, t2 + 0.05, t2 + 0.3), fontVariantNumeric: 'tabular-nums', letterSpacing: 2, textShadow: '0 0 30px #ff7a3a'}}>{fa(cnt)}</div>
    </div>
  );
};

/** "آدم‌گونه": the word multiplies into a receding crowd of copies */
const HumanoidWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s = springAt(t, t0, {damping: 12});
  const mult = prog(t, t0 + 0.15, t0 + 1.1, outQuint);
  const copies = 7;
  return (
    <div style={{position: 'absolute', top: 400, left: 0, right: 0, height: 240, opacity: o}}>
      {Array.from({length: copies}).map((_, i) => {
        const k = i / (copies - 1);
        const side = i % 2 ? 1 : -1;
        const off = Math.ceil(i / 2);
        return (
          <div key={i} style={{position: 'absolute', inset: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 160, direction: 'rtl', lineHeight: 1.3,
            color: i === 0 ? '#fff' : 'transparent', WebkitTextStroke: i === 0 ? undefined : '2px rgba(255,180,150,.55)',
            transform: `translate(${side * off * 120 * mult}px, ${-off * 24 * mult}px) scale(${(i === 0 ? 1 : 1 - off * 0.16) * (0.6 + 0.4 * s)})`,
            opacity: i === 0 ? Math.min(1, s * 1.4) : mult * (1 - k * 0.5), zIndex: copies - i,
            textShadow: i === 0 ? '0 0 30px #ff6a4a, 0 0 90px #ff3a2a' : undefined, filter: i === 0 ? undefined : `blur(${off * 0.8}px)`}}>
            آدم‌گونه
          </div>
        );
      })}
    </div>
  );
};

/* ───────────── S8: "هزاران هزار عالم آفرید خدا." ───────────── */
export const S8_END = 41.75;
export const S8: React.FC = () => {
  const t = useSec();
  const a = S7_END;
  const back = prog(t, a, S8_END, inOut);
  const reveal = prog(t, a + 0.1, L7[2] + 0.6, Easing2) * 1.2;
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.8} threshold={0.68} radius={0.65}>
        <BgGradient stops={[[0, '#030805'], [0.5, '#0d1d14'], [0.8, '#183024'], [1, '#050a07']]} glow="#2a4a36" glowY={0.5} />
        <CamRig pos={[Math.sin(t * 0.25) * 2, 0.5, lerp(9, 30, back)]} look={[0, 0, -6]} fov={38} roll={Math.sin(t * 0.3) * 0.05} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[-4, 5, 6]} intensity={2} color="#ffe6d8" />
        <pointLight position={[0, 0, 6]} intensity={30} color="#ff9a8a" />
        <Worlds n={90} reveal={reveal} t={t} />
      </Stage3D>
      <Words words={[{w: 'هزاران', t: L7[0]}, {w: 'هزار', t: L7[1]}]} size={92} top={290} weight={900} out={S8_END - 0.3} color="#ffe9e2" glow="rgba(255,120,100,.6)" />
      <OrbitWord t0={L7[2]} out={S8_END - 0.3} />
      <Words words={[{w: 'آفرید', t: L7[3]}, {w: 'خدا', t: L7[4], style: {color: '#ffd6a0'}}]} size={64} top={1330} weight={400} out={S8_END - 0.3} color="#f4ece8" />
    </AbsoluteFill>
  );
};
const Easing2 = (x: number) => x * x * (3 - 2 * x);

/** "عالم" with smaller worlds orbiting on tilted rings */
const OrbitWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s = springAt(t, t0, {damping: 11});
  const n = 10;
  return (
    <div style={{position: 'absolute', top: 560, left: 0, right: 0, height: 360, opacity: o, perspective: 900}}>
      <div style={{position: 'absolute', inset: 0, transformStyle: 'preserve-3d', transform: 'rotateX(68deg)'}}>
        {Array.from({length: n}).map((_, i) => {
          const ang = (i / n) * 360 + t * 50;
          return (
            <div key={i} style={{position: 'absolute', left: '50%', top: '50%', fontFamily: FONT, fontWeight: 700, fontSize: 40, color: '#ffb7a6', direction: 'rtl',
              transform: `translate(-50%,-50%) rotateZ(${ang}deg) translateX(${360 * s}px) rotateZ(${-ang}deg) rotateX(-68deg)`, opacity: s * 0.85, textShadow: '0 0 14px #ff7a6a', whiteSpace: 'nowrap'}}>
              عالم
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', transform: `scale(${0.5 + 0.5 * s})`, opacity: Math.min(1, s * 1.4)}}>
        <Extruded text="عالم" size={210} face="#fff3ee" side="#9a2a2a" depth={36} glow="#ff7a6a" ry={Math.sin(t) * 10} />
      </div>
    </div>
  );
};

/* ───────────── S9: "خدای متعال اول زمین را آفرید، بعد خلقت‌های دیگر را انجام داد." ───────────── */
export const S9_END = 47.7;
export const S9: React.FC = () => {
  const t = useSec();
  const a = S8_END;
  const starIn = prog(t, a, L8[2], inOut);
  const burst = prog(t, L8[2], L8[2] + 0.3, outExpo);
  const asm = prog(t, L8[0], L8[5] + 0.4, inOut);
  const others = prog(t, L8[6], L8[11] + 0.3, outQuint);
  const moonA = -1.2 + others * 3.2 + t * 0.2;
  return (
    <AbsoluteFill>
      <Stage3D bloom={0.84} threshold={0.68} radius={0.7}>
        <BgGradient stops={[[0, '#01030a'], [0.5, '#061230'], [0.8, '#0b1f4a'], [1, '#02050f']]} glow="#1b3c8a" glowY={0.58} />
        <CamRig pos={[0, 0.2, lerp(7.2, 8.6, prog(t, a, S9_END, inOut))]} look={[0, -0.5, 0]} fov={34} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-4, 3, 5]} intensity={2.4} color="#fff3e0" />
        <directionalLight position={[5, -2, -3]} intensity={1.2} color="#4fb6ff" />
        {starIn < 1 && <Star3D p={[lerp(2.0, 0, starIn), lerp(3.2, -1.0, starIn), 0.5]} s={0.16} rot={t * 2} spin={t * 3} emissive={3} />}
        {burst > 0 && burst < 1 && (
          <mesh position={[0, -1.0, 0]} scale={0.2 + burst * 3}>
            <ringGeometry args={[0.95, 1, 64]} />
            <meshBasicMaterial color="#cfe8ff" transparent opacity={1 - burst} toneMapped={false} />
          </mesh>
        )}
        {asm > 0 && <Earth p={[0, -1.0, 0]} s={0.8} ry={t * 0.3} a={asm} glow={0.13} />}
        {others > 0 && (
          <>
            <mesh position={[Math.cos(moonA) * 2.0, -1.0 + Math.sin(moonA) * 0.5, Math.sin(moonA) * 1.2]} scale={0.24 * others}>
              <icosahedronGeometry args={[1, 1]} />
              <meshStandardMaterial color="#cfd6e6" flatShading roughness={0.9} />
            </mesh>
            <mesh position={[-1.6, 1.0, -3]} scale={0.55 * others}>
              <icosahedronGeometry args={[1, 2]} />
              <meshBasicMaterial color="#ffcf7a" toneMapped={false} />
            </mesh>
            <mesh position={[0, -1.0, 0]} rotation={[1.25, 0.2, 0]} scale={others}>
              <torusGeometry args={[2.0, 0.008, 6, 128]} />
              <meshBasicMaterial color="#9fd0ff" toneMapped={false} transparent opacity={0.7} />
            </mesh>
            {Array.from({length: 26}).map((_, i) => {
              const k = Math.min(1, Math.max(0, others * 1.6 - rnd(i * 2.2) * 0.6));
              return (
                <mesh key={i} position={[(rnd(i) - 0.5) * 5, -0.2 + rnd(i * 3) * 2.6, -1 - rnd(i * 5) * 3]} scale={0.035 * k * (1 + rnd(i * 7))}>
                  <octahedronGeometry args={[1, 0]} />
                  <meshBasicMaterial color={i % 2 ? '#ffffff' : '#ffd9a0'} toneMapped={false} />
                </mesh>
              );
            })}
          </>
        )}
      </Stage3D>
      <Words words={[{w: 'خدای', t: L8[0]}, {w: 'متعال', t: L8[1], style: {color: '#ffd98a'}}]} size={66} top={290} weight={400} out={L8[2] - 0.15} color="#e6eeff" />
      <EarthWord tFirst={L8[2]} t0={L8[3]} rest={[{w: 'را', t: L8[4]}, {w: 'آفرید', t: L8[5]}]} out={L8[6] - 0.2} />
      <Words
        words={[{w: 'بعد', t: L8[6]}, {w: 'خلقت‌های', t: L8[7], style: {color: '#ffd98a', fontWeight: 900}}, {w: 'دیگر', t: L8[8], style: {color: '#ffd98a', fontWeight: 900}}, {w: 'را', t: L8[9]}, {w: 'انجام', t: L8[10]}, {w: 'داد', t: L8[11]}]}
        size={76} top={300} weight={400} out={S9_END - 0.3} color="#eef3ff"
      />
    </AbsoluteFill>
  );
};

/** "اول" + "زمین": heavy earth-filled extruded word that drops with squash */
const EarthWord: React.FC<{tFirst: number; t0: number; rest: {w: string; t: number}[]; out: number}> = ({tFirst, t0, rest, out}) => {
  const t = useSec();
  if (t < tFirst - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const f = springAt(t, tFirst, {damping: 11, stiffness: 200});
  const drop = prog(t, t0 - 0.05, t0 + 0.22, inCubic);
  const land = springAt(t, t0 + 0.22, {damping: 7, stiffness: 260});
  const squash = t > t0 + 0.22 ? (1 - land) * 0.35 : 0;
  return (
    <div style={{position: 'absolute', top: 270, left: 0, right: 0, height: 560, opacity: o}}>
      <div style={{position: 'absolute', top: 0, left: 0, right: 0, textAlign: 'center', fontFamily: FONT, fontWeight: 300, fontSize: 80, color: '#ffe9b0', direction: 'rtl', opacity: Math.min(1, f * 1.5), transform: `scale(${0.6 + 0.4 * f})`, textShadow: '0 0 30px #ffb84d'}}>
        اول
      </div>
      {t >= t0 - 0.05 && (
        <div style={{position: 'absolute', top: 110, left: 0, right: 0, display: 'flex', justifyContent: 'center', transformOrigin: '50% 100%',
          transform: `translateY(${(1 - drop) * -500}px) scale(${1 + squash * 0.6}, ${1 - squash})`, perspective: 1000}}>
          <Extruded text="زمین" size={250} face="#2fd189" side="#123a8f" depth={50} layers={20} rx={12} glow="rgba(80,200,255,.6)"
            faceStyle={{backgroundImage: 'linear-gradient(160deg,#9ff7d0 0%,#2fd189 30%,#e9c58a 50%,#1c5fd6 70%,#123a8f 100%)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', filter: 'drop-shadow(0 0 20px rgba(80,200,255,.5))'}} />
        </div>
      )}
      <Words words={rest} size={64} top={430} weight={400} color="#eef3ff" />
    </div>
  );
};

/* ───────────── S10: "این اول‌آفرینشه دلالت بر اهمیت این جایی می‌کنه که خدا می‌خواد اتفاقات بعدی رو رقم بزنه." ───────────── */
export const S10_END = 61.0;
export const S10: React.FC = () => {
  const t = useSec();
  const a = S9_END;
  const push = prog(t, a, 52, inOut);
  const beam = prog(t, L9[4] - 0.1, L9[4] + 0.5, outExpo);
  const pin = springAt(t, L9[6], {damping: 9, stiffness: 180});
  const paths = prog(t, L9[11], L9[13] + 0.6, outQuint);
  const finale = prog(t, 56.2, 58.2, inOut);
  const fadeEnd = prog(t, 60.2, 61, inOut);
  const arcs = useMemo(
    () =>
      Array.from({length: 7}).map((_, i) => {
        const end = new THREE.Vector3((rnd(i * 3) - 0.5) * 6, 1.5 + rnd(i * 5) * 2.5, -1 - rnd(i) * 3);
        const start = new THREE.Vector3(0.0, 0.75, 0.4);
        const mid = start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 1.2, 0.5));
        return new THREE.QuadraticBezierCurve3(start, mid, end);
      }),
    [],
  );
  return (
    <AbsoluteFill style={{opacity: 1 - fadeEnd}}>
      <Stage3D bloom={0.88} threshold={0.68} radius={0.7}>
        <BgGradient stops={[[0, '#01030a'], [0.5, '#061230'], [0.8, '#0b1f4a'], [1, '#02050f']]} glow="#1b3c8a" glowY={0.58} />
        <CamRig pos={[Math.sin(t * 0.15) * 0.6, lerp(0.2, 0.4, push), lerp(8.6, 7.0, push) + finale * 1.0]} look={[0, -0.5, 0]} fov={34} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[-4, 3, 5]} intensity={2.4} color="#fff3e0" />
        <directionalLight position={[5, -2, -3]} intensity={1.2} color="#4fb6ff" />
        <group position={[0, -1.0, 0]}>
          <Earth p={[0, 0, 0]} s={0.8} ry={t * 0.3} glow={0.13 + beam * 0.04} />
          {/* beam from above onto "this place" */}
          {beam > 0 && (
            <mesh position={[0, 0.8 + 3, 0.42]} rotation={[0.25, 0, 0]} scale={[beam * (1 - finale), 1, beam * (1 - finale)]}>
              <cylinderGeometry args={[0.015, 0.07, 6, 24, 1, true]} />
              <meshBasicMaterial color="#fff4d0" transparent opacity={0.12} toneMapped={false} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
          )}
          {/* ripples */}
          {beam > 0 &&
            [0, 1, 2].map((i) => {
              const k = ((t - L9[4]) * 0.7 + i / 3) % 1;
              return (
                <mesh key={i} position={[0, 0.7, 0.43]} rotation={[-1.0, 0, 0]} scale={0.08 + k * 0.45}>
                  <ringGeometry args={[0.9, 1, 48]} />
                  <meshBasicMaterial color="#ffe6a0" transparent opacity={(1 - k) * 0.5 * beam} toneMapped={false} side={THREE.DoubleSide} />
                </mesh>
              );
            })}
          {/* pin */}
          {t > L9[6] - 0.1 && (
            <group position={[0, 0.82 + (1 - pin) * 1.5, 0.4]} rotation={[-0.45, t * 1.5, 0]} scale={0.22 * Math.min(1, pin * 1.2)}>
              <mesh position={[0, 1.1, 0]}>
                <sphereGeometry args={[0.55, 24, 24]} />
                <meshStandardMaterial color="#ff5a4a" emissive="#ff2a1a" emissiveIntensity={1.4} />
              </mesh>
              <mesh position={[0, 0.35, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.38, 1.1, 24]} />
                <meshStandardMaterial color="#ff5a4a" emissive="#ff2a1a" emissiveIntensity={1.2} />
              </mesh>
            </group>
          )}
          {/* future paths */}
          {paths > 0 &&
            arcs.map((c, i) => {
              const k = Math.min(1, Math.max(0, paths * 1.4 - i * 0.06));
              const pts = c.getPoints(40).slice(0, Math.max(2, Math.floor(41 * k)));
              const head = pts[pts.length - 1];
              return (
                <group key={i}>
                  <mesh>
                    <tubeGeometry args={[new THREE.CatmullRomCurve3(pts), 40, 0.012, 6, false]} />
                    <meshBasicMaterial color={i % 2 ? '#9ff7ff' : '#ffe6a0'} toneMapped={false} transparent opacity={0.85 * (1 - finale)} />
                  </mesh>
                  <mesh position={head} scale={0.05 * (1 - finale)}>
                    <sphereGeometry args={[1, 10, 10]} />
                    <meshBasicMaterial color="#ffffff" toneMapped={false} />
                  </mesh>
                </group>
              );
            })}
        </group>
        {/* finale: the guide star settles above the world */}
        {finale > 0 && <Star3D p={[lerp(2.0, 0.0, finale), lerp(2.8, 0.6, finale) + Math.sin(t * 1.5) * 0.04 * finale, 0.3]} s={0.17} rot={t * 0.6} spin={Math.sin(t) * 0.5} emissive={3} />}
      </Stage3D>
      <Words words={[{w: 'این', t: L9[0]}, {w: 'اول‌آفرینش', t: L9[1], style: {color: '#ffd98a', fontWeight: 900}}, {w: 'دلالت', t: L9[2]}, {w: 'بر', t: L9[3]}]} size={72} top={290} weight={400} out={L9[4] - 0.2} color="#eef3ff" />
      <ImportanceWord t0={L9[4]} out={L9[7] + 0.3} />
      <Words words={[{w: 'این', t: L9[5]}, {w: 'جایی', t: L9[6], style: {color: '#ff7a6a', fontWeight: 900}}, {w: 'می‌کنه', t: L9[7]}]} size={70} top={590} weight={400} out={L9[8] - 0.15} color="#eef3ff" />
      <Words words={[{w: 'که', t: L9[8]}, {w: 'خدا', t: L9[9], style: {color: '#ffd98a'}}, {w: 'می‌خواد', t: L9[10]}]} size={70} top={290} weight={400} out={L9[11] - 0.15} color="#eef3ff" />
      <Words words={[{w: 'اتفاقات', t: L9[11], style: {color: '#9ff7ff', fontWeight: 900}}, {w: 'بعدی', t: L9[12], style: {color: '#9ff7ff', fontWeight: 900}}, {w: 'رو', t: L9[13]}]} size={88} top={290} weight={400} out={56.0} color="#eef3ff" />
      <WriteWord t0={L9[14]} />
    </AbsoluteFill>
  );
};

/** "اهمیت": heartbeat pulses */
const ImportanceWord: React.FC<{t0: number; out: number}> = ({t0, out}) => {
  const t = useSec();
  if (t < t0 - 0.05 || t > out + 0.4) return null;
  const o = 1 - prog(t, out, out + 0.3, inCubic);
  const s = springAt(t, t0, {damping: 9, stiffness: 220});
  const beat = Math.max(0, Math.sin((t - t0) * 7)) ** 8;
  return (
    <div style={{position: 'absolute', top: 290, left: 0, right: 0, height: 300, display: 'flex', justifyContent: 'center', alignItems: 'center', opacity: o}}>
      {[0, 1, 2].map((i) => {
        const k = ((t - t0) * 0.8 + i / 3) % 1;
        return <div key={i} style={{position: 'absolute', width: 420, height: 420, borderRadius: '50%', border: '4px solid #ffd98a', opacity: (1 - k) * 0.7 * s, transform: `scale(${0.4 + k * 1.3})`}} />;
      })}
      <div style={{fontFamily: FONT, fontWeight: 900, fontSize: 200, color: '#fff8e6', direction: 'rtl', transform: `scale(${(0.5 + 0.5 * s) * (1 + beat * 0.06)})`, textShadow: `0 0 ${30 + beat * 40}px #ffc65a, 0 0 120px #ff9a2a`}}>اهمیت</div>
    </div>
  );
};

/** "رقم بزنه": written by a glowing pen, right→left, then the final hold */
const WriteWord: React.FC<{t0: number}> = ({t0}) => {
  const t = useSec();
  if (t < t0 - 0.05) return null;
  const w = prog(t, t0 - 0.05, t0 + 1.0, Easing2);
  const fill = prog(t, t0 + 0.7, t0 + 1.4, outQuint);
  const lift = prog(t, 56.0, 57.4, inOut);
  return (
    <div style={{position: 'absolute', top: lerp(470, 360, lift), left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `scale(${lerp(1, 0.78, lift)})`}}>
      <div style={{position: 'relative', fontFamily: FONT, fontWeight: 900, fontSize: 210, direction: 'rtl', lineHeight: 1.3, whiteSpace: 'nowrap'}}>
        <span style={{color: 'transparent', WebkitTextStroke: '3px #ffe6a0', clipPath: `inset(0 0 0 ${(1 - w) * 100}%)`, filter: 'drop-shadow(0 0 10px #ffc65a)'}}>رقم بزنه</span>
        <span style={{position: 'absolute', inset: 0, color: '#fffaf0', opacity: fill, textShadow: '0 0 30px #ffc65a, 0 0 100px #ff9a2a', clipPath: `inset(0 0 0 ${(1 - w) * 100}%)`}}>رقم بزنه</span>
        {w > 0 && w < 1 && <Sparkle size={80} color="#fff" glow="#ffd27a" style={{position: 'absolute', top: 120, left: `${(1 - w) * 100}%`, transform: `translate(-50%,-50%) rotate(${t * 300}deg)`}} />}
        {/* underline stroke */}
        <div style={{position: 'absolute', bottom: 10, right: 0, height: 6, width: `${prog(t, t0 + 0.9, t0 + 1.5, outQuint) * 100}%`, background: 'linear-gradient(270deg,#ffe6a0,#ff9a2a)', borderRadius: 3, boxShadow: '0 0 20px #ffc65a'}} />
      </div>
    </div>
  );
};
export {lerp, outExpo};
