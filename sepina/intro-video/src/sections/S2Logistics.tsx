import React from 'react';
import {random} from 'remotion';
import {A, C, E, fa, spin, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {Lane} from '../components/Fx';
import {Placard} from '../components/Placard';
import {SectionProps, World} from './types';

/** vehicle shudder: re-rolled every 3 frames (10fps) like a hand-animated cut-out */
const shudder = (seed: string, f: number, amp = 6) => (random(`${seed}${Math.floor(f / 3)}`) - 0.5) * 2 * amp;

/** ۲ · لجستیک و مقیاس (2–4s) */
export const S2Logistics: React.FC<SectionProps> = ({pf, from, to}) => {
  const at = (n: number) => from + n;
  const f10 = Math.floor(pf / 3) * 3; // vehicles advance on 10fps steps
  const drive = (a: number, b: number) => tween(f10, [from + a, from + b], [0, 1], E.inOut);
  const camX = tween(pf, [from, to], [-90, 90], E.inOut);
  const count = tween(pf, [at(10), at(34)], [0, 35000], E.outQuint);

  const train = drive(-4, 62);
  const van = drive(4, 56);
  const truck = drive(0, 64);
  const ship = drive(-6, 64);
  const fork = drive(10, 60);

  return (
    <>
      <World pf={pf} from={from} to={to} push={0.05}>
        <Layer k={0.2} camX={camX} camY={0}>
          <Cutout src={A.core.cloud} x={260} y={120} w={480} pf={pf} seed="s2c1" at={at(-8)} duo="cobalt" opacity={0.75} dx={(pf - from) * 2.2} />
          <Cutout src={A.core.cloud} x={1000} y={90} w={420} pf={pf} seed="s2c2x" at={at(-8)} duo="cobalt" opacity={0.6} flip dx={-(pf - from) * 1.6} />
          <Cutout src={A.core.cloud} x={1720} y={140} w={520} pf={pf} seed="s2c3" at={at(-8)} duo="cobalt" opacity={0.7} dx={-(pf - from) * 2.6} />
          <Cutout src={A.ext.ship} x={2050 - ship * 1300} y={440} w={460} pf={pf} seed="s2ship" at={at(-8)} duo="cobalt"
            dy={Math.sin(Math.floor(pf / 3) * 1.4) * 7} extraRot={Math.sin(Math.floor(pf / 3) * 1.1) * 2} />
        </Layer>
        <Layer k={0.45} camX={camX} camY={0}>
          <Cutout src={A.ext.compass} x={1720} y={330} w={210} pf={pf} seed="s2comp" at={at(2)} extraRot={spin(pf, 200)} shadow />
          <Cutout src={A.ext.compass} x={180} y={360} w={160} pf={pf} seed="s2comp2x" at={at(6)} extraRot={-spin(pf, 260)} duo="cobalt" />
          <Lane y={612} pf={pf} at={at(-6)} />
          <Lane y={805} pf={pf} at={at(-4)} />
          <Lane y={985} pf={pf} at={at(-2)} />
          <Cutout src={A.core.truck} x={2200 - drive(-6, 50) * 2700} y={585} w={250} pf={pf} seed="s2tk2" at={at(-8)} duo="cobalt" dy={shudder('tk2', pf, 3)} />
          <Cutout src={A.ind.boxes} x={230} y={640} w={230} pf={pf} seed="s2box" at={at(12)} from="drop" shadow />
        </Layer>
        <Layer k={0.8} camX={camX} camY={0}>
          <Cutout src={A.ext.train} x={-220 + train * 2600} y={530} w={760} pf={pf} seed="s2train" at={at(-8)} duo="cobalt" dy={shudder('tr', pf, 3)} jit={2} />
          <Cutout src={A.ext.forklift} x={2050 - fork * 900} y={720} w={260} pf={pf} seed="s2fork" at={at(8)} dy={shudder('fk', pf, 5)} />
          <Cutout src={A.core.van} x={-140 + van * 2300} y={740} w={380} pf={pf} seed="s2van" at={at(2)} dy={shudder('vn', pf)} extraRot={shudder('vnr', pf, 1.5)} jit={2} />
        </Layer>
        <Layer k={1.2} camX={camX} camY={0}>
          <Cutout src={A.core.truck} x={2080 - truck * 2600} y={910} w={480} pf={pf} seed="s2truck" at={at(-2)} dy={shudder('tk', pf)} extraRot={shudder('tkr', pf, 1.5)} jit={2} />
        </Layer>
      </World>
      <Placard words={[{t: `${fa(count)}+`}, {t: 'کاربر', color: C.cream}]} x={960} y={250} pf={pf} at={at(8)} seed="s2p" size={120} rot={3}
        bg={C.crimson} fg={C.cream} border={C.cream} />
    </>
  );
};
