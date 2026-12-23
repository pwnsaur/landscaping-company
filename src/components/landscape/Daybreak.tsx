import styled, { css, keyframes } from 'styled-components';

import { color, tokens } from '@/design-system';
import { besideBar } from '@/lib/besideBar';

import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, type Treeline } from './treeline';
import TreelinePath from './TreelinePath';

/** From the night behind them to the light in front, each edge a little paler than the last. */
const RIDGES: { fill: string; line: Treeline }[] = [
  { fill: color.scene.grassMidDark, line: { seed: 31, land: 120, roll: 30, trees: [14, 44], clearings: 0.4 } },
  { fill: color.scene.grassFar, line: { seed: 12, land: 235, roll: 28, trees: [16, 50], clearings: 0.45 } },
  { fill: color.scene.hillMid, line: { seed: 22, land: 345, roll: 24, trees: [14, 44], clearings: 0.5 } },
];

/** What the scrollbar stands beside: roughly the colours of the ridges and the mist. */
const BESIDE = besideBar([
  { at: 0, colour: tokens.color.scene.ground },
  { at: 0.3, colour: tokens.color.scene.grassMidDark },
  { at: 0.5, colour: tokens.color.scene.hillMid },
  { at: 0.68, colour: tokens.color.scene.dawn },
  { at: 1, colour: tokens.color.bg.canvas },
]);

/**
 * The way out of a dark section into a light one: the night thins, forest edges come out of the
 * morning mist, and the mist becomes the page. Stands between the two, without an edge of its own.
 */
const Daybreak = () => (
  <Scene aria-hidden='true' {...BESIDE}>
    <Ridges viewBox={`0 0 ${LANDSCAPE_WIDTH} ${LANDSCAPE_HEIGHT}`} preserveAspectRatio='xMidYMid slice' focusable='false'>
      <defs>
        {RIDGES.map(({ fill }, index) => (
          <linearGradient key={index} id={`daybreak-${index}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor={fill} />
            <stop offset='0.55' stopColor={RIDGES[index + 1]?.fill ?? color.scene.dawn} />
          </linearGradient>
        ))}
      </defs>
      {RIDGES.map(({ line }, index) => (
        <Ridge key={index} $depth={index} line={line} fill={`url(#daybreak-${index})`} />
      ))}
    </Ridges>
    <Mist />
  </Scene>
);

export default Daybreak;

const come = keyframes`
  from { transform: translateY(var(--from)); }
`;

const Scene = styled.div`
  view-timeline: --daybreak block;
  position: relative;
  height: clamp(24rem, 46vw, 40rem);
  /* A hair over the section above, so no line shows between them. */
  top: -1px;
  overflow: clip;
  pointer-events: none;
  background: linear-gradient(${tokens.color.scene.ground}, ${color.scene.grassMidDark} 45%);
`;

const Ridges = styled.svg`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  max-width: none;
`;

/** The nearer ones rise a little further while the scene comes up the screen. */
const Ridge = styled(TreelinePath)<{ $depth: number }>`
  --from: ${({ $depth }) => 24 + $depth * 26}px;

  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      ${css`
        animation: ${come} linear both;
      `}
      animation-timeline: --daybreak;
      animation-range: entry 0% cover 70%;
    }
  }
`;

/** Thickens until it is the page. */
const Mist = styled.div`
  position: absolute;
  inset: 48% 0 -1px;
  background: linear-gradient(transparent, ${color.scene.dawn} 48%, ${color.bg.canvas});
`;
