import React from 'react';
import {random} from 'remotion';
import {A, C, E, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {LogoCard} from '../components/LogoCard';
import {Placard} from '../components/Placard';

const LOGOS: {src: string; w: number; h: number; border: string}[] = [
  {src: A.clients.digikala, w: 250, h: 200, border: C.crimson},
  {src: A.group.rahyar, w: 340, h: 150, border: C.cobalt},
  {src: A.clients.damdaran, w: 250, h: 190, border: C.cobalt},
  {src: A.group.pishran, w: 210, h: 230, border: C.crimson},
  {src: A.clients.petrovostok, w: 230, h: 220, border: C.crimson},
  {src: A.group.rahyarAI, w: 340, h: 150, border: C.cobalt},
  {src: A.clients.mci, w: 240, h: 210, border: C.cobalt},
  {src: A.group.zarpc, w: 250, h: 190, border: C.crimson},
  {src: A.clients.sepashahr, w: 220, h: 240, border: C.cobalt},
  {src: A.group.kosar, w: 250, h: 180, border: C.crimson},
];

const T0 = 74; // beat start (local frames are relative to the composition)

/** Radar rings: crimson concentric rings pulsing out of the eye (reference's surveillance motif). */
const RadarRings: React.FC<{pf: number; x: number; y: number}> = ({pf, x, y}) => (
  <svg width={600} height={600} style={{position: 'absolute', left: x - 300, top: y - 300}}>
    {[0, 1, 2, 3].map((i) => {
      const ph = ((pf - T0) / 18 + i / 4) % 1;
      const e = 1 - Math.pow(1 - Math.max(0, ph), 3);
      return (
        <circle key={i} cx={300} cy={300} r={40 + e * 250} fill="none" stroke={C.crimson}
          strokeWidth={14 * (1 - e) + 2} opacity={(1 - e) * 0.9} />
      );
    })}
    <circle cx={300} cy={300} r={36} fill="none" stroke={C.crimson} strokeWidth={10} />
  </svg>
);

/** Beat 2 (2.5 → 5s): ecosystem of client + group logos orbiting a central placard; peak energy. */
export const Beat2Ecosystem: React.FC<{pf: number; camX: number; camY: number}> = ({pf, camX, camY}) => {
  const orbit = tween(pf, [T0, 150], [0, 14], E.inOut); // ellipse turns slowly
  const tick = Math.floor(pf / 2.5) * 20;
  const hand = tween(pf, [T0 + 30, T0 + 42], [0, 1], E.outExpo);
  const crowdBob = (i: number) => (Math.floor(pf / 2.5) % 2 ? -8 : 6) * (i % 2 ? 1 : -1);
  const flash = (seed: string) => random(`${seed}${Math.floor(pf / 2.5)}`) > 0.45;

  return (
    <>
      {/* back layer: tech */}
      <Layer k={0.3} camX={camX} camY={camY}>
        <Cutout src={A.core.neural} x={420} y={200} w={460} pf={pf} seed="neur" at={T0 - 6} duo="cobalt" opacity={0.85} />
        <Cutout src={A.core.server} x={1800} y={470} w={300} pf={pf} seed="serv" at={T0 - 6} from="up" duo="cobalt" />
        <Cutout src={A.core.radar} x={1700} y={150} w={260} pf={pf} seed="rad1" at={T0 - 6} extraRot={tick} />
        <Cutout src={A.ext.globe} x={150} y={520} w={300} pf={pf} seed="glob" at={T0 - 6} duo="cobalt" extraRot={-tick * 0.5} />
        <Cutout src={A.ext.chip} x={1240} y={170} w={200} pf={pf} seed="chip1" at={T0 - 6} duo="cobalt" />
      </Layer>

      {/* eye + radar rings: crimson focal point */}
      <Layer k={0.55} camX={camX} camY={camY}>
        {pf >= T0 - 4 && <RadarRings pf={pf} x={960} y={190} />}
        <Cutout src={A.ext.eye} x={960} y={190} w={300} pf={pf} seed="eye" at={T0 - 6} />
      </Layer>

      {/* orbit of logo cards */}
      <Layer k={0.85} camX={camX} camY={camY}>
        {LOGOS.map((l, i) => {
          const ang = ((-72 + i * 36 + orbit) * Math.PI) / 180;
          const x = 960 + 730 * Math.cos(ang);
          const y = 500 + 345 * Math.sin(ang);
          return (
            <LogoCard key={i} src={l.src} x={x} y={y} w={l.w} h={l.h} border={l.border} pf={pf}
              at={T0 + 2 + i * 3} seed={`logo${i}${'x'.repeat(i % 2)}`} rot={(random(`r${i}`) - 0.5) * 22} />
          );
        })}
      </Layer>

      {/* collage accents */}
      <Layer k={1.1} camX={camX} camY={camY}>
        {flash('lt1') && pf > T0 + 10 && (
          <Cutout src={A.ext.lightning} x={1560} y={300} w={260} pf={pf} seed="lt1" at={T0 + 10} duo="crimson" />
        )}
        {flash('lt2x') && pf > T0 + 18 && (
          <Cutout src={A.ext.lightning} x={330} y={330} w={220} pf={pf} seed="lt2x" at={T0 + 18} rot={160} />
        )}
        <Cutout src={A.ext.megaphone} x={230} y={800} w={360} pf={pf} seed="mega" at={T0 + 8} from="left"
          rot={-12} extraRot={Math.floor(pf / 2.5) % 2 ? 4 : -4} extraScale={Math.floor(pf / 2.5) % 2 ? 1.04 : 1} />
        <Cutout src={A.ext.hand} x={-400 + hand * 760} y={520} w={420} pf={pf} seed="hand" at={T0 + 30} rot={-4} />
        <Cutout src={A.ext.rocket} x={1640} y={760 - tween(pf, [T0 + 20, 150], [0, 160], E.in)} w={200} pf={pf}
          seed="rock" at={T0 + 20} from="up" duo="crimson" />
      </Layer>

      {/* central placard */}
      <Placard
        words={[{t: 'اکوسیستم'}, {t: 'سپینا', color: C.crimson}]}
        x={960} y={500} pf={pf} at={T0 + 38} seed="p4" size={118} rot={-3}
        bg={C.cream} fg={C.cobalt} border={C.cobalt}
      />

      {/* foreground crowd — crimson duotone, bobbing like the reference rally */}
      <Layer k={1.8} camX={camX} camY={camY}>
        {[0, 1, 2, 3].map((i) => (
          <Cutout key={i} src={A.core.crowd} x={160 + i * 540} y={1050 + crowdBob(i)} w={640} pf={pf}
            seed={`crowd${i}`} at={T0 - 6 + i} from="up" dist={500} duo="crimson" flip={i % 2 === 1} blur={i % 2 ? 2 : 0} />
        ))}
      </Layer>
    </>
  );
};
