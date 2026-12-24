'use client';

import { type CSSProperties, useEffect, useState } from 'react';
import styled, { keyframes } from 'styled-components';

import { color, layout } from '@/design-system';
import { usePathname } from '@/i18n/navigation';
import { besideBar } from '@/lib/besideBar';
import { hourOn, noteHour } from '@/utils/evening';

import Air from './Air';
import { landAt, LANDSCAPE_HEIGHT, LANDSCAPE_WIDTH, type Treeline } from './treeline';
import TreelinePath from './TreelinePath';

type House = {
  /** Where on the ridge it stands: in a clearing, close to the trees. */
  x: number;
  size: number;
  /** The hour its light comes on. */
  litAt: number;
};

type Hill = { fill: string; late: string; line: Treeline; houses: House[] };

const HILLS: Hill[] = [
  {
    fill: color.scene.duskHillFar,
    late: color.scene.lateHillFar,
    line: { seed: 21, land: 250, roll: 34, trees: [8, 22], clearings: 0.55 },
    houses: [{ x: 880, size: 0.55, litAt: 4 }],
  },
  {
    fill: color.scene.duskHillMid,
    late: color.scene.lateHillMid,
    line: { seed: 12, land: 352, roll: 30, trees: [16, 44], clearings: 0.5 },
    houses: [
      { x: 690, size: 0.8, litAt: 3 },
      { x: 1240, size: 0.75, litAt: 4 },
    ],
  },
  {
    fill: color.scene.duskHillNear,
    late: color.scene.lateHillNear,
    line: { seed: 27, land: 462, roll: 26, trees: [18, 48], clearings: 0.5 },
    houses: [
      { x: 1075, size: 0.95, litAt: 3 },
      { x: 170, size: 0.9, litAt: 4 },
    ],
  },
];

/** Seen from the side: walls, a roof with eaves and a chimney. The same colour as its hill, like the trees. */
const HOUSE = 'M-22 3V-15H-27L-19 -30H7V-36H12V-30H19L27 -15H22V3Z';

/** How late it looks from hour to hour (0 = sunset, 1 = the last light), and how far the sun has sunk. */
const HOURS = [
  { late: 0, sun: 0 },
  { late: 0.15, sun: 34 },
  { late: 0.35, sun: 66 },
  { late: 0.75, sun: 112 },
  { late: 1, sun: 210 },
] as const;

const blend = (from: string, to: string, share: number) =>
  share === 0 ? from : `color-mix(in srgb, ${to} ${Math.round(share * 100)}%, ${from})`;

/**
 * The evening behind `Horizon`. It moves on with the visitor (`utils/evening`): the sun is lower on
 * every new page, then it has set, and lights come on in the houses that stood there all along. The
 * sky stays light enough for the dark words in it.
 *
 * A client component also because the hills are long paths: a server component's output is sent
 * twice (as HTML and as data).
 */
const Dusk = () => {
  const path = usePathname();
  const [hour] = useState(() => hourOn(path));
  useEffect(() => noteHour(hour), [hour]);
  const { late, sun } = HOURS[hour]!;
  const haze = blend(color.scene.dawn, color.scene.lateSky, late);
  const lowSky = blend(color.scene.duskSky, color.scene.lateSky, late);

  return (
    <Scene
      aria-hidden='true'
      {...besideBar([
        { at: 0, colour: 'transparent' },
        { at: 0.48, colour: haze },
        { at: 1, rem: -14, colour: lowSky },
        // The hills, on the way to the dark footer.
        { at: 1, rem: -4, colour: blend(color.scene.duskHillNear, color.scene.lateHillNear, late) },
      ])}
      style={{ '--sky': haze, '--low-sky': lowSky } as CSSProperties}
    >
      <Hills
        viewBox={`0 0 ${LANDSCAPE_WIDTH} ${LANDSCAPE_HEIGHT}`}
        preserveAspectRatio='xMidYMax slice'
        focusable='false'
      >
        <defs>
          {HILLS.map((hill, index) => {
            const fill = blend(hill.fill, hill.late, late);
            return (
              <linearGradient key={index} id={`dusk-${index}`} x1='0' y1='0' x2='0' y2='1'>
                <stop offset='0' stopColor={fill} />
                {/* Haze gathers at the foot of each hill. */}
                <stop offset='1' stopColor={`color-mix(in srgb, ${fill} ${30 + late * 35}%, ${haze})`} />
              </linearGradient>
            );
          })}
          <radialGradient id='dusk-glow'>
            <stop offset='0' stopColor={color.scene.sun} stopOpacity='0.75' />
            <stop offset='1' stopColor={color.scene.sun} stopOpacity='0' />
          </radialGradient>
          <radialGradient id='dusk-lamp'>
            <stop offset='0' stopColor={color.scene.window} stopOpacity='0.5' />
            <stop offset='1' stopColor={color.scene.window} stopOpacity='0' />
          </radialGradient>
        </defs>
        <g transform={`translate(0 ${sun})`}>
          <Sun>
            <circle cx='1090' cy='214' r='300' fill='url(#dusk-glow)' />
            <circle cx='1090' cy='214' r='70' fill={color.scene.duskSun} />
          </Sun>
        </g>
        {HILLS.map(({ line, houses, late: lateFill, fill }, index) => (
          <g key={index}>
            <TreelinePath line={line} fill={`url(#dusk-${index})`} />
            {houses.map(({ x, size, litAt }) => (
              <g key={x} transform={`translate(${x} ${Math.round(landAt(line, x))}) scale(${size})`}>
                <path d={HOUSE} fill={blend(fill, lateFill, late)} />
                {hour >= litAt && (
                  <Light>
                    <circle cx='-9' cy='-9' r='30' fill='url(#dusk-lamp)' />
                    <path d='M-13 -13H-5V-4H-13Z' fill={color.scene.window} />
                  </Light>
                )}
              </g>
            ))}
          </g>
        ))}
      </Hills>
      <Air />
    </Scene>
  );
};

export default Dusk;

/**
 * When the last things have happened: the scene has come up this far from the lower edge, where they
 * are seen. The footer below is always higher than that, so every visitor gets there.
 */
const ALL_DONE = 'entry-crossing calc(100% + 15rem)';

/**
 * From where the sun hangs when the scene comes into view, down to its place behind the hills. No
 * higher, or it would pass behind the closing words.
 */
const sunset = keyframes`
  from { transform: translateY(-2.75rem); }
`;

const Scene = styled.div`
  position: absolute;
  inset: 0;
  overflow: clip;
  pointer-events: none;
  background: linear-gradient(
    180deg,
    transparent 0%,
    var(--sky) 48%,
    var(--low-sky) 100%
  );
`;

/** Part of the drawing, so it meets the hills at the same place on every screen. */
const Sun = styled.g`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${sunset} linear both;
      animation-timeline: --dusk;
      animation-range: entry-crossing 70% ${ALL_DONE};
    }
  }
`;

const comeOn = keyframes`
  from { opacity: 0; }
`;

/** Comes on while the visitor is looking: well above the thumb. */
const Light = styled.g`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${comeOn} linear both;
      animation-timeline: --dusk;
      animation-range: entry-crossing calc(100% + 4rem) ${ALL_DONE};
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
