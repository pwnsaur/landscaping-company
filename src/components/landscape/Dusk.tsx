'use client';

import styled, { keyframes } from 'styled-components';

import { color, layout } from '@/design-system';

import Air from './Air';
import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, type Treeline } from './treeline';
import TreelinePath from './TreelinePath';

const HILLS: { fill: string; line: Treeline }[] = [
  {
    fill: color.scene.duskHillFar,
    line: { seed: 21, land: 250, roll: 34, trees: [8, 22], clearings: 0.55 },
  },
  {
    fill: color.scene.duskHillMid,
    line: { seed: 12, land: 352, roll: 30, trees: [16, 44], clearings: 0.5 },
  },
  {
    fill: color.scene.duskHillNear,
    line: { seed: 27, land: 462, roll: 26, trees: [18, 48], clearings: 0.5 },
  },
];

/**
 * The evening behind `Horizon`. A client component although nothing here moves by script: the
 * hills are long paths, and a server component's output is sent twice (as HTML and as data).
 */
const Dusk = () => (
  <Scene aria-hidden='true'>
    <Hills
      viewBox={`0 0 ${LANDSCAPE_WIDTH} ${LANDSCAPE_HEIGHT}`}
      preserveAspectRatio='xMidYMax slice'
      focusable='false'
    >
      <defs>
        {HILLS.map(({ fill: colour }, index) => (
          <linearGradient key={index} id={`dusk-${index}`} x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0' stopColor={colour} />
            {/* Haze gathers at the foot of each hill. */}
            <stop offset='1' stopColor={`color-mix(in srgb, ${colour} 30%, ${color.scene.dawn})`} />
          </linearGradient>
        ))}
        <radialGradient id='dusk-glow'>
          <stop offset='0' stopColor={color.scene.sun} stopOpacity='0.75' />
          <stop offset='1' stopColor={color.scene.sun} stopOpacity='0' />
        </radialGradient>
      </defs>
      <Sun>
        <circle cx='1090' cy='214' r='300' fill='url(#dusk-glow)' />
        <circle cx='1090' cy='214' r='70' fill={color.scene.duskSun} />
      </Sun>
      {HILLS.map(({ line }, index) => (
        <TreelinePath key={index} line={line} fill={`url(#dusk-${index})`} />
      ))}
    </Hills>
    <Air />
  </Scene>
);

export default Dusk;

/**
 * From where the sun hangs when the scene comes into view, down to its place behind the hills. No
 * higher, or it would pass behind the closing words.
 */
const sunset = keyframes`
  from { transform: translateY(-3.5rem); }
`;

const Scene = styled.div`
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    transparent 0%,
    ${color.scene.dawn} 48%,
    ${color.scene.duskSky} 100%
  );
`;

/** Part of the drawing, so it meets the hills at the same place on every screen. */
const Sun = styled.g`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${sunset} linear both;
      animation-timeline: --dusk;
      animation-range: entry-crossing 45% entry-crossing 100%;
    }
  }
`;

const Hills = styled.svg`
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: calc(${layout.horizon} * 1.15);
  max-width: none;
  overflow: visible;
`;
