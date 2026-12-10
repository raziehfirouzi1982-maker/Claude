import React from 'react';
import {A, C, E, pop, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {LogoCard} from '../components/LogoCard';
import {RadarRings, SoundWaves} from '../components/Fx';
import {SectionProps, World} from './types';

/** 5 client cards in one clean row — measured so no card overlaps another or the 80px safe margin. */
export const CLIENT_CARDS = [
  {src: A.clients.digikala, x: 330, rot: -5},
  {src: A.clients.damdaran, x: 645, rot: 4},
  {src: A.clients.petrovostok, x: 960, rot: -3},
  {src: A.clients.mci, x: 1275, rot: 5},
  {src: A.clients.sepashahr, x: 1590, rot: -4},
];

/** ۴ · اعتماد مشتریان (6–8.2s) */
export const S4Clients: React.FC<SectionProps> = ({pf, from, to}) => {
  const at = (n: number) => from + n;
  const held = Math.floor(pf / 2.5);
  const camX = tween(pf, [from, to], [-50, 50], E.inOut);
  // eye zoom-punches three times
  const punches = [4, 24, 44].map((n) => (pf >= at(n) ? 1 - pop(pf, at(n), {damping: 7, stiffness: 260, mass: 0.6}) : 0));
  const eyeScale = 1 + punches.reduce((a, b) => a + Math.abs(b), 0) * 0.5;
  const megaPulse = held % 2 ? 1.08 : 0.97;
  const hand = tween(pf, [at(26), at(36)], [0, 1], E.outExpo);
  const handTap = pf > at(36) ? (held % 2 ? 10 : -6) : 0;
  const bob = (i: number) => ((held + i) % 3 === 0 ? -26 : (held + i) % 3 === 1 ? 4 : -10);

  return (
    <>
      <World pf={pf} from={from} to={to} push={0.05}>
        <Layer k={0.25} camX={camX} camY={0}>
          <div style={{position: 'absolute', left: 960, top: 230, width: 900, height: 900, borderRadius: '50%', transform: 'translate(-50%,-50%)',
            background: `repeating-conic-gradient(${C.crimson}22 0 6deg, transparent 6deg 18deg)`}} />
          {pf >= at(-2) && <RadarRings pf={pf} x={960} y={230} size={560} start={from} />}
          <Cutout src={A.ext.eye} x={960} y={230} w={290} pf={pf} seed="s4eye" at={at(-4)} extraScale={eyeScale} />
        </Layer>
      </World>

      {/* clean logo row (HUD: outside camera so nothing drifts into neighbours or frame edges) */}
      {CLIENT_CARDS.map((c, i) => (
        <LogoCard key={i} src={c.src} x={c.x} y={505} w={260} h={200} border={i % 2 ? C.cobalt : C.crimson}
          pf={pf} at={at(8 + i * 4)} seed={`s4l${i}${'x'.repeat(i % 2)}`} rot={c.rot} />
      ))}

      <Cutout src={A.ext.megaphone} x={235} y={770} w={290} pf={pf} seed="s4mega" at={at(4)} from="left" rot={-10}
        extraScale={megaPulse} extraRot={held % 2 ? 3 : -3} />
      {pf >= at(8) && <SoundWaves x={360} y={720} pf={pf} />}
      <Cutout src={A.ext.hand} x={-420 + hand * 1080} y={800 + handTap * 0.3} w={360} pf={pf} seed="s4hand" at={at(26)} rot={-6} dx={handTap} />

      {/* crowd jumps on stop-motion beats */}
      {[0, 1, 2, 3].map((i) => (
        <Cutout key={i} src={A.core.crowd} x={170 + i * 530} y={1095 + bob(i)} w={620} pf={pf} seed={`s4cr${i}`} at={at(-6 + i)} from="up" dist={400}
          duo="crimson" flip={i % 2 === 1} />
      ))}
    </>
  );
};
