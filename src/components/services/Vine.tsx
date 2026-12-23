'use client';

import { type CSSProperties, useLayoutEffect, useRef, useState } from 'react';
import styled, { css, keyframes } from 'styled-components';

import { color, LEAF_PATH } from '@/design-system';
import { growVine, type VineStop } from '@/lib/vine';

/** Where the vine stands beside the words on wide screens, in parts of the width. */
const GUTTER = { left: 0.3725, right: 0.6275 } as const;
/** From the top of the words to the middle of their first line, where the leaf is on small screens. */
const FIRST_LINE = 20;
/** The leaf opens while the vine grows this much further. */
const UNFOLDING = 70;

type Drawing = ReturnType<typeof growVine> & { width: number; height: number; stops: VineStop[] };

/** Reads from the page where the vine has to pass. Every chapter holds a photo and then its words. */
const measure = (list: HTMLElement): Drawing => {
  const width = list.clientWidth;

  const stops = [...list.querySelectorAll<HTMLElement>('[data-chapter]')].map((chapter, index) => {
    const [photo, copy] = chapter.querySelectorAll<HTMLElement>('[data-photo], [data-copy]');
    const isStacked = copy!.offsetTop >= photo!.offsetTop + photo!.offsetHeight;
    const isEven = index % 2 === 0;
    const top = chapter.offsetTop;
    const bottom = top + chapter.offsetHeight;

    return isStacked
      ? { x: isEven ? 0.5 : width - 0.5, top, bottom, leaf: top + copy!.offsetTop + FIRST_LINE }
      : { x: Math.round(width * GUTTER[isEven ? 'right' : 'left']) + 0.5, top, bottom, leaf: (top + bottom) / 2 };
  });

  return { ...growVine(stops), width, height: stops.at(-1)?.leaf ?? 0, stops };
};

/**
 * The stem that grows down the services as you scroll, crossing from side to side, with a leaf at
 * each of them. One line, grown by its own length, so it is as calm across as it is down. It is the
 * last item of the list whose chapters it runs along.
 */
const Vine = () => {
  const item = useRef<HTMLLIElement>(null);
  const [drawing, setDrawing] = useState<Drawing>();

  useLayoutEffect(() => {
    const list = item.current?.parentElement;
    if (!list) return;

    const draw = () => setDrawing(measure(list));
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  return (
    <Item ref={item} aria-hidden='true'>
      {drawing && (
        <Drawn
          width={drawing.width}
          height={drawing.height}
          style={{ '--unfolding': `${(UNFOLDING / drawing.length) * 100}%` } as CSSProperties}
          focusable='false'
        >
          <Line d={drawing.path} pathLength={1} />
          {drawing.stops.map(({ x, leaf }, index) => (
            // Leans towards the words. The stem end of the leaf is its lower right corner.
            <g
              key={index}
              transform={`translate(${x} ${leaf}) scale(${index % 2 === 0 ? -1 : 1} 1) translate(-20.5 -20.5)`}
            >
              <Leaf d={LEAF_PATH} style={{ '--reached': `${drawing.leaves[index]! * 100}%` } as CSSProperties} />
            </g>
          ))}
        </Drawn>
      )}
    </Item>
  );
};

export default Vine;

const grow = keyframes`
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
`;

const open = keyframes`
  from { scale: 0; }
`;

const onScroll = (animation: ReturnType<typeof keyframes>, range: string) => css`
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      animation: ${animation} linear both;
      animation-timeline: --vine;
      animation-range: ${range};
    }
  }
`;

/** Takes no place among the chapters. */
const Item = styled.li`
  position: absolute;
  inset: 0;
  pointer-events: none;
`;

const Drawn = styled.svg`
  position: absolute;
  top: 0;
  left: 0;
  max-width: none;
  overflow: visible;
  view-timeline: --vine block;
  /* It starts at the middle of the screen. On the way down it gets a little ahead of the page, while
     crossing the page catches up. */
  view-timeline-inset: 0% 50%;
`;

const Line = styled.path`
  fill: none;
  stroke: ${color.border.strong};
  stroke-dasharray: 1 2;
  ${onScroll(grow, 'entry-crossing 0% entry-crossing 100%')}
`;

const Leaf = styled.path`
  fill: ${color.accent.default};
  transform-origin: 20.5px 20.5px;
  ${onScroll(open, 'entry-crossing var(--reached) entry-crossing calc(var(--reached) + var(--unfolding))')}
`;
