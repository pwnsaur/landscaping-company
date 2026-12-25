import { smooth } from '@/drawing/ease';
import type { StageSize } from '@/drawing/stage';

import { type Season, SEASONS } from './specs';

/** Where the drawing stands on its canvas, in px. The canvas is wider than the drawing: room to fade. */
export type Place = StageSize & {
  /** The middle of the drawing and half its size. */
  x: number;
  y: number;
  radius: number;
  /** The foot of the tree and its height. */
  footY: number;
  tall: number;
};

export const placeIn = (stage: StageSize): Place => {
  const { width, height } = stage;
  const size = height * 0.94;
  const radius = size * 0.48;
  return { ...stage, radius, x: width / 2, y: height - radius - 2, footY: height - radius * 0.36, tall: size * 0.84 };
};

/** The season it is, the one that follows, and how far it has turned into it. */
export type Turn = { from: Season; to: Season; turned: number };

/** Each season stays for a while before it turns into the next. */
const TURNING = [0.22, 0.78] as const;

/** `year` goes from 0 (spring) to 3 (winter). */
export const turnAt = (year: number): Turn => {
  const index = Math.min(SEASONS.length - 2, Math.floor(year));
  const turned = smooth((year - index - TURNING[0]) / (TURNING[1] - TURNING[0]));
  return { from: SEASONS[index]!, to: SEASONS[index + 1]!, turned };
};
