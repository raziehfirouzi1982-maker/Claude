import React from 'react';
import {AbsoluteFill, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame, interpolate, Easing, spring} from 'remotion';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import '@fontsource/vazirmatn/900.css';
import '@fontsource/noto-nastaliq-urdu/700.css';

const FPS = 30;
const NAVY = '#243447', TEAL = '#2EC4B6', GOLD = '#E9B44C', INK = '#0b0f14';
const FONT = 'Vazirmatn';
const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const outQuint = Easing.bezier(0.22, 1, 0.36, 1);
const inCubic = Easing.bezier(0.55, 0, 1, 0.45);
const useT = () => useCurrentFrame() / FPS;
const pad4 = (n: number) => String(n).padStart(4, '0');

// ---------- word animations ----------
const blurIn = (t: number, s: number, d = 0.36) => {
  const p = interpolate(t, [s, s + d], [0, 1], {...cl, easing: outExpo});
  return {opacity: p, filter: `blur(${(1 - p) * 12}px)`, transform: `translateY(${(1 - p) * 26}px) scale(${0.94 + 0.06 * p})`};
};
const slam = (t: number, s: number) => {
  const sp = spring({frame: (t - s) * FPS, fps: FPS, config: {damping: 16, stiffness: 150, mass: 0.8}});
  const o = interpolate(t, [s, s + 0.08], [0, 1], cl);
  return {opacity: o, filter: `blur(${(1 - Math.min(1, sp)) * 10}px)`, transform: `scale(${1.45 - 0.45 * sp})`};
};
const flipIn = (t: number, s: number) => {
  const sp = spring({frame: (t - s) * FPS, fps: FPS, config: {damping: 12, stiffness: 150, mass: 0.8}});
  const o = interpolate(t, [s, s + 0.1], [0, 1], cl);
  return {opacity: o, transform: `perspective(900px) rotateY(${(1 - sp) * -160}deg) scale(${0.6 + 0.4 * sp})`};
};
const popIn = (t: number, s: number) => {
  const sp = spring({frame: (t - s) * FPS, fps: FPS, config: {damping: 10, stiffness: 220, mass: 0.6}});
  return {opacity: interpolate(t, [s, s + 0.06], [0, 1], cl), transform: `scale(${sp})`};
};
const exitStyle = (t: number, e: number) => {
  const p = interpolate(t, [e, e + 0.24], [0, 1], {...cl, easing: inCubic});
  return {opacity: 1 - p, filter: `blur(${p * 14}px)`, transform: `translateY(${-p * 40}px)`};
};
const Word: React.FC<{t: number; s: number; mode?: 'blur' | 'slam' | 'pop' | 'flip'; style?: React.CSSProperties; children: React.ReactNode}> = ({t, s, mode = 'blur', style, children}) => {
  const st = mode === 'slam' ? slam(t, s) : mode === 'pop' ? popIn(t, s) : mode === 'flip' ? flipIn(t, s) : blurIn(t, s);
  return <span style={{display: 'inline-block', willChange: 'transform', ...st, ...style}}>{children}</span>;
};
// keyword with highlighter sweeping right->left behind it
const Keyword: React.FC<{t: number; s: number; text: string; color: string; size: number; textColor?: string}> = ({t, s, text, color, size, textColor = NAVY}) => {
  const bar = interpolate(t, [s - 0.02, s + 0.34], [0, 1], {...cl, easing: outQuint});
  return (
    <span style={{position: 'relative', display: 'inline-block', padding: '0 22px'}}>
      <span style={{position: 'absolute', right: 0, left: 0, top: '38%', bottom: '4%', background: color, borderRadius: 14, transform: `scaleX(${bar})`, transformOrigin: 'right center'}} />
      <Word t={t} s={s} mode="slam" style={{position: 'relative', fontSize: size, fontWeight: 900, color: textColor, whiteSpace: 'nowrap'}}>{text}</Word>
    </span>
  );
};
const Badge: React.FC<{t: number; s: number; n: string}> = ({t, s, n}) => {
  const st = flipIn(t, s); const ring = interpolate(t, [s + 0.05, s + 0.6], [0, 1], {...cl, easing: outExpo});
  return (
    <div style={{position: 'absolute', right: 58, top: 246, width: 172, height: 172, ...st}}>
      <svg width={172} height={172} style={{position: 'absolute', inset: 0}}>
        <circle cx={86} cy={86} r={80} fill={TEAL} />
        <circle cx={86} cy={86} r={84} fill="none" stroke={NAVY} strokeWidth={3} strokeDasharray={`${528 * ring} 600`} transform="rotate(-90 86 86)" />
      </svg>
      <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: FONT, fontWeight: 900, fontSize: 118, color: NAVY, lineHeight: 1, paddingTop: 10}}>{n}</div>
    </div>
  );
};
const ctxStyle: React.CSSProperties = {fontFamily: FONT, fontWeight: 800, fontSize: 64, color: NAVY, lineHeight: 1.15, direction: 'rtl'};
const subStyle: React.CSSProperties = {fontFamily: FONT, fontWeight: 500, fontSize: 48, color: '#3b4a5c', direction: 'rtl', lineHeight: 1.3};

