import React from 'react';
import {Composition} from 'remotion';
import {Main} from './Main';
import {TOTAL} from './timing';
export const Root: React.FC = () => (
  <Composition id="Main" component={Main} durationInFrames={Math.round(TOTAL * 30)} fps={30} width={1080} height={1920} />
);
