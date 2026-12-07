import React from 'react';
import {A, C, E, fa, tween} from '../theme';
import {Cutout, Layer} from '../components/Cutout';
import {Placard} from '../components/Placard';

/** Beat 1 (0 → 2.5s): industries + data explosion, multi-layer parallax, kinetic placards. */
export const Beat1Industries: React.FC<{pf: number; camX: number; camY: number}> = ({pf, camX, camY}) => {
  // ratchet gears: 15° per held frame (stop-motion tick, never a smooth linear spin)
  const tick = Math.floor(pf / 2.5) * 15;
  // vehicles: accelerate across frame (ease-in-out, not linear)
  const van = tween(pf, [6, 70], [0, 1], E.inOut);
  const truck = tween(pf, [14, 76], [0, 1], E.inOut);
  const count = tween(pf, [22, 40], [0, 35000], E.outExpo);
  const cloudDrift = tween(pf, [0, 76], [0, 1], E.inOut);
  const sun = tween(pf, [0, 14], [0, 1], E.outExpo);

  return (
    <>
      {/* FAR — cobalt duotone skyline */}
      <Layer k={0.15} camX={camX} camY={camY}>
        <div
          style={{
            position: 'absolute', left: 960, top: 430, width: 700, height: 700, borderRadius: '50%',
            transform: `translate(-50%,-50%) scale(${sun})`,
            background: `radial-gradient(circle, ${C.crimson} 0 1.6px, transparent 2.6px) 0 0/9px 9px`,
            opacity: 0.55,
          }}
        />
        <Cutout src={A.core.cloud} x={300 + cloudDrift * 80} y={140} w={520} pf={pf} seed="cl1" at={-6} from="pop" duo="cobalt" opacity={0.8} />
        <Cutout src={A.core.cloud} x={1500 - cloudDrift * 120} y={110} w={620} pf={pf} seed="cl2x" at={-6} from="pop" duo="cobalt" opacity={0.75} flip />
        <Cutout src={A.core.cloud} x={940 + cloudDrift * 60} y={60} w={420} pf={pf} seed="cl3" at={-6} from="pop" duo="cobalt" opacity={0.6} />
      </Layer>
      <Layer k={0.3} camX={camX} camY={camY}>
        <Cutout src={A.ext.skyscraper} x={1560} y={360} w={250} pf={pf} seed="sky" at={-6} from="up" duo="cobalt" />
        <Cutout src={A.ind.refinery} x={1120} y={420} w={500} pf={pf} seed="ref1" at={-6} from="up" duo="cobalt" />
        <Cutout src={A.ind.silos} x={330} y={460} w={480} pf={pf} seed="silo" at={-4} from="up" duo="cobalt" />
        <Cutout src={A.ext.smokestack} x={760} y={400} w={420} pf={pf} seed="smk1" at={-5} from="up" duo="cobalt" />
        <Cutout src={A.ext.wind} x={1830} y={430} w={300} pf={pf} seed="wind" at={-4} from="up" duo="cobalt" />
      </Layer>

      {/* MID — industries in original halftone */}
      <Layer k={0.6} camX={camX} camY={camY}>
        <Cutout src={A.ind.crane} x={1380} y={300} w={620} pf={pf} seed="crane" at={-6} from="down" dist={900} />
        <Cutout src={A.core.oilRig} x={560} y={320} w={360} pf={pf} seed="rig1" at={-5} from="down" dist={900} />
        <Cutout src={A.core.gears} x={1770} y={170} w={250} pf={pf} seed="gear1" at={-4} extraRot={tick} />
        <Cutout src={A.core.gears} x={120} y={190} w={210} pf={pf} seed="gear22" at={-5} extraRot={-tick} duo="crimson" />
        <Cutout src={A.ind.furnace} x={170} y={640} w={330} pf={pf} seed="furn" at={-6} from="up" />
        <Cutout src={A.ind.tanks} x={880} y={690} w={470} pf={pf} seed="tank1" at={-4} from="up" />
        <Cutout src={A.ind.lab} x={1660} y={690} w={400} pf={pf} seed="lab" at={-3} from="right" />
        <Cutout src={A.ind.excavator} x={500} y={760} w={520} pf={pf} seed="exca1" at={-2} from="left" />
        <Cutout src={A.ind.boxes} x={1250} y={800} w={300} pf={pf} seed="box" at={0} from="drop" />
      </Layer>

      {/* DATA stickers */}
      <Layer k={0.9} camX={camX} camY={camY}>
        <Cutout src={A.core.barcode} x={1090} y={130} w={260} pf={pf} seed="bar1" at={9} rot={-8} shadow />
        <Cutout src={A.ext.kpi} x={720} y={170} w={230} pf={pf} seed="kpi" at={11} rot={6} shadow extraRot={Math.sin(pf / 3) * 6} />
        <Cutout src={A.core.growth} x={1740} y={500} w={270} pf={pf} seed="grow1" at={13} rot={5} shadow />
        <Cutout src={A.ext.candle} x={260} y={330} w={300} pf={pf} seed="cand" at={15} rot={-6} shadow />
        <Cutout src={A.ext.calculator} x={1540} y={890} w={220} pf={pf} seed="calc1" at={17} rot={10} shadow />
        <Cutout src={A.ext.coins} x={700} y={940} w={260} pf={pf} seed="coin" at={19} rot={-5} shadow />
        <Cutout src={A.ext.arrow} x={1010} y={470} w={240} pf={pf} seed="arrow1" at={24} rot={0} shadow duo="crimson" />
      </Layer>

      {/* NEAR — moving vehicles & logistics */}
      <Layer k={1.25} camX={camX} camY={camY}>
        <Cutout src={A.ext.ship} x={1500} y={990} w={500} pf={pf} seed="ship" at={-4} from="right" dist={900} duo="cobalt" />
        <Cutout src={A.ext.forklift} x={300 - van * 120} y={960} w={300} pf={pf} seed="fork1" at={1} from="up" />
        <Cutout src={A.core.van} x={-250 + van * 2400} y={890} w={420} pf={pf} seed="van" at={0} from="pop" jit={5} />
        <Cutout src={A.core.truck} x={2250 - truck * 2700} y={985} w={470} pf={pf} seed="truck1" at={14} from="pop" jit={5} />
      </Layer>

      {/* PLACARDS — kinetic Persian typography */}
      <Placard
        words={[{t: '۳۰'}, {t: 'سال', color: C.crimson}]}
        x={640} y={340} pf={pf} at={3} seed="p1" size={190} rot={-7}
        bg={C.cream} fg={C.cobalt} border={C.cobalt} stick
      />
      <Placard
        words={[{t: `${fa(count)}+`}, {t: 'کاربر', color: C.cream}]}
        x={1330} y={560} pf={pf} at={22} seed="p2x" size={112} rot={5}
        bg={C.crimson} fg={C.cream} border={C.cream} stick
      />
      <Placard
        words={[{t: 'از'}, {t: 'پیچیدگی'}, {t: 'تا'}, {t: 'شکوفایی', bg: C.crimson}]}
        x={940} y={830} pf={pf} at={38} seed="p3" size={92} rot={-2} stagger={4}
        bg={C.cobalt} fg={C.cream} border={C.cream}
      />

      {/* FOREGROUND — out-of-focus depth layer */}
      <Layer k={2.1} camX={camX} camY={camY}>
        <Cutout src={A.core.cloud} x={130} y={1010} w={760} pf={pf} seed="fgc" at={-6} duo="cobalt" blur={9} opacity={0.95} jit={6} />
        <Cutout src={A.core.gears} x={1880} y={980} w={440} pf={pf} seed="fgg" at={-6} duo="cobalt" blur={8} extraRot={tick * 0.5} jit={6} />
      </Layer>
    </>
  );
};
