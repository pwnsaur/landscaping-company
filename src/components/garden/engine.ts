import { wantsStill } from '@/design-system';
import { during, smooth } from '@/drawing/ease';
import { openStage } from '@/drawing/stage';

import { createCamera } from './camera';
import { createEvening } from './evening';
import { createGround } from './ground';
import { createHouse } from './house';
import { createPlan } from './plan';
import { createPlanting } from './planting';
import { createSketch } from './sketch';
import { type Moment, shareOf, shotAt, storyAt, WHEN } from './timeline';

/** How quickly the picture catches up with the scroll, per second. Gives the camera some weight. */
const FOLLOW = 7;
/** The camera leans this far towards the pointer, in radians. */
const LEAN = { turn: 0.055, tilt: 0.022 };

/** Px between the text and the garden beside it. */
const TEXT_GAP = 24;

type Options = {
  /** The tall element that is scrolled through while the picture stays in place. */
  track: HTMLElement;
  /** Text the garden keeps clear of when it stands beside it. */
  text: HTMLElement;
  /** Called when the story moves: 1.5 is halfway through the second step. */
  onStory: (story: number) => void;
};

/**
 * Draws a plot that becomes a plan and then a garden as `track` is scrolled through. CSS
 * sets `--garden-held: 1` on the canvas when the page holds it in place meanwhile; otherwise it
 * shows the finished garden. Returns a cleanup function.
 */
export const growGarden = (canvas: HTMLCanvasElement, { track, text, onStory }: Options): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const isStill = wantsStill();
  const camera = createCamera();
  const sketch = createSketch(ctx, camera);
  const ground = createGround(sketch);
  const planting = createPlanting(sketch);
  const plan = createPlan(sketch, planting);
  const house = createHouse(sketch);
  const evening = createEvening(sketch);

  let width = 0;
  let height = 0;
  /** Share of the width that the text at the left needs. */
  let free = 0;
  /** The page holds the picture in place while `track` scrolls by. Otherwise the garden is shown finished. */
  let isHeld = false;
  let seconds = 0;
  let progress = -1;
  let story = -1;
  const lean = { x: 0, y: 0, toX: 0, toY: 0 };

  const draw = () => {
    const shot = shotAt(progress);
    // Straight above, it holds still.
    const leaning = 1 - during(shot.tilt, 1.2, 1.57);
    camera.look({
      turn: shot.turn + lean.x * LEAN.turn * leaning,
      tilt: Math.min(Math.PI / 2, shot.tilt + lean.y * LEAN.tilt * leaning),
      scale: Math.min((width * (1 - free)) / 43, height / 31) * shot.zoom,
      centerX: (width * (1 + free)) / 2,
      centerY: height * (0.5 + 0.07 * Math.cos(shot.tilt)),
    });
    const moment: Moment = {
      progress,
      seconds,
      isStill,
      evening: smooth(shareOf(progress, WHEN.evening)),
      years: smooth(shareOf(progress, WHEN.years)),
    };

    ctx.clearRect(0, 0, width, height);
    ctx.lineJoin = 'round';

    ground.drawPlot(moment);
    ground.drawLawn(moment);
    ground.drawBeds(moment);
    ground.drawPond(moment);
    ground.drawPaving(moment);
    planting.drawShadows(moment);
    plan.drawSurvey(moment);
    plan.drawPlan(moment);

    // Everything upright, from the back to the front.
    const standing = [
      { depth: house.depth(), draw: () => house.draw(moment) },
      { depth: evening.depth(), draw: () => evening.drawBenches(moment) },
      ...planting.standing(moment),
    ].sort((a, b) => b.depth - a.depth);
    for (const item of standing) item.draw();

    evening.drawDusk(moment, { width, height });
    evening.drawLamps(moment);
    evening.drawFire(moment);
    ctx.globalAlpha = 1;
  };

  const readScroll = () => {
    if (isStill || !isHeld) return 1;
    return Math.min(1, -track.getBoundingClientRect().top / (track.offsetHeight - window.innerHeight));
  };

  const report = () => {
    const next = Math.round(storyAt(progress) * 500) / 500;
    if (next === story) return;
    story = next;
    onStory(story);
  };

  const step = (ms: number) => {
    seconds += ms / 1000;
    const share = 1 - Math.exp((-FOLLOW * ms) / 1000);
    progress += (readScroll() - progress) * share;
    lean.x += (lean.toX - lean.x) * share * 0.5;
    lean.y += (lean.toY - lean.y) * share * 0.5;
    report();
  };

  const fitPage = (size: { width: number; height: number }) => {
    ({ width, height } = size);
    const box = canvas.getBoundingClientRect();
    const beside = text.getBoundingClientRect();
    free = beside.top < box.bottom - 1 && beside.bottom > box.top + 1 ? (beside.right + TEXT_GAP - box.left) / width : 0;
    isHeld = window.getComputedStyle(canvas).getPropertyValue('--garden-held').trim() === '1';
    // The first time, and whenever nothing is held, there is nothing to glide from.
    if (!isHeld || progress < 0) progress = readScroll();
    report();
  };

  const follow = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    lean.toX = (event.clientX / window.innerWidth) * 2 - 1;
    lean.toY = (event.clientY / window.innerHeight) * 2 - 1;
  };

  const stage = openStage(canvas, ctx, { onSize: fitPage, step, draw, isStill });
  if (!isStill) window.addEventListener('pointermove', follow, { passive: true });

  return () => {
    stage.close();
    window.removeEventListener('pointermove', follow);
  };
};
