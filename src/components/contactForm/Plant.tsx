import styled, { css, keyframes } from 'styled-components';

import { color, motion, transition } from '@/design-system';
import { LEAF_FROM_FOOT, LEAF_IN_LIGHT } from '@/drawing/leafPath';

type PlantProps = {
  /** How many fields are filled in well, out of `STAGES`. */
  stage: number;
  /** The message is sent: the bud opens. */
  isInBloom?: boolean;
  className?: string;
};

export const STAGES = 4;

type Point = readonly [number, number];

const SIZE = { width: 120, height: 400 } as const;

/** Two gentle bends from the ground to the tip. */
const STEM: readonly (readonly [Point, Point, Point, Point])[] = [
  [[60, 400], [50, 330], [72, 280], [63, 215]],
  [[63, 215], [54, 150], [50, 105], [62, 52]],
];
const TIP = STEM[1]![3];

const STEM_PATH = STEM.map(([from, a, b, to], index) =>
  `${index === 0 ? `M${from.join(' ')}` : ''}C${a.join(' ')} ${b.join(' ')} ${to.join(' ')}`
).join('');

/** A point on the stem, from 0 at the ground to 1 at the tip. */
const onStem = (at: number): Point => {
  const [from, a, b, to] = STEM[at < 0.5 ? 0 : 1]!;
  const t = (at * 2) % 1;
  const mix = (axis: 0 | 1) =>
    Number(
      (
        (1 - t) ** 3 * from[axis] +
        3 * (1 - t) ** 2 * t * a[axis] +
        3 * (1 - t) * t ** 2 * b[axis] +
        t ** 3 * to[axis]
      ).toFixed(1)
    );
  return [mix(0), mix(1)];
};

/** `stage`: the leaf unfolds once this many fields are done. The first two are there from the start. */
const LEAVES = [
  { stage: 0, at: 0.05, side: 1, scale: 0.55, lift: 38 },
  { stage: 0, at: 0.06, side: -1, scale: 0.5, lift: 34 },
  { stage: 1, at: 0.17, side: 1, scale: 1.25, lift: 30 },
  { stage: 1, at: 0.25, side: -1, scale: 1.35, lift: 36 },
  { stage: 2, at: 0.38, side: 1, scale: 1.3, lift: 38 },
  { stage: 2, at: 0.46, side: -1, scale: 1.15, lift: 42 },
  { stage: 3, at: 0.59, side: 1, scale: 1.05, lift: 44 },
  { stage: 3, at: 0.67, side: -1, scale: 0.9, lift: 46 },
  { stage: 4, at: 0.78, side: 1, scale: 0.7, lift: 50 },
  { stage: 4, at: 0.85, side: -1, scale: 0.55, lift: 54 },
] as const;

const PETALS = Array.from({ length: 9 }, (_, index) => index * 40);

/**
 * Grows beside the contact form: a sprout at first, a little taller with every field that is filled
 * in well, in whatever order, and in flower once the message is sent. Decoration: errors and the
 * thank-you are told in words.
 */
const Plant = ({ stage, isInBloom = false, className }: PlantProps) => {
  const grown = isInBloom ? STAGES : stage;

  return (
    <Picture
      className={className}
      viewBox={`0 0 ${SIZE.width} ${SIZE.height}`}
      preserveAspectRatio='xMidYMax meet'
      aria-hidden='true'
      focusable='false'
      data-stage={isInBloom ? 'bloom' : grown}
    >
      <Stem
        d={STEM_PATH}
        pathLength='1'
        style={{ strokeDashoffset: 0.9 - (grown / STAGES) * 0.9 }}
      />
      {LEAVES.map(({ stage: from, at, side, scale, lift }, index) => (
        <g
          key={at}
          transform={`translate(${onStem(at).join(' ')})scale(${side * scale} ${scale})rotate(${-lift})`}
        >
          <Leaf $isOpen={grown >= from} $tone={index % 3}>
            <path d={LEAF_FROM_FOOT} />
            <path className='lit' d={LEAF_IN_LIGHT} />
          </Leaf>
        </g>
      ))}
      <g transform={`translate(${TIP.join(' ')})rotate(12)`}>
        <Bud $isOpen={grown === STAGES}>
          {isInBloom &&
            PETALS.map((turn, index) => (
              <g key={turn} transform={`rotate(${turn})`}>
                <Petal
                  d='M0-3C-9-12-9-27-2-31C-1-29 1-29 2-31C9-27 9-12 0-3Z'
                  style={{ animationDelay: `${250 + index * 45}ms` }}
                />
              </g>
            ))}
          <path className='bud' d='M0 6C-9 3-9-8 0-17C9-8 9 3 0 6Z' style={{ opacity: isInBloom ? 0 : 1 }} />
          <path className='cup' d='M0 8C-9 7-10-2-7-8C-5-3-2-2 0-6C2-2 5-3 7-8C10-2 9 7 0 8Z' style={{ opacity: isInBloom ? 0 : 1 }} />
          {isInBloom && <circle className='heart' r='7' />}
        </Bud>
      </g>
    </Picture>
  );
};

export default Plant;

const Picture = styled.svg`
  overflow: visible;
`;

const Stem = styled.path`
  fill: none;
  stroke: ${color.scene.grassMid};
  stroke-width: 2;
  stroke-dasharray: 1 1;
  ${transition('stroke-dashoffset', 'arrival', 'out')}
`;

const tones = [color.scene.grassMid, color.scene.grassMidLight, color.scene.grassFar];

/** Unfolds from the stem once the stem has reached it. */
const Leaf = styled.g<{ $isOpen: boolean; $tone: number }>`
  fill: ${({ $tone }) => tones[$tone]};
  scale: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  ${transition('scale', 'arrival', 'out')}
  ${({ $isOpen }) =>
    $isOpen &&
    css`
      transition-delay: ${motion.duration.slow};
    `}

  .lit {
    fill: ${color.branch.lit};
  }
`;

const Bud = styled.g<{ $isOpen: boolean }>`
  scale: ${({ $isOpen }) => ($isOpen ? 1 : 0)};
  ${transition('scale', 'arrival', 'out')}
  ${({ $isOpen }) =>
    $isOpen &&
    css`
      transition-delay: ${motion.duration.slower};
    `}

  .bud {
    fill: ${color.scene.poppy};
    ${transition('opacity', 'slow')}
  }

  .cup {
    fill: ${color.scene.grassMid};
    ${transition('opacity', 'slow')}
  }

  .heart {
    fill: ${color.scene.heart};
  }
`;

const open = keyframes`
  from { scale: 0; }
`;

const Petal = styled.path`
  fill: ${color.scene.poppy};
  stroke: ${color.bg.canvas};
  stroke-width: 0.6;
  animation: ${open} ${motion.duration.arrival} ${motion.easing.out} backwards;
`;
