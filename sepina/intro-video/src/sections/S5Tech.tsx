import React from 'react';
import {random} from 'remotion';
import {A, C, E, spin, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {LogoCard} from '../components/LogoCard';
import {RadarRings} from '../components/Fx';
import {Placard} from '../components/Placard';
import {SectionProps, World} from './types';

/** 5 group brands framed around the central placard — no overlaps, all inside the 80px safe margin. */
export const GROUP_CARDS = [
  {src: A.group.rahyar, x: 560, y: 235, w: 340, h: 150, rot: -4},
  {src: A.group.rahyarAI, x: 1360, y: 235, w: 340, h: 150, rot: 4},
  {src: A.group.pishran, x: 430, y: 835, w: 220, h: 240, rot: 5},
  {src: A.group.zarpc, x: 960, y: 845, w: 260, h: 190, rot: -3},
  {src: A.group.kosar, x: 1490, y: 835, w: 260, h: 180, rot: 4},
];

/** ۵ · هوش مصنوعی و برندهای گروه (8.2–10.4s) */
export const S5Tech: React.FC<SectionProps> = ({pf, from, to}) => {
  const at = (n: number) => from + n;
  const held = Math.floor(pf / 2.5);
  const camX = tween(pf, [from, to], [70, -70], E.inOut);
  const rocket = tween(pf, [at(12), at(50)], [0, 1], E.in);
  const brainPulse = 1 + (held % 3 === 0 ? 0.05 : 0);
  const armSwing = Math.sin(held * 0.8) * 14;
  const flash = (s: string) => random(`${s}${held}`) > 0.5;

  return (
    <>
      <World pf={pf} from={from} to={to} push={0.07}>
        <Layer k={0.25} camX={camX} camY={0}>
          <Cutout src={A.core.neural} x={300} y={500} w={380} pf={pf} seed="s5neur" at={at(-6)} duo="cobalt" opacity={0.8} />
          <Cutout src={A.ext.brain} x={960} y={540} w={560} pf={pf} seed="s5brain" at={at(-4)} duo="cobalt" opacity={0.35} extraScale={brainPulse} />
          <Cutout src={A.core.server} x={1720} y={540} w={250} pf={pf} seed="s5serv" at={at(-2)} from="up" duo="cobalt" />
          {pf >= at(0) && <RadarRings pf={pf} x={1760} y={190} size={340} start={from} />}
          <Cutout src={A.core.radar} x={1760} y={190} w={220} pf={pf} seed="s5rad" at={at(0)} extraRot={spin(pf, 300)} />
          <Cutout src={A.ext.chip} x={170} y={170} w={190} pf={pf} seed="s5chip" at={at(2)} duo="cobalt" extraRot={spin(pf, 60)} />
        </Layer>
        <Layer k={0.55} camX={camX} camY={0}>
          <Cutout src={A.ext.arm} x={1740} y={850} w={270} pf={pf} seed="s5arm" at={at(4)} from="up" origin="40% 92%" extraRot={armSwing} />
          {flash('l1') && pf > at(8) && <Cutout src={A.ext.lightning} x={190} y={720} w={220} pf={pf} seed="s5lt1" at={at(8)} duo="crimson" />}
          {flash('l2x') && pf > at(14) && <Cutout src={A.ext.lightning} x={1650} y={380} w={200} pf={pf} seed="s5lt2" at={at(14)} rot={170} />}
          {/* rocket: diagonal launch bottom-left → top-right, behind the logo cards */}
          {pf >= at(12) && (
            <Cutout src={A.ext.rocket} x={80 + rocket * 1950} y={1080 - rocket * 1250} w={190} pf={pf} seed="s5rock" at={at(12)}
              rot={48} duo="crimson" extraScale={0.8 + rocket * 0.5} />
          )}
        </Layer>
      </World>

      {GROUP_CARDS.map((c, i) => (
        <LogoCard key={i} src={c.src} x={c.x} y={c.y} w={c.w} h={c.h} border={i % 2 ? C.crimson : C.cobalt}
          pf={pf} at={at(10 + i * 4)} seed={`s5l${i}${'x'.repeat(i % 2)}`} rot={c.rot} />
      ))}
      <Placard words={[{t: 'در'}, {t: 'لبه'}, {t: 'تکنولوژی', color: C.crimson}]} x={960} y={540} pf={pf} at={at(4)} seed="s5p" size={112} rot={-2}
        bg={C.cream} fg={C.cobalt} border={C.cobalt} />
    </>
  );
};
