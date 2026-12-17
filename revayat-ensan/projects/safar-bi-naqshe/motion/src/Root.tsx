import React from 'react';
import {Composition} from 'remotion';
import {Story} from './Story';
import data from './data.json';
export const Root: React.FC = () => (
  <>
    <Composition id="Story" component={Story} durationInFrames={Math.round(data.end * 30)} fps={30} width={1920} height={1080} />
  </>
);
