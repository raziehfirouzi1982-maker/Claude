import React from 'react';
import {E, tween} from '../theme';

export type SectionProps = {pf: number; from: number; to: number};

/** Camera rig for a section's world: continuous push-in (never fully still). Placards/logos stay outside it (safe HUD). */
export const World: React.FC<SectionProps & {children: React.ReactNode; push?: number}> = ({pf, from, to, children, push = 0.07}) => {
  const s = tween(pf, [from, to], [1, 1 + push], E.inOut);
  return <div style={{position: 'absolute', inset: 0, transform: `scale(${s})`}}>{children}</div>;
};