type WT = [string, number];
const Line: React.FC<{t: number; words: WT[]; style?: React.CSSProperties; gap?: number}> = ({t, words, style, gap = 16}) => (
  <div style={{display: 'flex', flexDirection: 'row', direction: 'rtl', gap, flexWrap: 'wrap', ...style}}>
    {words.map(([w, s], i) => <Word key={i} t={t} s={s}>{w}</Word>)}
  </div>
);

// ---------- scene title blocks ----------
const SceneTitle: React.FC<{t: number; n: string; ns: number; ctx: WT[]; kw: {text: string; s: number; color: string}; enter: number; exit: number; kwSize?: number; pre?: WT[]; sub?: React.ReactNode; swap?: {at: number; node: React.ReactNode}}> = ({t, n, ns, ctx, kw, enter, exit, kwSize = 124, pre, sub, swap}) => {
  if (t < enter - 0.1 || t > exit + 0.4) return null;
  const ex = exitStyle(t, exit);
  const swapOut = swap ? exitStyle(t, swap.at - 0.26) : {};
  return (
    <AbsoluteFill style={{...ex}}>
      <Badge t={t} s={ns} n={n} />
      <div style={{position: 'absolute', right: 252, top: 250, width: 760, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', direction: 'rtl', gap: 6}}>
        <Line t={t} words={ctx} style={ctxStyle} />
        <div style={{...(swap && t > swap.at - 0.3 ? swapOut : {}), display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0}}>
          {pre && <Line t={t} words={pre} style={{...subStyle, marginTop: 6}} gap={12} />}
          <div style={{marginTop: 4, marginRight: -22}}><Keyword t={t} s={kw.s} text={kw.text} color={kw.color} size={kwSize} /></div>
        </div>
        {swap && t > swap.at - 0.05 && <div style={{marginTop: -170}}>{swap.node}</div>}
      </div>
      {sub}
    </AbsoluteFill>
  );
};

// ---------- logo geometry (measured from the product decal) ----------
const C = 0.886, P = 0.986, SL = 0.5;
const pieces: {pts: number[][]; key: string; order: number}[] = [];
for (let i = 0; i < 3; i++) {
  const x = i * P;
  pieces.push({key: `u${i}`, order: i, pts: [[x + SL, -1], [x + SL + C, -1], [x + C, -0.035], [x, -0.035]]});
  pieces.push({key: `l${i}`, order: i, pts: [[x, 0.035], [x + C, 0.035], [x + SL + C, 1], [x + SL, 1]]});
}
const RX = 4.66;
pieces.push({key: 'au', order: 4, pts: [[RX, -1], [RX + C, -1], [RX + C + SL, -0.035], [RX + SL, -0.035]]});
pieces.push({key: 'al', order: 4, pts: [[RX + SL, 0.035], [RX + C + SL, 0.035], [RX + C, 1], [RX, 1]]});
const SUN = {cx: 3.86, rT: 0.82, rO: 0.66, rI: 0.52, n: 14};
const sunD = (() => {
  let d = ''; const N = SUN.n * 32;
  for (let j = 0; j <= N; j++) { const a = (j / N) * Math.PI * 2; const tt = 1 - Math.abs(((j / N) * SUN.n % 1) * 2 - 1); const r = SUN.rO + (SUN.rT - SUN.rO) * Math.max(0, (tt - 0.35) / 0.65); d += `${j ? 'L' : 'M'}${(SUN.cx + Math.cos(a) * r).toFixed(4)} ${(Math.sin(a) * r).toFixed(4)}`; }
  d += 'Z'; const ri = SUN.rI; d += `M${SUN.cx + ri} 0 A${ri} ${ri} 0 1 0 ${SUN.cx - ri} 0 A${ri} ${ri} 0 1 0 ${SUN.cx + ri} 0Z`; return d;
})();

const LOGO: Record<string, number[]> = {u0: [38, 329, 273, 196], u1: [234, 330, 277, 195], u2: [432, 330, 277, 195], u3: [964, 330, 281, 195], sun: [649, 342, 376, 377], l0: [38, 532, 273, 196], l1: [234, 532, 277, 196], l2: [432, 532, 277, 196], l3: [964, 532, 281, 196], w_arman: [176, 801, 293, 155], w_samane: [461, 801, 357, 155], w_rahvar: [810, 801, 294, 155]};
const LNAVY = '#2E2D79', LORANGE = '#F3A634';
const LogoScene: React.FC<{t: number}> = ({t}) => {
  const s0 = 41.6;
  if (t < s0) return null;
  const lt = t - s0;
  const S = 0.74, CX = 641.5, CY = 528, X0 = 540, Y0 = 770;
  const pos = (k: string) => { const [x, y, w, h] = LOGO[k]; return {left: X0 + (x - CX) * S, top: Y0 + (y - CY) * S, width: w * S, height: h * S}; };
  const iris = interpolate(lt, [0.15, 0.85], [0, 1450], {...cl, easing: Easing.inOut(Easing.cubic)});
  const piece = (k: string, start: number, dx: number, dy: number, rot: number) => {
    const sp = spring({frame: (t - start) * FPS, fps: FPS, config: {damping: 14, stiffness: 120, mass: 0.9}});
    const o = interpolate(t, [start, start + 0.12], [0, 1], cl);
    return <Img key={k} src={staticFile(`logo/${k}.png`)} style={{position: 'absolute', ...pos(k), opacity: o, transform: `translate(${(1 - sp) * dx}px, ${(1 - sp) * dy}px) rotate(${(1 - sp) * rot}deg) scale(${0.6 + 0.4 * sp})`}} />;
  };
  const sunSp = spring({frame: (t - 42.32) * FPS, fps: FPS, config: {damping: 11, stiffness: 140, mass: 0.8}});
  const sunRot = (1 - sunSp) * -200 + Math.max(0, t - 42.32) * 7;
  const glow = interpolate(t, [42.6, 43.1, 44.0], [0, 0.85, 0.45], cl) + 0.08 * Math.sin(t * 2.2);
  const breathe = 1 + 0.01 * Math.sin(lt * 1.5);
  const push = interpolate(lt, [0, 6.4], [1.0, 1.045], cl);
  const wm = (k: string, s: number) => { const st = blurIn(t, s, 0.42); return <Img key={k} src={staticFile(`logo/${k}.png`)} style={{position: 'absolute', ...pos(k), ...st}} />; };
  const shineX = interpolate(t, [45.9, 46.9], [-300, 1400], {...cl, easing: Easing.inOut(Easing.cubic)});
  return (
    <AbsoluteFill style={{opacity: interpolate(t, [41.6, 42.05], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)})}}>
      <AbsoluteFill style={{background: 'radial-gradient(90% 60% at 50% 42%, #ffffff 0%, #f4f6f9 60%, #e3e8ef 100%)'}}>
        <AbsoluteFill style={{transform: `scale(${push * breathe})`}}>
          {/* sun glow */}
          <div style={{position: 'absolute', left: pos('sun').left - 120, top: pos('sun').top - 120, width: pos('sun').width + 240, height: pos('sun').height + 240, borderRadius: '50%', background: `radial-gradient(circle, rgba(243,166,52,${0.42 * glow}) 0%, rgba(243,166,52,0) 65%)`}} />
          {piece('u0', 41.95, -520, -260, -35)}{piece('l0', 42.02, -520, 260, 35)}
          {piece('u1', 42.07, -430, -300, -28)}{piece('l1', 42.14, -430, 300, 28)}
          {piece('u2', 42.19, -340, -340, -22)}{piece('l2', 42.26, -340, 340, 22)}
          {piece('u3', 42.45, 520, -280, 30)}{piece('l3', 42.52, 520, 280, -30)}
          <Img src={staticFile('logo/sun.png')} style={{position: 'absolute', ...pos('sun'), opacity: interpolate(t, [42.32, 42.45], [0, 1], cl), transform: `rotate(${sunRot}deg) scale(${sunSp})`}} />
          {wm('w_rahvar', 42.08)}{wm('w_samane', 42.86)}{wm('w_arman', 43.44)}
          {/* shine band over everything (subtle) */}
          <div style={{position: 'absolute', top: 480, left: shineX, width: 160, height: 680, transform: 'skewX(-20deg)', background: 'linear-gradient(90deg, rgba(255,255,255,0), rgba(255,255,255,0.55), rgba(255,255,255,0))', mixBlendMode: 'screen'}} />
          <div style={{position: 'absolute', top: 1150, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 34, direction: 'rtl', fontFamily: 'Noto Nastaliq Urdu', fontWeight: 700, fontSize: 88, color: LNAVY}}>
            <Word t={t} s={44.14} mode="pop">برق</Word><Word t={t} s={44.84} mode="pop">همیشه</Word><Word t={t} s={45.52} mode="pop">همراه</Word>
          </div>
          <div style={{position: 'absolute', top: 1385, left: 540 - 200, width: 400, height: 7, borderRadius: 4, background: LORANGE, transform: `scaleX(${interpolate(t, [45.75, 46.45], [0, 1], {...cl, easing: outExpo})})`, transformOrigin: 'right center'}} />
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ---------- main ----------
export const Main: React.FC = () => {
  const frame = useCurrentFrame(); const t = frame / FPS;
  const in3D = t < 21.97 || (t >= 24.33 && t < 42.1);
  const seqF = Math.min(frame, 1262);
  // footage: centred on the man + bags (tracked keys in source px), never upscaled below 1x
  const ftT = 0.2 + (t - 21.45) * 0.72;
  const fk = [[0.2, 292, 840, 760], [1.0, 304, 856, 768], [1.8, 276, 920, 920], [2.6, 250, 960, 1120], [3.4, 264, 1030, 1380], [3.7, 266, 1045, 1420]];
  const lerpK = (i: number) => interpolate(ftT, fk.map(k => k[0]), fk.map(k => k[i]), {...cl, easing: Easing.inOut(Easing.sin)});
  const fcx = lerpK(1), fcy = lerpK(2), fh = lerpK(3);
  const fs = Math.max(1.0, Math.min(1.22, 1150 / fh));
  const ftx = 540 - fs * fcx;
  const fty = Math.max(1920 - fs * 1920, Math.min(0, 900 - fs * fcy));
  const ftIn = interpolate(t, [21.45, 21.97], [0, 1], {...cl, easing: Easing.inOut(Easing.cubic)});
  const ftOut = interpolate(t, [24.33, 24.85], [1, 0], {...cl, easing: Easing.inOut(Easing.cubic)});
  const ftOp = Math.min(ftIn, ftOut);
  const ftActive = t >= 21.45 && t < 24.86;
  return (
    <AbsoluteFill style={{background: '#e9edf2'}}>
      {in3D && <Img src={staticFile(`seq/f_${pad4(seqF)}.jpg`)} style={{width: 1080, height: 1920}} />}
      {ftActive && (
        <AbsoluteFill style={{opacity: ftOp, filter: `blur(${(1 - ftIn) * 14}px)`}}>
          <Sequence from={Math.round(21.45 * FPS)} layout="none">
            <AbsoluteFill style={{overflow: 'hidden', background: '#2a2f26'}}>
              <OffthreadVideo src={staticFile('footage.mp4')} startFrom={6} playbackRate={0.72} muted style={{position: 'absolute', width: 1080, height: 1920, transform: `scale(2.0)`, transformOrigin: '20% 45%', filter: 'blur(38px) brightness(0.92) saturate(1.1)'}} />
              <OffthreadVideo src={staticFile('footage.mp4')} startFrom={6} playbackRate={0.72} muted style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0', transform: `translate(${ftx}px, ${fty}px) scale(${fs})`, WebkitMaskImage: 'linear-gradient(90deg, transparent 0px, black 70px)', maskImage: 'linear-gradient(90deg, transparent 0px, black 70px)'}} />
            </AbsoluteFill>
          </Sequence>
        </AbsoluteFill>
      )}
      {ftActive && <AbsoluteFill style={{opacity: ftOp, background: 'linear-gradient(180deg, rgba(10,20,35,.6) 0%, rgba(10,20,35,0) 34%)'}} />}

      {/* ---- INTRO ---- */}
      {t < 7.1 && (
        <AbsoluteFill style={{...exitStyle(t, 6.62)}}>
          <div style={{position: 'absolute', top: 238, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'baseline', gap: 26, direction: 'rtl', fontFamily: FONT, fontWeight: 900, lineHeight: 1}}>
            <Word t={t} s={0.4} mode="slam" style={{fontSize: 250, color: TEAL, textShadow: `0 6px 0 ${NAVY}`}}>۴</Word>
            <Word t={t} s={0.68} mode="slam" style={{fontSize: 172, color: NAVY}}>مزیت</Word>
          </div>
          <div style={{position: 'absolute', top: 512, left: 0, right: 0, display: 'flex', justifyContent: 'center'}}>
            <div style={{display: 'flex', gap: 14, direction: 'rtl', background: NAVY, color: '#fff', borderRadius: 999, padding: '8px 34px 14px', fontFamily: FONT, fontWeight: 700, fontSize: 46, ...popIn(t, 1.0)}}>
              <Word t={t} s={1.04}>نسخه‌ی</Word><Word t={t} s={1.8}>جدید</Word>
            </div>
          </div>
          <Line t={t} words={[['مجموعه‌ی', 2.4], ['برق', 3.14], ['خورشیدی', 3.74], ['قابل‌حمل', 4.4]]} style={{position: 'absolute', top: 606, left: 40, right: 40, justifyContent: 'center', fontFamily: FONT, fontWeight: 800, fontSize: 58, color: NAVY}} gap={14} />
          <div style={{position: 'absolute', top: 684, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 14, direction: 'rtl', alignItems: 'center', fontFamily: FONT}}>
            <Word t={t} s={5.38} style={{fontSize: 50, fontWeight: 700, color: NAVY}}>ویژه‌ی</Word>
            <Word t={t} s={5.86} mode="pop" style={{fontSize: 54, fontWeight: 900, color: GOLD, background: NAVY, borderRadius: 16, padding: '2px 22px 8px'}}>۴۰ وات</Word>
          </div>
        </AbsoluteFill>
      )}

      {/* ---- 1: folding panel ---- */}
      <SceneTitle t={t} n="۱" ns={7.12} enter={7.1} exit={15.72}
        ctx={[['صفحه‌ی', 7.86], ['خورشیدی', 8.58]]} kw={{text: 'تاشو', s: 10.44, color: TEAL}}
        sub={t > 12.0 ? <div style={{position: 'absolute', right: 58, top: 520, ...subStyle, display: 'flex', gap: 12, direction: 'rtl'}}>
          <Word t={t} s={12.16} style={{fontWeight: 900, color: NAVY}}>فضای</Word><Word t={t} s={12.42} style={{fontWeight: 900, color: NAVY}}>کمتر</Word>
          <Word t={t} s={13.04}>نسبت</Word><Word t={t} s={13.5}>به</Word><Word t={t} s={13.62}>مدل‌های</Word><Word t={t} s={14.18}>غیرتاشو</Word></div> : null} />

      {/* ---- 2: two canvas bags ---- */}
      <SceneTitle t={t} n="۲" ns={16.18} enter={16.15} exit={21.2}
        ctx={[['بسته‌بندی', 16.92], ['نهایی', 17.92], ['دستگاه', 18.42]]} kw={{text: 'دو کیف برزنتی', s: 19.62, color: TEAL}} kwSize={100} />
      {/* footage overlay */}
      {t > 21.6 && t < 24.9 && (
        <AbsoluteFill style={{...exitStyle(t, 24.5)}}>
          <div style={{position: 'absolute', right: 50, top: 236, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 0, direction: 'rtl'}}>
            <Line t={t} words={[['در', 21.82], ['جابه‌جایی', 21.98]]} style={{fontFamily: FONT, fontWeight: 800, fontSize: 52, color: '#fff', textShadow: '0 4px 20px rgba(0,0,0,.45)'}} />
            <div style={{marginRight: -22}}><Keyword t={t} s={22.46} text="فشار کمتر" color={TEAL} size={82} /></div>
            <Line t={t} words={[['به', 23.56], ['فرد', 23.74], ['وارد', 24.1], ['می‌شود', 24.38]]} style={{fontFamily: FONT, fontWeight: 600, fontSize: 42, color: '#fff', textShadow: '0 3px 14px rgba(0,0,0,.5)', marginTop: 2}} gap={12} />
          </div>
        </AbsoluteFill>
      )}

      {/* ---- 3: carton ---- */}
      <SceneTitle t={t} n="۳" ns={24.78} enter={24.75} exit={34.85}
        ctx={[['کارتن', 26.02], ['بسته‌بندی', 26.8], ['محصول', 27.98]]}
        pre={[['نسبت', 28.58], ['به', 29.26], ['نسخه‌ی', 29.34], ['قبلی', 29.64]]}
        kw={{text: 'حجیم‌تر', s: 30.2, color: TEAL}}
        swap={{at: 32.25, node: <div style={{display: 'flex', flexDirection: 'column', alignItems: 'flex-start'}}>
          <Line t={t} words={[['از', 31.98], ['دید', 32.14], ['مشتری', 32.26]]} style={{...subStyle, marginTop: 6}} gap={12} />
          <div style={{marginTop: 4, marginRight: -22}}><Keyword t={t} s={32.95} text="باارزش‌تر" color={GOLD} size={124} /></div></div>}} />

      {/* ---- 4: profit margin ---- */}
      <SceneTitle t={t} n="۴" ns={35.04} enter={35.0} exit={40.9}
        ctx={[['حاشیه‌ی', 37.14], ['سود', 38.02]]} kw={{text: 'بیشتر', s: 38.3, color: GOLD}}
        pre={undefined}
        sub={<div style={{position: 'absolute', right: 58, top: 520, ...subStyle, display: 'flex', gap: 12, direction: 'rtl'}}>
          <Word t={t} s={35.82}>در</Word><Word t={t} s={36.44}>این</Word><Word t={t} s={36.72}>نسخه</Word><span style={{width: 10}} />
          <Word t={t} s={38.96} style={{fontWeight: 900, color: NAVY}}>برای</Word><Word t={t} s={39.32} style={{fontWeight: 900, color: NAVY}}>همکاران</Word></div>} />

      <LogoScene t={t} />

      {/* dive into decal -> logo match: brief blue bloom */}
      {/* finishing: vignette + grain */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(10,20,40,0.16) 100%)', pointerEvents: 'none'}} />
      <AbsoluteFill style={{opacity: 0.05, backgroundImage: `url(${staticFile('grain.png')})`, backgroundPosition: `${(frame * 137) % 512}px ${(frame * 89) % 512}px`, mixBlendMode: 'overlay'}} />
      {/* fade-in from black at very start */}
      <AbsoluteFill style={{background: '#0b1220', opacity: interpolate(t, [0, 0.35], [1, 0], cl)}} />
    </AbsoluteFill>
  );
};
