import React, {useEffect, useState} from 'react';
import {AbsoluteFill, Img, staticFile, useCurrentFrame, continueRender, delayRender, Easing} from 'remotion';
import data from './data.json';

// ---------- constants ----------
const FPS = 30;
const PW = 920; // page width (book px)
const PH = 600; // page height
const M = 18; // board margin
const NSTRIP = 14;
const BROWN = '#55361a';
const TEAL = '#1a8f9a';
const TEAL_L = '#2ec4c6';
const NAVY = '#243447';

type W = {t: string; s: number; e: number; row: number};
type Line = {kind: string; who: string | null; words: W[]; s: number; e: number};
type Group = {lines: Line[]; s: number; e: number; out?: number; inAt?: number};
type Page = {img: number; focus: number; groups: Group[]; s: number; e: number};
const pages = data.pages as unknown as Page[];
const turns = data.turns as {kind: string; s: number; d: number}[];

// ---------- easing helpers ----------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const outExpo = Easing.bezier(0.16, 1, 0.3, 1);
const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const inOutSine = (x: number) => -(Math.cos(Math.PI * x) - 1) / 2;
const outBack = (x: number, k = 1.7) => 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
const prog = (t: number, s: number, d: number) => clamp01((t - s) / d);
const lerp = (a: number, b: number, p: number) => a + (b - a) * p;
const faDigits = (n: number) => String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);
const rand = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------- turn schedule helpers ----------
// turns[0] = cover open (reveals page 0); turns[i] (1..n-1) = page i-1 -> i; last = close
const turnStart = (i: number) => turns[i].s;
const turnEnd = (i: number) => turns[i].s + turns[i].d;
const NP = pages.length;
// image of page i is visible from turnStart(i) to turnEnd(i+1)
const imgWindow = (i: number) => [turnStart(i), turnEnd(i + 1)];

// ---------- camera ----------
type Cam = {fx: number; fy: number; s: number; rz: number; rx: number};
type Key = Cam & {t: number; ease?: (x: number) => number};
const keys: Key[] = [];
const K = (t: number, c: Cam, ease?: (x: number) => number) => keys.push({t, ...c, ease});
const firstDialogue = (p: Page) => {
  for (const g of p.groups) for (const l of g.lines) if (l.kind === 'd') return l;
  return null;
};
(() => {
  K(0, {fx: -470, fy: 40, s: 0.6, rz: -7, rx: 28});
  K(1.55, {fx: -470, fy: 0, s: 0.9, rz: -1.5, rx: 12}, (x) => 1 - Math.pow(1 - x, 4));
  const t0 = turns[0];
  K(t0.s + t0.d + 0.35, {fx: -60, fy: 0, s: 1.0, rz: 0.6, rx: 9});
  for (let i = 0; i < NP; i++) {
    const p = pages[i];
    const L = turnEnd(i);
    const S = turnStart(i + 1);
    const dl = firstDialogue(p);
    const odd = i % 2 === 1;
    // opening move per page (variety)
    if (i === 0) {
      K(L + 0.9, {fx: 190, fy: -10, s: 1.15, rz: -0.5, rx: 8});
    } else if (i === 6) {
      // arrival: linger on the barren valley first
      K(L + 0.2, {fx: 10, fy: 10, s: 1.02, rz: 0.7, rx: 9});
      K(L + 2.6, {fx: 120, fy: 0, s: 1.1, rz: -0.4, rx: 8});
    } else {
      K(L + 1.0, {fx: odd ? 230 : 200, fy: odd ? -12 : 8, s: 1.16, rz: odd ? 0.6 : -0.6, rx: 8});
    }
    // group swap pages: push in on the second group
    if (p.groups.length > 1 && i !== NP - 1) {
      const g1 = p.groups[1];
      K((g1.inAt ?? g1.s) - 0.1, {fx: 150, fy: 0, s: 1.1, rz: 0.3, rx: 8});
      K(g1.s + 4, {fx: 280, fy: 15, s: 1.26, rz: -0.5, rx: 7});
    }
    if (dl) {
      // swing to show both the speech bubble (left) and the card (right)
      K(dl.s - 0.15, {fx: -20, fy: -40, s: 1.06, rz: odd ? -0.8 : 0.8, rx: 9});
      if (i !== NP - 1) K(Math.min(dl.e + 0.6, S - 0.25), {fx: 60, fy: -20, s: 1.12, rz: 0, rx: 8});
    }
    if (i === NP - 1) {
      const gF = p.groups[1];
      K(gF.s - 0.2, {fx: 300, fy: 0, s: 1.22, rz: 0, rx: 7});
      K(turns[NP].s - 0.15, {fx: 340, fy: 5, s: 1.32, rz: -0.4, rx: 6});
    } else {
      if (!dl || dl.e < S - 2.5) K(S - 0.45, {fx: odd ? 300 : 280, fy: 0, s: 1.27, rz: odd ? -0.2 : 0.2, rx: 7});
      // anticipation: pull back as the page lifts
      K(S + turns[i + 1].d * 0.55, {fx: 0, fy: 0, s: 0.98, rz: odd ? 1.0 : -1.0, rx: 10}, inOutSine);
    }
  }
  const tc = turns[NP];
  K(tc.s + tc.d * 0.6, {fx: 150, fy: 0, s: 0.9, rz: -1.2, rx: 12}, inOutSine);
  K(tc.s + tc.d + 0.6, {fx: 470, fy: 0, s: 1.0, rz: 0, rx: 6});
  K(data.end, {fx: 470, fy: 0, s: 1.1, rz: 0.4, rx: 4}, inOutSine);
  keys.sort((a, b) => a.t - b.t);
})();
const camAt = (t: number): Cam => {
  let c: Cam;
  if (t <= keys[0].t) c = keys[0];
  else if (t >= keys[keys.length - 1].t) c = keys[keys.length - 1];
  else {
    let i = 0;
    while (keys[i + 1].t < t) i++;
    const a = keys[i], b = keys[i + 1];
    const e = (b.ease ?? inOutCubic)(clamp01((t - a.t) / (b.t - a.t)));
    c = {fx: lerp(a.fx, b.fx, e), fy: lerp(a.fy, b.fy, e), s: lerp(a.s, b.s, e), rz: lerp(a.rz, b.rz, e), rx: lerp(a.rx, b.rx, e)};
  }
  // living hand-held drift
  return {
    fx: c.fx + 16 * Math.sin(t * 0.33) + 5 * Math.sin(t * 0.91 + 1),
    fy: c.fy + 10 * Math.sin(t * 0.27 + 2) + 3 * Math.sin(t * 0.77),
    s: c.s * (1 + 0.012 * Math.sin(t * 0.21 + 0.7)),
    rz: c.rz + 0.55 * Math.sin(t * 0.19 + 0.5),
    rx: c.rx + 1.1 * Math.sin(t * 0.25 + 1.3),
  };
};

