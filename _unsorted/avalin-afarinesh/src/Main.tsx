import React from 'react';
import {AbsoluteFill, Audio, staticFile} from 'remotion';
import {Finish, Flash, useSec} from './common';
import {S1, S2, S3, S4, S4B, Show, S1_END, S2_END, S3_END, S4_END, S4B_START} from './ScenesA';
import {S5, S6, S7, S8, S9, S10, S5_END, S6_END, S7_END, S8_END, S9_END, S10_END} from './ScenesB';


/** reference-style flicker: alternate frames before a cut */
const Flicker: React.FC<{t: number; color: string}> = ({t: at, color}) => {
  const t = useSec();
  const f = Math.floor((t - at) * 30);
  if (f < -3 || f > 1) return null;
  const on = [1, 0, 1, 0, 1][f + 3];
  return on ? <AbsoluteFill style={{background: color, opacity: 0.85, mixBlendMode: 'screen'}} /> : null;
};

export const Main: React.FC = () => (
  <AbsoluteFill style={{background: '#000'}}>
    <Show a={0} b={S1_END}><S1 /></Show>
    <Show a={S1_END} b={S2_END}><S2 /></Show>
    <Show a={S2_END} b={S3_END}><S3 /></Show>
    <Show a={S3_END} b={S4B_START}><S4 /></Show>
    <Show a={S4B_START} b={S4_END}><S4B /></Show>
    <Show a={S4_END} b={S5_END}><S5 /></Show>
    <Show a={S5_END} b={S6_END}><S6 /></Show>
    <Show a={S6_END} b={S7_END}><S7 /></Show>
    <Show a={S7_END} b={S8_END}><S8 /></Show>
    <Show a={S8_END} b={S9_END}><S9 /></Show>
    <Show a={S9_END} b={S10_END}><S10 /></Show>
    {/* transitions */}
    <Flash t={S1_END} color="#fff" pre={0.1} post={0.35} />
    <Flash t={S2_END} color="#000" pre={0.35} post={0.35} />
    <Flash t={S3_END} color="#fff6e0" pre={0.12} post={0.5} />
    <Flicker t={S4B_START} color="#ff3a5a" />
    <Flash t={S4B_START} color="#fff" pre={0.04} post={0.2} />
    <Flicker t={S4_END} color="#b9a8ff" />
    <Flash t={S5_END} color="#ffe8ea" pre={0.3} post={0.35} />
    <Flash t={S6_END} color="#ffd0c0" pre={0.1} post={0.3} />
    <Flash t={S7_END} color="#fff" pre={0.3} post={0.5} />
    <Flash t={S8_END} color="#000" pre={0.3} post={0.3} />
    <Flash t={S9_END} color="#cfe8ff" pre={0.08} post={0.25} />
    <Finish />
    <Audio src={staticFile('narration.mp3')} />
    <Audio src={staticFile('sfx.wav')} volume={0.55} />
  </AbsoluteFill>
);
