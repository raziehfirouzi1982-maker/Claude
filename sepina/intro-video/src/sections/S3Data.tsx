import React from 'react';
import {A, C, E, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {Placard} from '../components/Placard';
import {SectionProps, World} from './types';

/** ۳ · انفجار داده و مالی (4–6s): dense rapid pops, magnifier audit sweep. Placard kept inside 80px safe margin. */
export const S3Data: React.FC<SectionProps> = ({pf, from, to}) => {
  const at = (n: number) => from + n;
  const held = Math.floor(pf / 2.5);
  const camX = tween(pf, [from, to], [60, -60], E.inOut);
  const camY = tween(pf, [from, to], [-20, 20], E.inOut);
  // magnifier sweeps along an arc across the data wall
  const sw = tween(pf, [at(10), at(56)], [0, 1], E.inOut);
  const mx = 260 + sw * 1400;
  const my = 470 - Math.sin(sw * Math.PI) * 170;
  const buzz = held % 2 ? 4 : -4;

  const items: {src: string; x: number; y: number; w: number; n: number; rot: number; extra?: number; duo?: 'cobalt' | 'crimson'}[] = [
    {src: A.core.growth, x: 290, y: 250, w: 280, n: 0, rot: -6},
    {src: A.ext.kpi, x: 680, y: 210, w: 230, n: 2, rot: 5, extra: Math.sin(held * 1.7) * 14},
    {src: A.ext.candle, x: 1110, y: 230, w: 320, n: 4, rot: -4},
    {src: A.core.barcode, x: 1580, y: 200, w: 270, n: 6, rot: 7},
    {src: A.ext.ledger, x: 280, y: 590, w: 300, n: 8, rot: 6},
    {src: A.ext.pie, x: 640, y: 560, w: 250, n: 10, rot: -5},
    {src: A.ext.laptop, x: 1000, y: 540, w: 380, n: 12, rot: 2},
    {src: A.ext.phone, x: 1370, y: 560, w: 170, n: 14, rot: -8, extra: buzz},
    {src: A.ext.calculator, x: 1680, y: 560, w: 240, n: 16, rot: 8},
    {src: A.ext.coins, x: 1720, y: 900, w: 230, n: 18, rot: -6},
    {src: A.ext.arrow, x: 200, y: 900, w: 190, n: 20, rot: 0, duo: 'crimson'},
  ];

  return (
    <>
      <World pf={pf} from={from} to={to} push={0.08}>
        <Layer k={0.2} camX={camX} camY={camY}>
          <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: 0.35}}>
            {Array.from({length: 9}).map((_, i) => (
              <line key={i} x1={0} x2={1920} y1={120 + i * 110} y2={120 + i * 110} stroke={C.cobalt} strokeWidth={2} strokeDasharray="6 10" />
            ))}
          </svg>
          <Cutout src={A.core.dashboard} x={960} y={330} w={760} pf={pf} seed="s3dash" at={at(-8)} duo="cobalt" opacity={0.35} />
        </Layer>
        <Layer k={0.7} camX={camX} camY={camY}>
          {items.map((it, i) => (
            <Cutout key={i} src={it.src} x={it.x} y={it.y} w={it.w} pf={pf} seed={`s3i${i}${'x'.repeat(i % 2)}`} at={at(it.n - 4)}
              rot={it.rot} extraRot={it.extra ?? 0} shadow duo={it.duo} />
          ))}
        </Layer>
        <Layer k={1.1} camX={camX} camY={camY}>
          <Cutout src={A.ext.magnifier} x={mx} y={my} w={300} pf={pf} seed="s3mag" at={at(8)} rot={-15 + sw * 30} extraScale={1 + Math.sin(sw * Math.PI) * 0.12} />
        </Layer>
      </World>
      <Placard
        words={[{t: 'از'}, {t: 'پیچیدگی'}, {t: 'تا'}, {t: 'شکوفایی', bg: C.crimson}]}
        x={960} y={860} pf={pf} at={at(18)} seed="s3p" size={80} rot={-2} stagger={4}
        bg={C.cobalt} fg={C.cream} border={C.cream}
      />
    </>
  );
};
