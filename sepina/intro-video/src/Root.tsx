import React from 'react';
import {Composition} from 'remotion';
import {FPS, H, INTRO_FRAMES, W} from './theme';
import {Scene00_Intro} from './Scene00_Intro';

// Phase 2 scenes get registered here next to Scene00Intro.
export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Scene00Intro" component={Scene00_Intro} durationInFrames={INTRO_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
