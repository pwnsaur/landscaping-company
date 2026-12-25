'use client';

import { type CSSProperties, useEffect, useEffectEvent, useRef, useState } from 'react';
import styled, { css, keyframes } from 'styled-components';

import { color, layout, motion, z } from '@/design-system';
import { onBlow } from '@/drawing/breeze';
import { LEAF_FROM_FOOT, LEAF_IN_LIGHT } from '@/drawing/leafPath';
import { usePathname } from '@/i18n/navigation';
import { isReturningVisit } from '@/utils/pageReturn';

import BranchFall, { type Fall, letGo } from './BranchFall';
import { BRANCH_SIZE, type BranchDrawing, growBranch, type Season } from './growBranch';

const drawings = new Map<Season, BranchDrawing>();

const drawingFor = (season: Season) => {
  const drawing = drawings.get(season) ?? growBranch(season);
  drawings.set(season, drawing);
  return drawing;
};

/** Scrolling this hard moves a branch as well, not only the grass. */
const BRISK = 0.25;
/** A pointer that keeps moving about doesn't shake it all the time. */
const REST_MS = 6000;

/**
 * A branch over the top of every inner page (the home page has its own morning), dressed for the
 * season outside. It belongs to the layout: it unfolds once and then stays from page to page.
 * Resting since December 2026: only /design-system shows it. To bring it back, put
 * `<Branch season={seasonOf(new Date().getMonth())} />` first into the shell of `Layout`.
 *
 * A new page stirs it a little, and so do a brisk scroll and a pointer brushing past; then it lets
 * go of a little snow, a petal or a leaf.
 */
const Branch = ({ season }: { season: Season }) => {
  const pathname = usePathname();
  const branchRef = useRef<HTMLDivElement>(null);
  const lastPath = useRef(pathname);
  const lastStir = useRef(0);
  const [fall, setFall] = useState<Fall>();
  const isShown = pathname !== '/';

  const stir = useEffectEvent((strength: number) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    lastStir.current = performance.now();
    branchRef.current?.animate?.(
      { rotate: [0, -1.5, 0.7, -0.3, 0].map((angle) => `${angle * strength}deg`) },
      { duration: 1900, easing: 'ease-in-out' }
    );
    setFall(letGo(season, drawingFor(season).growths));
  });

  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a page change is what lets it fall, and only an effect sees one
    if (isReturningVisit()) setFall(undefined);
    else stir(1);
  }, [pathname]);

  useEffect(() => {
    if (!isShown) return;
    // Not while it is still unfolding.
    lastStir.current = performance.now();

    const brush = ({ clientX, clientY }: PointerEvent) => {
      if (performance.now() - lastStir.current < REST_MS) return;
      const box = branchRef.current?.getBoundingClientRect();
      if (!box || clientX < box.left || clientY < box.top || clientY > box.bottom) return;
      stir(0.6);
    };

    const calm = onBlow((strength) => {
      if (Math.abs(strength) < BRISK || performance.now() - lastStir.current < REST_MS) return;
      stir(Math.sign(strength) * 0.7);
    });

    window.addEventListener('pointermove', brush, { passive: true });
    return () => {
      calm();
      window.removeEventListener('pointermove', brush);
    };
  }, [isShown]);

  if (!isShown) return null;

  return (
    <Place aria-hidden='true'>
      <Stirred ref={branchRef}>
        <BranchPicture season={season} />
      </Stirred>
      {fall && <Falling key={fall.id} fall={fall} />}
    </Place>
  );
};

export default Branch;

/** The drawing by itself (also shown season by season on /design-system). */
export const BranchPicture = ({ season }: { season: Season }) => {
  const { stems, growths } = drawingFor(season);
  const isWinter = season === 'winter';

  return (
    <Picture
      data-season={season}
      viewBox={`0 0 ${BRANCH_SIZE.width} ${BRANCH_SIZE.height}`}
      focusable='false'
    >
      <defs>
        <g id={`${season}-leaf`}>
          <path d={LEAF_FROM_FOOT} />
          <path style={paint.lit} d={LEAF_IN_LIGHT} />
        </g>
        <g id={`${season}-blossom`}>
          {[0, 72, 144, 216, 288].map((turn) => (
            <ellipse key={turn} cx='5.6' rx='5' ry='4.1' transform={`rotate(${turn})`} />
          ))}
          <circle style={paint.heart} r='2.2' />
        </g>
        <path id={`${season}-bud`} d='M-1-1.6C3-2.6 6-1.6 8 0C6 1.6 3 2.6-1 1.6Z' />
        <g id={`${season}-berries`}>
          <path style={paint.stalks} d={BERRIES.map(([x, y]) => `M0 0Q${x * 0.35} ${y * 0.7} ${x} ${y}`).join('')} />
          {BERRIES.map(([x, y]) => (
            <g key={`${x} ${y}`} transform={`translate(${x} ${y})`}>
              <circle style={paint.rim} r='5.1' />
              <circle r='4.5' />
              <circle style={paint.lit} cx='-1.4' cy='-1.6' r='1.5' />
            </g>
          ))}
          {isWinter && (
            <path
              style={paint.snow}
              d='M-17 10C-17 5-12 3-9 4C-7-1-1-1 1 1C4-1 9 1 10 4C14 3 18 6 17 10C15 12 13 9 11 11C9 13 7 8 4 9C1 11-1 8-4 9C-7 11-8 9-10 11C-13 13-15 11-17 10Z'
            />
          )}
        </g>
      </defs>
      {stems.map(({ d, width, at, length }) => (
        <path
          key={`${d}${width}`}
          className='stem'
          d={d}
          pathLength='1'
          strokeWidth={width}
          style={{ '--at': at, '--length': length } as CSSProperties}
        />
      ))}
      {isWinter && (
        <g className='on-bough'>
          <path className='snow-shade' d={stems[0]?.d} />
          <path className='snow-line' d={stems[0]?.d} />
        </g>
      )}
      {growths.map(({ kind, x, y, angle, scale, tone, at }) => (
        <g key={`${x} ${y} ${angle}`} transform={`translate(${x} ${y})rotate(${angle})scale(${scale})`}>
          <use href={`#${season}-${kind}`} className={`${kind} tone-${tone}`} style={{ '--at': at } as CSSProperties} />
        </g>
      ))}
    </Picture>
  );
};

