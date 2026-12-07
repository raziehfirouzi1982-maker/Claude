import React from 'react';
import {A, C, E, spin, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {Turbine} from '../components/Fx';
import {Placard} from '../components/Placard';
import {SectionProps, World} from './types';

/** ۱ · صنایع سنگین (0–2s) */
export const S1Heavy: React.FC<SectionProps> = ({pf, from, to}) => {
  const at = (n: number) => from + n;
  const t = pf - from;
  const camX = tween(pf, [from, from + 64], [140, -120], E.inOut);
  const camY = tween(pf, [from, from + 64], [30, -20], E.inOut);
  const dig = Math.sin(Math.floor(pf / 2.5) * 0.9) * 5; // excavator arm digs on held frames
  const glow = 0.55 + 0.45 * Math.abs(Math.sin(Math.floor(pf / 2.5) * 1.3));
  const sun = tween(pf, [from, from + 12], [0, 1], E.outExpo);
  return (
    <>
      <World pf={pf} from={from} to={to}>
        <Layer k={0.15} camX={camX} camY={camY}>
          <div style={{position: 'absolute', left: 980, top: 430, width: 720, height: 720, borderRadius: '50%',
            transform: `translate(-50%,-50%) scale(${sun})`, opacity: 0.55,
            background: `radial-gradient(circle, ${C.crimson} 0 1.6px, transparent 2.6px) 0 0/9px 9px`}} />
          <Cutout src={A.core.cloud} x={300} y={130} w={520} pf={pf} seed="s1cl1" at={at(-8)} duo="cobalt" opacity={0.8} dx={t * 0.8} />
          <Cutout src={A.core.cloud} x={1450} y={100} w={600} pf={pf} seed="s1cl2x" at={at(-8)} duo="cobalt" opacity={0.7} flip dx={-t * 1.1} />
          <Turbine x={1500} y={250} h={300} pf={pf} speed={300} phase={10} />
          <Turbine x={1660} y={210} h={360} pf={pf} speed={260} phase={70} />
          <Turbine x={1830} y={280} h={280} pf={pf} speed={330} phase={40} />
        </Layer>
        <Layer k={0.3} camX={camX} camY={camY}>
          <Cutout src={A.ind.refinery} x={1150} y={430} w={520} pf={pf} seed="s1ref" at={at(-6)} from="up" duo="cobalt" />
          <Cutout src={A.ind.silos} x={330} y={470} w={470} pf={pf} seed="s1silo" at={at(-5)} from="up" duo="cobalt" />
          <Cutout src={A.ext.smokestack} x={800} y={400} w={380} pf={pf} seed="s1smk" at={at(-4)} from="up" duo="cobalt" />
          <Cutout src={A.ext.wind} x={1750} y={500} w={300} pf={pf} seed="s1wind" at={at(-3)} from="up" duo="cobalt" />
        </Layer>
        <Layer k={0.65} camX={camX} camY={camY}>
          <Cutout src={A.ind.crane} x={1380} y={310} w={640} pf={pf} seed="s1crane" at={at(-6)} from="down" dist={700}
            origin="50% 100%" extraRot={Math.sin(Math.floor(pf / 2.5) * 0.7) * 1.2} />
          <Cutout src={A.core.gears} x={1790} y={160} w={240} pf={pf} seed="s1g1" at={at(-4)} extraRot={spin(pf, 180)} />
          <Cutout src={A.core.gears} x={140} y={180} w={220} pf={pf} seed="s1g22" at={at(-3)} extraRot={-spin(pf, 220)} duo="crimson" />
          <div style={{position: 'absolute', left: 240, top: 700, width: 420, height: 420, borderRadius: '50%', transform: 'translate(-50%,-50%)',
            background: `radial-gradient(circle, ${C.crimson}cc, transparent 65%)`, opacity: glow}} />
          <Cutout src={A.ind.furnace} x={240} y={680} w={340} pf={pf} seed="s1furn" at={at(-2)} from="up" />
          <Cutout src={A.ind.excavator} x={780} y={790} w={540} pf={pf} seed="s1exca" at={at(2)} from="left" origin="30% 90%" extraRot={dig} />
          <Cutout src={A.ind.tanks} x={1270} y={770} w={430} pf={pf} seed="s1tank" at={at(4)} from="up" />
          <Cutout src={A.ind.lab} x={1700} y={780} w={360} pf={pf} seed="s1lab" at={at(8)} from="right" />
        </Layer>
        <Layer k={2.1} camX={camX} camY={camY}>
          <Cutout src={A.core.cloud} x={110} y={1020} w={760} pf={pf} seed="s1fgc" at={at(-8)} duo="cobalt" blur={9} jit={6} />
          <Cutout src={A.core.gears} x={1880} y={990} w={420} pf={pf} seed="s1fgg" at={at(-8)} duo="cobalt" blur={8} extraRot={spin(pf, 90)} jit={6} />
        </Layer>
      </World>
      <Placard words={[{t: '۳۰'}, {t: 'سال', color: C.crimson}]} x={640} y={350} pf={pf} at={at(6)} seed="s1p" size={190} rot={-6}
        bg={C.cream} fg={C.cobalt} border={C.cobalt} stick />
    </>
  );
};