// ---------- text ----------
const wordStyle = (t: number, w: W, base: string): React.CSSProperties => {
  const p = outExpo(prog(t, w.s - 0.06, 0.32));
  const fresh = prog(t, w.s + 0.15, 0.9);
  const col = fresh < 1 ? mixColor(TEAL, base, inOutSine(fresh)) : base;
  return {
    display: 'inline-block',
    opacity: p,
    filter: p < 1 ? `blur(${(1 - p) * 7}px)` : undefined,
    transform: `translateY(${(1 - p) * 10}px) scale(${0.94 + 0.06 * p})`,
    color: col,
    marginLeft: '0.26em',
  };
};
const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixColor = (a: string, b: string, p: number) => {
  const A = hex(a), B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * p)).join(',')})`;
};

const Words: React.FC<{t: number; words: W[]; color: string; rows?: boolean}> = ({t, words, color, rows}) => {
  if (!rows) return <>{words.map((w, i) => <span key={i} style={wordStyle(t, w, color)}>{w.t}</span>)}</>;
  const nrow = Math.max(...words.map((w) => w.row)) + 1;
  return (
    <>
      {Array.from({length: nrow}).map((_, r) => (
        <div key={r} style={{whiteSpace: 'nowrap'}}>
          {words.filter((w) => w.row === r).map((w, i) => <span key={i} style={wordStyle(t, w, color)}>{w.t}</span>)}
        </div>
      ))}
    </>
  );
};

const NarrStrip: React.FC<{t: number; line: Line; seed: number; exitAt?: number; idx: number}> = ({t, line, seed, exitAt, idx}) => {
  const a = line.s - 0.32;
  const p = prog(t, a, 0.5);
  if (t < a) return <div style={{height: 104, visibility: 'hidden'}} />;
  const e = outExpo(p);
  const sp = outBack(clamp01(p * 1.15), 1.4);
  const rot = (rand(seed) - 0.5) * 2.2;
  const dx = (rand(seed + 3) - 0.5) * 34;
  let ex = 0;
  if (exitAt !== undefined) ex = clamp01((t - exitAt - idx * 0.05) / 0.32);
  const exE = ex * ex * ex;
  return (
    <div style={{display: 'flex', justifyContent: 'flex-start', direction: 'rtl', marginBottom: 20, opacity: 1 - exE}}>
      <div
        style={{
          position: 'relative',
          marginRight: 20 + dx,
          transform: `translate(${-exE * 30}px, ${(1 - e) * 14 - exE * 46}px) rotate(${rot + (1 - sp) * 3 + exE * (rand(seed + 7) - 0.5) * 16}deg) scale(${0.94 + 0.06 * sp + exE * 0.04})`,
          filter: 'drop-shadow(0 3px 3px rgba(60,35,10,0.28)) drop-shadow(0 1px 1px rgba(60,35,10,0.25))',
        }}
      >
        <div
          style={{
            clipPath: `inset(-20px -20px -20px ${(1 - e) * 100}%)`,
            backgroundImage: `url(${staticFile(`strip${seed % 6}.png`)})`,
            backgroundSize: '100% 100%',
            padding: '12px 46px 18px 44px',
            fontFamily: 'Kahroba',
            fontWeight: 600,
            fontSize: 44,
            lineHeight: '54px',
            whiteSpace: 'nowrap',
            direction: 'rtl',
          }}
        >
          <Words t={t} words={line.words} color={BROWN} />
        </div>
      </div>
    </div>
  );
};

const DialogueCard: React.FC<{t: number; line: Line; seed: number; exitAt?: number; idx: number}> = ({t, line, seed, exitAt, idx}) => {
  const a = line.s - 0.4;
  if (t < a) return <div style={{height: 140, visibility: 'hidden'}} />;
  const p = prog(t, a, 0.55);
  const sp = outBack(p, 2.2);
  const tagP = outBack(prog(t, a + 0.18, 0.4), 2.6);
  let ex = 0;
  if (exitAt !== undefined) ex = clamp01((t - exitAt - idx * 0.05) / 0.32);
  const exE = ex * ex * ex;
  const rot = -1.4 + (rand(seed) - 0.5) * 1.2;
  return (
    <div style={{display: 'flex', justifyContent: 'flex-start', direction: 'rtl', marginTop: 8, marginBottom: 18, opacity: Math.min(1, p * 3) * (1 - exE)}}>
      <div
        style={{
          position: 'relative',
          marginRight: 34,
          transformOrigin: '85% 50%',
          transform: `translateY(${(1 - sp) * 26 - exE * 50}px) rotate(${rot + (1 - sp) * -5}deg) scale(${0.86 + 0.14 * sp})`,
          filter: 'drop-shadow(0 6px 6px rgba(40,30,15,0.30)) drop-shadow(0 1px 1px rgba(40,30,15,0.3))',
        }}
      >
        <div
          style={{
            backgroundImage: `url(${staticFile(`card${seed % 3}.png`)})`,
            backgroundSize: '100% 100%',
            padding: '34px 48px 28px 52px',
            fontFamily: 'Kahroba',
            fontWeight: 800,
            fontSize: 40,
            lineHeight: '58px',
            direction: 'rtl',
          }}
        >
          <Words t={t} words={line.words} color={NAVY} rows />
        </div>
        <div
          style={{
            position: 'absolute',
            top: -20,
            right: 30,
            transform: `scale(${tagP}) rotate(${2 - tagP * 2}deg)`,
            transformOrigin: '80% 80%',
            background: line.who === 'هاجر' ? '#9b6a3e' : TEAL,
            color: '#fdf6e8',
            fontFamily: 'Kahroba',
            fontWeight: 700,
            fontSize: 24,
            padding: '4px 20px 8px',
            borderRadius: 22,
            boxShadow: '0 3px 6px rgba(0,0,0,0.25)',
            direction: 'rtl',
          }}
        >
          {line.who}
        </div>
      </div>
    </div>
  );
};

const Star: React.FC<{size: number; color: string; rot?: number; sw?: number; style?: React.CSSProperties}> = ({size, color, rot = 0, sw = 3, style}) => (
  <svg width={size} height={size} viewBox="-50 -50 100 100" style={{transform: `rotate(${rot}deg)`, overflow: 'visible', ...style}}>
    <rect x={-30} y={-30} width={60} height={60} fill="none" stroke={color} strokeWidth={sw} />
    <rect x={-30} y={-30} width={60} height={60} fill="none" stroke={color} strokeWidth={sw} transform="rotate(45)" />
    <circle r={11} fill="none" stroke={color} strokeWidth={sw} />
  </svg>
);

const backOut = (x: number) => { const c = 1.70158; const y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };

const FinalLine: React.FC<{t: number; line: Line}> = ({t, line}) => {
  const a = line.s - 0.5;
  if (t < a) return null;
  const p = outExpo(prog(t, a, 1.0));
  const sp = prog(t, a, 3);
  return (
    <div style={{textAlign: 'center', direction: 'rtl', width: '100%'}}>
      <div style={{display: 'flex', justifyContent: 'center', marginBottom: 22, opacity: Math.min(1, p * 1.6), transform: `translateY(${(1 - p) * 18}px) scale(${0.8 + 0.2 * backOut(prog(t, a, 1.1))}) rotate(${(1 - outExpo(sp)) * -8 + Math.sin((t - a) * 1.1) * 1.2}deg)`, transformOrigin: '50% 100%'}}>
        <Img
          src={staticFile('tree_logo.png')}
          style={{height: 128, width: 'auto', clipPath: `inset(${(1 - outExpo(prog(t, a, 1.6))) * 100}% 0 0 0)`, filter: `drop-shadow(0 2px 2px rgba(90,60,30,${0.18 * p}))`}}
        />
      </div>
      <div style={{fontFamily: 'Kahroba', fontWeight: 800, fontSize: 52, lineHeight: '82px', color: BROWN}}>
        <Words t={t} words={line.words} color={BROWN} rows />
      </div>
      <div
        style={{
          margin: '22px auto 0',
          height: 3,
          width: 260 * outExpo(prog(t, line.e - 0.2, 1.2)),
          background: `linear-gradient(90deg, transparent, ${TEAL}, transparent)`,
        }}
      />
    </div>
  );
};

// ---------- pages ----------
const PaperBG: React.FC<{side: 'L' | 'R'}> = ({side}) => (
  <>
    <Img src={staticFile('paper.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
    <Gutter side={side} />
  </>
);
const Gutter: React.FC<{side: 'L' | 'R'}> = ({side}) => (
  <div
    style={{
      position: 'absolute',
      inset: 0,
      background:
        side === 'R'
          ? 'linear-gradient(90deg, rgba(70,45,20,0.34) 0px, rgba(70,45,20,0.12) 26px, rgba(0,0,0,0) 80px)'
          : 'linear-gradient(270deg, rgba(70,45,20,0.38) 0px, rgba(70,45,20,0.12) 26px, rgba(0,0,0,0) 80px)',
      pointerEvents: 'none',
    }}
  />
);

const TextPage: React.FC<{i: number; t: number}> = ({i, t}) => {
  const p = pages[i];
  // which group is shown
  let gi = 0;
  for (let k = 1; k < p.groups.length; k++) if (t >= (p.groups[k].inAt ?? p.groups[k].s - 0.3)) gi = k;
  const g = p.groups[gi];
  const isFinal = g.lines[0].kind === 'f';
  // show also the exiting group while it leaves
  let exiting: Group | null = null;
  if (gi > 0) {
    const prev = p.groups[gi - 1];
    if (prev.out !== undefined && t < prev.out + 0.6) exiting = prev;
  }
  const renderGroup = (G: Group, exitAt?: number) => (
    <div style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 70, display: 'flex', flexDirection: 'column', justifyContent: 'center', paddingRight: 46}}>
      {G.lines.map((l, k) =>
        l.kind === 'n' ? (
          <NarrStrip key={k} t={t} line={l} seed={i * 7 + k} exitAt={exitAt} idx={k} />
        ) : l.kind === 'd' ? (
          <DialogueCard key={k} t={t} line={l} seed={i + k} exitAt={exitAt} idx={k} />
        ) : (
          <FinalLine key={k} t={t} line={l} />
        ),
      )}
    </div>
  );
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <PaperBG side="R" />
      {exiting ? renderGroup(exiting, exiting.out) : null}
      {(!exiting || t >= (g.inAt ?? 0) - 0.05) && !isFinal ? renderGroup(g) : null}
      {isFinal && !exiting ? <div style={{position: 'absolute', inset: 0, bottom: 50, display: 'flex', alignItems: 'center'}}><FinalLine t={t} line={g.lines[0]} /></div> : null}
      <div
        style={{
          position: 'absolute',
          bottom: 26,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 42,
          height: 42,
          borderRadius: 21,
          border: `2px solid ${BROWN}`,
          color: BROWN,
          fontFamily: 'Kahroba',
          fontWeight: 600,
          fontSize: 22,
          lineHeight: '40px',
          textAlign: 'center',
          opacity: 0.85,
        }}
      >
        {faDigits(2 * i + 1)}
      </div>
    </div>
  );
};

const ImagePage: React.FC<{i: number; t: number}> = ({i, t}) => {
  const p = pages[i];
  const [a, b] = imgWindow(i);
  const u = inOutSine(clamp01((t - a) / (b - a)));
  const k = 1.02 + 0.09 * u;
  const ih = PH * k;
  const iw = ih * (1672 / 941);
  const x = (PW - iw) * p.focus + (i % 2 ? 1 : -1) * 14 * (u - 0.5);
  const y = (PH - ih) * (0.35 + 0.3 * u);
  // light sweep when the page lands
  const land = turnEnd(i);
  const sw = prog(t, land - 0.1, 1.4);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#e9dcc3'}}>
      <Img src={staticFile(`img/p${p.img}.png`)} style={{position: 'absolute', left: x, top: y, width: iw, height: ih}} />
      <Img src={staticFile('paper.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', mixBlendMode: 'multiply', opacity: 0.35}} />
      {sw > 0 && sw < 1 ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(105deg, transparent ${sw * 160 - 40}%, rgba(255,248,225,0.32) ${sw * 160 - 22}%, transparent ${sw * 160 - 4}%)`,
            mixBlendMode: 'screen',
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          bottom: 22,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 44,
          height: 44,
          borderRadius: 22,
          background: 'rgba(246,236,214,0.92)',
          border: `2px solid ${BROWN}`,
          boxShadow: '0 2px 6px rgba(60,35,15,0.25)',
          color: BROWN,
          fontFamily: 'Kahroba',
          fontWeight: 700,
          fontSize: 22,
          lineHeight: '42px',
          textAlign: 'center',
        }}
      >
        {faDigits(2 * i + 2)}
      </div>
      <Gutter side="L" />
    </div>
  );
};

