import type { CSSProperties } from 'react';
import styled, { keyframes } from 'styled-components';

import { color, motion } from '@/design-system';
import { LEAF_FROM_FOOT } from '@/drawing/leafPath';
import { between } from '@/drawing/random';

import { BRANCH_SIZE, type Growth, type Season } from './growBranch';

type Piece = Pick<Growth, 'x' | 'y' | 'angle'> & {
  scale: number;
  /** How far the air carries it, in the branch's units; the wind comes from the right. */
  drift: number;
  turn: number;
  seconds: number;
  delay: number;
};

export type Fall = { id: number; season: Season; pieces: Piece[] };

/** Few enough to be noticed only by someone who looks. */
const COUNT: Record<Season, number> = { winter: 9, spring: 4, summer: 1, autumn: 2 };

let count = 0;

/** Picks what comes loose. Chance is fine here: it only happens in the browser, never in the page's HTML. */
export const letGo = (season: Season, growths: Growth[]): Fall => {
  const { random } = Math;
  const loose = season === 'winter' ? growths : growths.filter(({ kind }) => kind === (season === 'spring' ? 'blossom' : 'leaf'));

  return {
    id: (count += 1),
    season,
    pieces: Array.from({ length: loose.length ? COUNT[season] : 0 }, () => {
      const { x, y, angle } = loose[Math.floor(random() * loose.length)]!;
      return {
        x,
        y,
        angle,
        scale: between(random, 0.7, 1.15),
        drift: -between(random, 12, 70),
        turn: between(random, -160, 160),
        // Snow drops, petals and leaves sail.
        seconds: season === 'winter' ? between(random, 1.8, 3) : between(random, 4, 6),
        delay: between(random, 0.1, 0.9),
      };
    }),
  };
};

/** What the branch lets go of when it is stirred: it sinks beside the branch and fades away. */
const BranchFall = ({ fall: { season, pieces }, className }: { fall: Fall; className?: string }) => (
  <Air
    className={className}
    viewBox={`0 0 ${BRANCH_SIZE.width} ${BRANCH_SIZE.height}`}
    data-season={season}
    focusable='false'
  >
    {pieces.map(({ x, y, angle, scale, drift, turn, seconds, delay }, index) => (
      <g key={index} transform={`translate(${x} ${y})`}>
        <Sinking
          style={
            {
              '--drift': `${drift}px`,
              animationDuration: `${seconds}s`,
              animationDelay: `${delay}s`,
            } as CSSProperties
          }
        >
          <Turning
            style={
              {
                '--turn': `${turn}deg`,
                animationDuration: `${seconds}s`,
                animationDelay: `${delay}s`,
              } as CSSProperties
            }
          >
            <g transform={`rotate(${angle})scale(${scale})`}>
              {season === 'winter' && <circle r='2.8' />}
              {season === 'spring' && <ellipse rx='5' ry='3.4' />}
              {(season === 'summer' || season === 'autumn') && <path d={LEAF_FROM_FOOT} />}
            </g>
          </Turning>
        </Sinking>
      </g>
    ))}
  </Air>
);

export default BranchFall;

const sink = keyframes`
  0% { opacity: 0; translate: 0 0; }
  12% { opacity: 1; }
  45% { translate: calc(var(--drift) * 0.75) 90px; }
  70% { opacity: 0.9; }
  100% { opacity: 0; translate: var(--drift) 230px; }
`;

const turnOver = keyframes`
  to { rotate: var(--turn); }
`;

const Air = styled.svg`
  overflow: visible;

  &[data-season='winter'] {
    fill: ${color.branch.snow};
    stroke: ${color.branch.snowShade};
    stroke-width: 0.8;
  }

  &[data-season='spring'] {
    fill: ${color.branch.blossomPink};
  }

  &[data-season='summer'] {
    fill: ${color.branch.summerLeafAlt};
  }

  &[data-season='autumn'] {
    fill: ${color.branch.autumnLeafAlt};
  }
`;

const Sinking = styled.g`
  animation: ${sink} ${motion.easing.sway} both;
`;

const Turning = styled.g`
  animation: ${turnOver} ${motion.easing.sway} both;
`;
