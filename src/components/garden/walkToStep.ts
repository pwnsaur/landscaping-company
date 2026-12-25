import { clamp, smooth } from '@/drawing/ease';
import { beginWalk, endWalk } from '@/utils/pageWalk';

import { STEP_RESTS } from './timeline';

/** A step away takes a good second, all the way through the story about two and a half (ms, and ms per screen). */
const SET_OFF = 700;
const PER_SCREEN = 650;

/** The visitor does something else: the page is theirs again at once. */
const INTERRUPTIONS = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;

/**
 * Walks the page to where a step is told, slowly enough to watch the garden change on the way.
 * `track` is the tall element that is scrolled through. Returns what ends the walk.
 */
export const walkToStep = (track: HTMLElement, step: number) => {
  const from = window.scrollY;
  const way = track.getBoundingClientRect().top + (STEP_RESTS[step] ?? 0) * (track.offsetHeight - window.innerHeight);
  const duration = SET_OFF + (Math.abs(way) / window.innerHeight) * PER_SCREEN;
  const since = performance.now();
  let frame = 0;

  const stop = () => {
    window.cancelAnimationFrame(frame);
    endWalk();
    for (const type of INTERRUPTIONS) window.removeEventListener(type, stop);
  };

  const walk = (now: number) => {
    const share = clamp((now - since) / duration);
    window.scrollTo(0, from + way * smooth(share));
    if (share < 1) frame = window.requestAnimationFrame(walk);
    else stop();
  };

  for (const type of INTERRUPTIONS) window.addEventListener(type, stop, { passive: true });
  beginWalk(from + way);
  frame = window.requestAnimationFrame(walk);
  return stop;
};