// ---------- covers ----------
const Cloth: React.FC = () => (
  <>
    <Img src={staticFile('cloth.jpg')} style={{position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover'}} />
    <div style={{position: 'absolute', inset: 0, boxShadow: 'inset 0 0 0 2px rgba(255,255,255,0.06), inset 0 0 40px rgba(0,0,0,0.35)', borderRadius: 6}} />
  </>
);

const FrontCover: React.FC<{t: number}> = ({t}) => {
  const sh = prog(t, 0.55, 1.3); // foil sheen
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: 8, overflow: 'hidden'}}>
      <Cloth />
      {/* frame */}
      <div style={{position: 'absolute', inset: 26, border: '2px solid rgba(240,222,180,0.55)', borderRadius: 4}} />
      <div style={{position: 'absolute', inset: 34, border: '1px solid rgba(240,222,180,0.35)', borderRadius: 2}} />
      {/* arched window */}
      <div
        style={{
          position: 'absolute',
          right: 70,
          top: 70,
          width: 400,
          height: 492,
          borderRadius: '200px 200px 10px 10px',
          background: '#efe3cc',
          padding: 12,
          boxShadow: '0 6px 14px rgba(0,0,0,0.45), inset 0 0 0 2px rgba(150,110,60,0.4)',
        }}
      >
        <div style={{position: 'relative', width: '100%', height: '100%', borderRadius: '190px 190px 6px 6px', overflow: 'hidden'}}>
          <Img src={staticFile('img/p1.png')} style={{position: 'absolute', height: '100%', left: -330, top: 0}} />
        </div>
      </div>
      {/* title */}
      <div style={{position: 'absolute', left: 50, width: 390, top: 96, textAlign: 'center', direction: 'rtl'}}>
        <Star size={58} color="#f0deb4" sw={3} style={{opacity: 0.9}} />
        <div style={{fontFamily: 'Kahroba', fontWeight: 900, fontSize: 62, lineHeight: '82px', color: '#f3e4c0', marginTop: 10, textShadow: '0 2px 0 rgba(0,0,0,0.35), 0 -1px 0 rgba(255,255,255,0.15)'}}>
          سفری
          <br />
          برای همیشه
          <br />
          <span style={{fontSize: 74}}>تاریخ</span>
        </div>
        <div style={{margin: '18px auto 0', width: 150, height: 2, background: 'rgba(240,222,180,0.6)'}} />
        <Img src={staticFile('logo_cream.png')} style={{width: 150, marginTop: 30, opacity: 0.92}} />
      </div>
      {/* foil sheen */}
      {sh > 0 && sh < 1 ? (
        <div style={{position: 'absolute', inset: 0, background: `linear-gradient(115deg, transparent ${sh * 170 - 50}%, rgba(255,240,200,0.28) ${sh * 170 - 30}%, transparent ${sh * 170 - 10}%)`, mixBlendMode: 'screen'}} />
      ) : null}
    </div>
  );
};

