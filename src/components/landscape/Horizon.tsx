import type { ReactNode } from 'react';
import styled, { css, keyframes } from 'styled-components';

import { color, layout, z } from '@/design-system';

import { LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, treelinePath } from './treeline';

const HILLS = [
  {
    fill: color.scene.duskHillFar,
    path: treelinePath({ seed: 21, land: 250, roll: 34, trees: [8, 22], clearings: 0.55 }),
  },
  {
    fill: color.scene.duskHillMid,
    path: treelinePath({ seed: 12, land: 352, roll: 30, trees: [16, 44], clearings: 0.5 }),
  },
  {
    fill: color.scene.duskHillNear,
    path: treelinePath({ seed: 27, land: 462, roll: 26, trees: [18, 48], clearings: 0.5 }),
  },
];

type HorizonProps = {
  children: ReactNode;
  /** Take up the rest of the screen (pages with little else on them). */
  fill?: boolean;
};

/**
 * The end of a page: its last words in an evening sky, with the sun going down behind the
 * hills and the footer's meadow in front. The home page opens in the morning; every page
 * closes at dusk. Must be the last child of `Page` (it covers the page's bottom padding).
 */
const Horizon = ({ children, fill = false }: HorizonProps) => (
  <Section $fill={fill}>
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
        {HILLS.map(({ path }, index) => (
          <path key={index} d={path} fill={`url(#dusk-${index})`} />
        ))}
      </Hills>
    </Scene>
    <Content>{children}</Content>
  </Section>
);

export default Horizon;

/** From where the sun hangs when the scene comes into view, down to its place behind the hills. */
const sunset = keyframes`
  from { transform: translateY(-7rem); }
`;

const Section = styled.section<{ $fill: boolean }>`
  view-timeline: --dusk block;
  position: relative;
  isolation: isolate;
  width: 100%;
  margin-bottom: calc(-1 * ${layout.pageBottom});
  padding-bottom: ${layout.horizon};
  ${({ $fill }) =>
    $fill &&
    css`
      flex: 1;
    `}
`;

const Scene = styled.div`
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    ${color.bg.canvas} 0%,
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

const Content = styled.div`
  position: relative;
  z-index: ${z.raised};
`;
