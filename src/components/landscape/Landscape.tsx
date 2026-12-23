import styled, { css, keyframes } from 'styled-components';

import Meadow from '@/components/meadow/Meadow';
import { color, media, motion } from '@/design-system';

import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, type Treeline } from './treeline';
import TreelinePath from './TreelinePath';

const HILLS: { fill: string; line: Treeline }[] = [
  {
    fill: color.scene.hillFar,
    line: { seed: 4, land: 318, roll: 26, trees: [7, 20], clearings: 0.5 },
  },
  {
    fill: color.scene.hillMid,
    line: { seed: 9, land: 392, roll: 24, trees: [16, 46], clearings: 0.42 },
  },
  {
    fill: color.scene.hillNear,
    line: { seed: 15, land: 478, roll: 22, trees: [20, 58], clearings: 0.5 },
  },
];

type LandscapeProps = {
  /** Everything already in its place: no sunrise, no hills settling in. */
  isSettled?: boolean;
};

/**
 * The home page scene: morning sky, a low sun, forest edges fading into haze and a meadow in
 * front. Sky and hills are plain SVG in the page's HTML, so they show at once; the meadow
 * grows in on a canvas. Scrolling separates the layers a little (CSS only).
 */
const Landscape = ({ isSettled = false }: LandscapeProps) => (
  <Scene aria-hidden='true'>
    <Sun $isSettled={isSettled} />
    <Hills
      viewBox={`0 0 ${LANDSCAPE_WIDTH} ${LANDSCAPE_HEIGHT}`}
      preserveAspectRatio='xMidYMax slice'
      focusable='false'
    >
      <defs>
        {HILLS.map(({ fill }, index) => (
          <linearGradient key={index} id={`hill-${index}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor={fill} />
            {/* Haze gathers at the foot of each hill. */}
            <stop offset='1' stopColor={`color-mix(in srgb, ${fill} 20%, ${color.scene.hillFar})`} />
          </linearGradient>
        ))}
      </defs>
      {HILLS.map(({ line }, index) => (
        <Hill key={index} $depth={index} $isSettled={isSettled} line={line} fill={`url(#hill-${index})`} />
      ))}
    </Hills>
    <Mist />
    <Foreground scene='hero' />
  </Scene>
);

export default Landscape;

const sunrise = keyframes`
  from { opacity: 0; translate: 0 18%; }
`;

const settle = keyframes`
  from { opacity: 0; translate: 0 1.25rem; }
  to { opacity: 1; translate: 0 0; }
`;

const drift = keyframes`
  from { translate: -4% 0; }
  to { translate: 4% 0; }
`;

const part = keyframes`
  to { transform: translateY(var(--travel)); }
`;

/** Moves an element by `travel` while the hero scrolls away. Uses `transform`; entrances use `translate`. */
const depth = (travel: string) => css`
  --travel: ${travel};

  @supports (animation-timeline: scroll()) {
    @media (prefers-reduced-motion: no-preference) {
      animation-name: ${part};
      animation-duration: auto;
      animation-timing-function: linear;
      animation-timeline: scroll(root);
      animation-range: 0 100svh;
    }
  }
`;

const Scene = styled.div`
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    ${color.bg.canvas} 0%,
    ${color.bg.canvas} 22%,
    ${color.scene.dawn} 66%,
    ${color.scene.hillFar} 100%
  );
`;

const Sun = styled.div<{ $isSettled: boolean }>`
  position: absolute;
  top: 36%;
  left: 64%;
  width: clamp(5.5rem, 9vw, 8.5rem);
  aspect-ratio: 1;
  ${depth('32%')}

  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    animation: ${({ $isSettled }) =>
      $isSettled ? 'none' : css`${sunrise} 2600ms ${motion.easing.out} backwards`};
  }

  /* Glow */
  &::before {
    inset: -190%;
    background: radial-gradient(closest-side, ${color.scene.sun}, transparent);
    opacity: 0.55;
  }

  &::after {
    inset: 0;
    background: ${color.scene.sun};
  }

  ${media.down('lg')`
    top: 46%;
    left: 78%;
  `}

  /* Phones: half behind the forest edge, below the text. */
  ${media.down('md')`
    top: 65%;
    left: 46%;
  `}
`;

const Hills = styled.svg`
  position: absolute;
  left: 0;
  bottom: 0;
  width: 100%;
  height: 78%;
  max-width: none;

  ${media.down('md')`
    height: 58%;
  `}
`;

const Hill = styled(TreelinePath)<{ $depth: number; $isSettled: boolean }>`
  animation: ${({ $isSettled }) =>
    $isSettled ? 'none' : css`${settle} 1800ms ${motion.easing.out} backwards`};
  animation-delay: ${({ $depth }) => $depth * 120}ms;
`;

const Mist = styled.div`
  position: absolute;
  inset: 52% -10% 14%;
  background:
    radial-gradient(38% 34% at 24% 52%, ${color.scene.sun}, transparent),
    radial-gradient(44% 26% at 70% 62%, ${color.scene.sun}, transparent);
  opacity: 0.6;

  @media (prefers-reduced-motion: no-preference) {
    animation: ${drift} 26s ${motion.easing.standard} infinite alternate;
  }
`;

const Foreground = styled(Meadow)`
  position: absolute;
  inset: 0;
`;