/** Inside a symbol: styles that depend on what is around it don't reach the copies `<use>` makes. */
const paint = {
  lit: { fill: color.branch.lit },
  heart: { fill: color.branch.heart },
  rim: { fill: color.branch.berryShade },
  stalks: { fill: 'none', stroke: color.branch.wood, strokeWidth: 0.8 },
  snow: { fill: color.branch.snow, stroke: color.branch.snowShade, strokeWidth: 0.7 },
} satisfies Record<string, CSSProperties>;

/** A rowan cluster, hanging from 0,0. The ones in front come last. */
const BERRIES = [
  [-15, 13],
  [15, 12],
  [-5, 11],
  [6, 10],
  [-10, 20],
  [11, 20],
  [0, 18.5],
  [-4, 27],
  [6, 27],
] as const;

const sway = keyframes`
  0% { transform: rotate(-0.7deg); }
  40% { transform: rotate(0.5deg); }
  60% { transform: rotate(0.15deg); }
  100% { transform: rotate(1deg); }
`;

const unfold = keyframes`
  from { scale: 0; }
`;

const reach = keyframes`
  from { stroke-dasharray: 0 2; }
`;

const appear = keyframes`
  from { opacity: 0; }
`;

const Place = styled.div`
  position: absolute;
  z-index: ${z.behind};
  top: 0;
  right: 0;
  left: 0;
  /* Swaying past the edge of the page must not make it scroll sideways. */
  height: 40rem;
  overflow: clip;
  pointer-events: none;
  background: radial-gradient(ellipse 70% 80% at 92% 0%, ${color.branch.light}, transparent);
`;

const branchPlace = css`
  position: absolute;
  top: calc(${layout.navHeight} - 0.75rem);
  right: 0;
  width: clamp(15rem, 44vw, 37.5rem);
`;

const Stirred = styled.div`
  ${branchPlace}
  transform-origin: 100% 14%;
`;

const Falling = styled(BranchFall)`
  ${branchPlace}
`;

/** Unfolds from the edge of the page to its tip, then sways as one piece, which costs nothing. */
const Picture = styled.svg`
  width: 100%;
  overflow: visible;
  transform-origin: 100% 14%;

  .stem {
    fill: none;
    stroke: ${color.branch.wood};
    /* Only as much of the line as this one covers (see Stem). */
    stroke-dasharray: var(--length) 2;
  }

  .on-bough {
    fill: none;
    stroke-linecap: round;
    translate: 0 -2.2px;
  }

  .snow-shade {
    stroke: ${color.branch.snowShade};
    stroke-width: 3.6;
  }

  .snow-line {
    stroke: ${color.branch.snow};
    stroke-width: 2.6;
    translate: 0 -0.4px;
  }

  .bud {
    fill: ${color.branch.bud};
  }

  .blossom {
    fill: ${color.branch.blossom};
  }

  .blossom.tone-0 {
    fill: ${color.branch.blossomPink};
  }

  .berries {
    fill: ${color.branch.berry};
  }

  &[data-season='spring'] .leaf {
    fill: ${color.branch.springLeaf};
  }

  &[data-season='spring'] .leaf.tone-1 {
    fill: ${color.branch.springLeafAlt};
  }

  &[data-season='summer'] .leaf {
    fill: ${color.branch.summerLeaf};
  }

  &[data-season='summer'] .leaf.tone-1 {
    fill: ${color.branch.summerLeafAlt};
  }

  &[data-season='summer'] .leaf.tone-2 {
    fill: ${color.branch.springLeaf};
  }

  &[data-season='autumn'] .leaf {
    fill: ${color.branch.autumnLeaf};
  }

  &[data-season='autumn'] .leaf.tone-1 {
    fill: ${color.branch.autumnLeafAlt};
  }

  &[data-season='autumn'] .leaf.tone-2 {
    fill: ${color.branch.heart};
  }

  @media (prefers-reduced-motion: no-preference) {
    will-change: transform;
    animation: ${sway} 9s ${motion.easing.sway} infinite alternate;

    .stem {
      animation: ${reach} 900ms ${motion.easing.out} calc(var(--at) * 900ms) backwards;
    }

    use {
      animation: ${unfold} 900ms ${motion.easing.emphasized} calc(250ms + var(--at) * 1100ms) backwards;
    }

    .on-bough {
      animation: ${appear} 900ms ${motion.easing.out} 900ms backwards;
    }
  }
`;