const BackCover: React.FC<{t: number}> = ({t}) => {
  const tc = turns[NP];
  const land = tc.s + tc.d;
  const sh = prog(t, land + 0.25, 1.6);
  const glow = inOutSine(prog(t, land + 0.2, 1.2));
  const pop = outBack(prog(t, land - 0.05, 0.7), 1.8);
  return (
    <div style={{position: 'absolute', inset: 0, borderRadius: 8, overflow: 'hidden'}}>
      <Cloth />
      <div style={{position: 'absolute', inset: 26, border: '2px solid rgba(240,222,180,0.5)', borderRadius: 4}} />
      <div style={{position: 'absolute', inset: 34, border: '1px solid rgba(240,222,180,0.3)', borderRadius: 2}} />
      <div style={{position: 'absolute', left: '50%', top: '50%', width: 0, height: 0}}>
        <div
          style={{
            position: 'absolute',
            left: -230,
            top: -250,
            width: 460,
            height: 460,
            transform: `scale(${0.94 + 0.06 * pop})`,
          }}
        >
          <div style={{position: 'absolute', inset: -40, borderRadius: '50%', background: `radial-gradient(circle, rgba(255,236,190,${0.22 * glow}) 0%, rgba(255,236,190,0) 65%)`}} />
          <Img
            src={staticFile('logo_cream.png')}
            style={{position: 'absolute', inset: 0, width: '100%', height: '100%', filter: 'drop-shadow(0 -1px 0 rgba(0,0,0,0.35)) drop-shadow(0 2px 1px rgba(0,0,0,0.3))'}}
          />
          {/* sheen masked by logo */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              WebkitMaskImage: `url(${staticFile('logo_cream.png')})`,
              WebkitMaskSize: '100% 100%',
              background: `linear-gradient(120deg, transparent ${sh * 180 - 60}%, rgba(255,255,255,0.95) ${sh * 180 - 40}%, transparent ${sh * 180 - 20}%)`,
              opacity: sh > 0 && sh < 1 ? 1 : 0,
            }}
          />
        </div>
      </div>
      <div style={{position: 'absolute', bottom: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', gap: 22, opacity: 0.75}}>
        <Star size={24} color="#f0deb4" sw={4} rot={t * 6} />
        <Star size={24} color="#f0deb4" sw={4} rot={-t * 6} />
        <Star size={24} color="#f0deb4" sw={4} rot={t * 6} />
      </div>
    </div>
  );
};

// ---------- curling leaf ----------
// hinge at x=0 (spine), leaf lies on the left (x in [-LW,0]) at p=0 and on the right at p=1.
const Leaf: React.FC<{p: number; LW: number; LH: number; top: number; front: React.ReactNode; back: React.ReactNode; bendMax?: number; ease?: (x: number) => number; rounded?: boolean}> = ({
  p,
  LW,
  LH,
  top,
  front,
  back,
  bendMax = 46,
  ease = inOutCubic,
  rounded,
}) => {
  const phi = 180 * ease(p);
  let b = bendMax * Math.sin(Math.PI * p);
  b = Math.min(b, 2 * phi, 2 * (180 - phi));
  const w = LW / NSTRIP;
  const ang = (k: number) => phi + b * (0.5 - k / (NSTRIP - 1));
  const strips = (k: number): React.ReactNode => {
    if (k >= NSTRIP) return null;
    const a = ang(k);
    const rel = k === 0 ? a : a - ang(k - 1);
    const fShade = 0.42 * Math.pow(clamp01(Math.sin((a * Math.PI) / 180)), 1.4) * (a < 90 ? 1 : 0);
    const bShade = 0.36 * Math.pow(clamp01(Math.sin((a * Math.PI) / 180)), 1.4) * (a > 90 ? 1 : 0);
    const curveHi = b > 2 ? 0.12 * Math.sin(((k + 0.5) / NSTRIP) * Math.PI) * (b / bendMax) : 0;
    return (
      <div
        style={{
          position: 'absolute',
          left: -w,
          top: 0,
          width: w,
          height: LH,
          transformOrigin: '100% 50%',
          transform: `rotateY(${rel}deg)`,
          transformStyle: 'preserve-3d',
        }}
      >
        <div style={{position: 'absolute', left: -0.6, top: 0, width: w + 1.2, height: LH, overflow: 'hidden', backfaceVisibility: 'hidden'}}>
          <div style={{position: 'absolute', left: -(LW - (k + 1) * w) + 0.6, top: 0, width: LW, height: LH}}>{front}</div>
          <div style={{position: 'absolute', inset: 0, background: `rgba(30,20,10,${fShade})`}} />
          {curveHi > 0 ? <div style={{position: 'absolute', inset: 0, background: `rgba(255,250,235,${curveHi})`}} /> : null}
        </div>
        <div style={{position: 'absolute', left: -0.6, top: 0, width: w + 1.2, height: LH, overflow: 'hidden', backfaceVisibility: 'hidden', transform: 'rotateY(180deg)'}}>
          <div style={{position: 'absolute', left: -(k * w) + 0.6, top: 0, width: LW, height: LH}}>{back}</div>
          <div style={{position: 'absolute', inset: 0, background: `rgba(30,20,10,${bShade})`}} />
          {curveHi > 0 ? <div style={{position: 'absolute', inset: 0, background: `rgba(255,250,235,${curveHi * 0.8})`}} /> : null}
        </div>
        {strips(k + 1)}
      </div>
    );
  };
  return (
    <div style={{position: 'absolute', left: 0, top, width: 0, height: LH, transformStyle: 'preserve-3d', transform: 'translateZ(1.5px)'}}>
      {strips(0)}
    </div>
  );
};

// shadow cast on the pages under a turning leaf
const TurnShadows: React.FC<{p: number; ease?: (x: number) => number; W: number; H: number; top: number}> = ({p, ease = inOutCubic, W, H, top}) => {
  const phi = 180 * ease(p);
  const r = (phi * Math.PI) / 180;
  const leftAmt = phi < 90 ? Math.sin(r) : 0; // shadow on revealed left page
  const rightAmt = phi > 90 ? Math.sin(r) : 0;
  const reachR = W * Math.max(0.05, -Math.cos(r)) + 60;
  const reachL = W * Math.max(0.05, Math.cos(r)) + 60;
  return (
    <>
      <div
        style={{
          position: 'absolute',
          left: 0,
          top,
          width: W,
          height: H,
          background: `linear-gradient(90deg, rgba(20,12,4,${0.45 * rightAmt}) 0px, rgba(20,12,4,${0.25 * rightAmt}) ${reachR * 0.7}px, rgba(20,12,4,0) ${reachR + 40}px)`,
          transform: 'translateZ(0.6px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: -W,
          top,
          width: W,
          height: H,
          background: `linear-gradient(270deg, rgba(20,12,4,${0.4 * leftAmt}) 0px, rgba(20,12,4,${0.2 * leftAmt}) ${reachL * 0.6}px, rgba(20,12,4,0) ${reachL + 40}px)`,
          transform: 'translateZ(0.6px)',
        }}
      />
    </>
  );
};

// ---------- book ----------
const BW = PW + M; // board half width
const BH = PH + 2 * M;
const Board: React.FC<{side: 'L' | 'R'}> = ({side}) => (
  <div style={{position: 'absolute', left: side === 'L' ? -BW : 0, top: -BH / 2, width: BW, height: BH, borderRadius: side === 'L' ? '8px 0 0 8px' : '0 8px 8px 0', overflow: 'hidden', boxShadow: '0 30px 60px rgba(0,0,0,0.45), 0 8px 16px rgba(0,0,0,0.35)'}}>
    <Cloth />
  </div>
);
const Stack: React.FC<{side: 'L' | 'R'; n: number}> = ({side, n}) => (
  <>
    {Array.from({length: n}).map((_, k) => (
      <div
        key={k}
        style={{
          position: 'absolute',
          left: side === 'L' ? -PW - 2 - k * 1.6 : 2 + k * 1.6,
          top: -PH / 2 + 2 + k * 0.8,
          width: PW,
          height: PH - 1,
          background: k % 2 ? '#e2d3b6' : '#d4c3a3',
          borderRadius: 2,
        }}
      />
    ))}
  </>
);

const Book: React.FC<{t: number}> = ({t}) => {
  const cover = turns[0];
  const close = turns[NP];
  const coverP = prog(t, cover.s, cover.d);
  const closeP = prog(t, close.s, close.d);
  // current page turn
  let ti = -1;
  for (let k = 1; k < NP; k++) if (t >= turns[k].s && t < turnEnd(k)) ti = k;
  // static content
  let leftIdx: number; // image page index shown on left (static)
  let rightIdx: number; // text page index shown on right (static)
  if (ti >= 1) {
    leftIdx = ti; // revealed under leaf
    rightIdx = ti - 1; // old text under leaf
  } else {
    let k = 0;
    for (let j = 1; j < NP; j++) if (t >= turnEnd(j)) k = j;
    leftIdx = k;
    rightIdx = k;
  }
  const coverDone = t >= turnEnd(0);
  const closing = t >= close.s;
  const closed = t >= turnEnd(NP);
  const coverEase = (x: number) => inOutCubic(x);
  const closeEase = (x: number) => (x < 0.12 ? 0 : inOutCubic((x - 0.12) / 0.88));
  const leafTop = -PH / 2;
  return (
    <div style={{position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d'}}>
      {/* boards */}
      {!closing || !closed ? (!closing ? <Board side="L" /> : null) : null}
      {coverDone || coverP > 0.5 ? <Board side="R" /> : null}
      {/* page stacks */}
      {!closing ? <Stack side="L" n={4} /> : null}
      {coverDone ? <Stack side="R" n={3} /> : null}
      {/* static left page */}
      {!closing ? (
        <div style={{position: 'absolute', left: -PW, top: -PH / 2, width: PW, height: PH, overflow: 'hidden', borderRadius: '3px 0 0 3px'}}>
          <ImagePage i={leftIdx} t={t} />
        </div>
      ) : null}
      {/* static right page */}
      {coverDone && !closed ? (
        <div style={{position: 'absolute', left: 0, top: -PH / 2, width: PW, height: PH, overflow: 'hidden', borderRadius: '0 3px 3px 0'}}>
          <TextPage i={rightIdx} t={t} />
        </div>
      ) : null}
      {/* shadows + turning leaf */}
      {ti >= 1 ? (
        <>
          <TurnShadows p={prog(t, turns[ti].s, turns[ti].d)} W={PW} H={PH} top={-PH / 2} />
          <Leaf
            p={prog(t, turns[ti].s, turns[ti].d)}
            LW={PW}
            LH={PH}
            top={leafTop}
            front={<ImagePage i={ti - 1} t={t} />}
            back={<TextPage i={ti} t={t} />}
          />
        </>
      ) : null}
      {/* cover */}
      {!coverDone ? (
        <>
          {coverP > 0 ? <TurnShadows p={coverP} ease={coverEase} W={PW} H={PH} top={-PH / 2} /> : null}
          <Leaf
            p={coverP}
            LW={BW}
            LH={BH}
            top={-BH / 2}
            bendMax={10}
            ease={coverEase}
            front={<FrontCover t={t} />}
            back={
              <div style={{position: 'absolute', inset: 0}}>
                <Cloth />
                <div style={{position: 'absolute', left: 0, top: M, width: PW, height: PH, overflow: 'hidden'}}>
                  <TextPage i={0} t={t} />
                </div>
              </div>
            }
          />
        </>
      ) : null}
      {/* close */}
      {closing ? (
        <>
          {!closed ? <TurnShadows p={closeP} ease={closeEase} W={PW} H={PH} top={-PH / 2} /> : null}
          <Leaf
            p={closeP}
            LW={BW}
            LH={BH}
            top={-BH / 2}
            bendMax={6}
            ease={closeEase}
            front={
              <div style={{position: 'absolute', inset: 0}}>
                <Cloth />
                <div style={{position: 'absolute', left: M, top: M, width: PW, height: PH, overflow: 'hidden'}}>
                  <ImagePage i={NP - 1} t={t} />
                </div>
              </div>
            }
            back={<BackCover t={t} />}
          />
          {closed ? <div style={{position: 'absolute', left: 0, top: -BH / 2, width: BW, height: BH, boxShadow: '0 30px 60px rgba(0,0,0,0.45), 0 8px 16px rgba(0,0,0,0.35)', borderRadius: 8, transform: 'translateZ(-1px)'}} /> : null}
        </>
      ) : null}
    </div>
  );
};

// ---------- overlays ----------
const Dust: React.FC<{t: number; cam: Cam}> = ({t, cam}) => (
  <AbsoluteFill style={{pointerEvents: 'none'}}>
    {Array.from({length: 34}).map((_, i) => {
      const depth = 0.4 + rand(i + 50) * 1.6;
      const x = ((rand(i) * 2200 + t * (8 + rand(i + 9) * 14) - cam.fx * 0.25 * depth) % 2200 + 2200) % 2200 - 140;
      const y = ((rand(i + 20) * 1300 - t * (5 + rand(i + 4) * 9) + Math.sin(t * 0.5 + i) * 18 - cam.fy * 0.2 * depth) % 1300 + 1300) % 1300 - 110;
      const r = 2 + depth * 5;
      const a = 0.08 + 0.18 * (0.5 + 0.5 * Math.sin(t * 0.8 + i * 2.1));
      return (
        <div
          key={i}
          style={{position: 'absolute', left: x, top: y, width: r * 2, height: r * 2, borderRadius: '50%', background: 'rgba(255,240,210,1)', opacity: a, filter: `blur(${depth * 2.2}px)`}}
        />
      );
    })}
  </AbsoluteFill>
);

const useFonts = () => {
  const [handle] = useState(() => delayRender('fonts'));
  useEffect(() => {
    const ws: [string, number][] = [
      ['T', 100],
      ['L', 300],
      ['RG', 400],
      ['M', 500],
      ['SB', 600],
      ['B', 700],
      ['EB', 800],
      ['BL', 900],
    ];
    Promise.all(
      ws.map(([n, w]) => {
        const f = new FontFace('Kahroba', `url(${staticFile(`fonts/Kahroba-${n}.ttf`)})`, {weight: String(w)});
        return f.load().then((ff) => document.fonts.add(ff));
      }),
    ).then(() => continueRender(handle));
  }, [handle]);
};

export const Story: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const t = frame / FPS;
  const c = camAt(t);
  const endFade = prog(t, data.end - 0.01, 0.01);
  return (
    <AbsoluteFill style={{background: '#16222f', overflow: 'hidden'}}>
      <AbsoluteFill style={{perspective: 2400, perspectiveOrigin: '50% 45%'}}>
        <div style={{position: 'absolute', left: 960, top: 540, width: 0, height: 0, transformStyle: 'preserve-3d', transform: `scale(${c.s}) rotateX(${c.rx}deg) rotateZ(${c.rz}deg) translate3d(${-c.fx}px, ${-c.fy}px, 0)`}}>
          {/* desk */}
          <div style={{position: 'absolute', left: -2300, top: -1400, width: 4600, height: 2800, transform: 'translateZ(-3px)'}}>
            <Img src={staticFile('desk.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover'}} />
            <div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 30% 34% at 50% 50%, rgba(255,214,150,0.16), rgba(0,0,0,0) 70%)'}} />
          </div>
          <Book t={t} />
        </div>
      </AbsoluteFill>
      {/* warm light + vignette */}
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 60% at 38% 30%, rgba(255,226,170,0.14), rgba(255,226,170,0) 60%)', mixBlendMode: 'screen'}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse 85% 80% at 50% 50%, rgba(0,0,0,0) 55%, rgba(5,10,18,0.55) 100%)'}} />
      <Dust t={t} cam={c} />
      <AbsoluteFill style={{background: '#000', opacity: endFade * 0}} />
    </AbsoluteFill>
  );
};
