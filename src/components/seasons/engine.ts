import { wantsStill } from '@/design-system';
import { breezeAt } from '@/drawing/breeze';
import { clamp, easeOut, smooth } from '@/drawing/ease';
import { openStage } from '@/drawing/stage';

import { drawFlakes } from './air';
import { drawBranches } from './branches';
import { createCrown, SHEETS } from './crown';
import { drawLand } from './land';
import { type Place, placeIn, turnAt } from './place';
import type { Season } from './specs';
import { growTree, type Tree } from './tree';

const GROW_MS = 2600;
/** How fast the tree follows the page, per second: a quick scroll doesn't make the year flicker by. */
const FOLLOW = 3.2;

let sharedTree: Tree | undefined;
const getTree = () => (sharedTree ??= growTree(16));

/**
 * Draws one tree that lives through the year and keeps it moving while it is on screen: the wind in
 * the crown, and petals, seeds, leaves or snow in the air. `getYear` says where in the year it is,
 * from 0 (spring) to 3 (winter). Pointing at it stirs up a gust. `isGrown` skips the growing; with
 * reduced motion the tree stands still and changes from season to season. Returns a cleanup function.
 */
export const drawYear = (
  canvas: HTMLCanvasElement,
  getYear: () => number,
  { isGrown = false }: { isGrown?: boolean } = {}
): (() => void) => {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const tree = getTree();
  const isStill = wantsStill();

  let place: Place;
  let left = 0;
  let crown: ReturnType<typeof createCrown> | undefined;
  let year = getYear();
  let elapsed = isStill || isGrown ? 60_000 : 0;
  /** How much a gust bends the tree right now; a damped spring. */
  let gust = 0;
  let gustSpeed = 0;

  const now = () => turnAt(isStill ? Math.round(year) : year);

  const prepareCrown = () => {
    const { from, to } = now();
    crown?.prepare([from, to]);
  };

  const draw = () => {
    const seconds = elapsed / 1000;
    const grown = clamp(elapsed / GROW_MS);
    const { width, height, x, footY, tall } = place;
    const turn = now();
    const { from, to, turned } = turn;
    // The wind that bows the meadow and stirs the branch goes through this crown too.
    const breeze = isStill ? 0 : 0.03 * breezeAt(performance.now(), left + x, window.innerWidth);
    const sway = (phase: number) =>
      isStill ? 0 : 0.011 * Math.sin(seconds * 0.8 + phase) + 0.005 * Math.sin(seconds * 1.9 + phase * 2.3) + gust + breeze;

    ctx.clearRect(0, 0, width, height);
    drawLand(ctx, place, turn, easeOut(elapsed / 1000));

    // Leaning is a shear around the foot: the higher, the further.
    const lean = (amount: number, paint: () => void) => {
      ctx.save();
      ctx.translate(x, footY);
      ctx.transform(1, 0, -amount, 1, 0, 0);
      paint();
      ctx.restore();
    };

    lean(sway(0), () => drawBranches(ctx, tree, tall, grown, to === 'winter' ? smooth(turned * 1.6 - 0.6) : 0));

    // The new leaves come in before the old ones have gone, one sheet after the other.
    const drawCrown = (season: Season, share: (sheet: number) => number) => {
      for (let index = 0; index < SHEETS; index += 1) {
        const open = easeOut(grown * 2.6 - 1.05 - index * 0.16) * share(index);
        if (!open) continue;
        lean(sway(index * 0.7), () => {
          const size = 0.86 + 0.14 * open;
          ctx.globalAlpha = open;
          ctx.scale(size, size);
          crown?.draw(ctx, season, index);
        });
      }
    };
    drawCrown(from, (index) => 1 - smooth(turned * 1.9 - 0.45 - index * 0.15));
    drawCrown(to, (index) => smooth(turned * 1.9 - index * 0.15));

    const inTheAir = isStill ? 1 : clamp((elapsed - GROW_MS * 0.8) / 1200);
    drawFlakes(ctx, place, from, { seconds, gust, visible: inTheAir * (1 - turned) });
    drawFlakes(ctx, place, to, { seconds, gust, visible: inTheAir * turned });
  };

  const stir = (event: PointerEvent) => {
    const isFromLeft = event.offsetX < place.x;
    gustSpeed += isFromLeft ? 0.3 : -0.3;
  };

  /** Without motion there are no frames: the season changes when the page has been scrolled to it. */
  const turnPage = () => {
    const next = getYear();
    if (Math.round(next) === Math.round(year)) return;
    year = next;
    prepareCrown();
    stage.redraw();
  };

  const stage = openStage(canvas, ctx, {
    onSize: (size) => {
      place = placeIn(size);
      left = canvas.getBoundingClientRect().left;
      crown?.close();
      crown = createCrown(tree, place);
    },
    step: (ms) => {
      elapsed += ms;
      gustSpeed += (-14 * gust - 2.6 * gustSpeed) * (ms / 1000);
      gust += gustSpeed * (ms / 1000);
      year += (getYear() - year) * (1 - Math.exp((-FOLLOW * ms) / 1000));
      prepareCrown();
    },
    draw,
    isStill,
  });
  if (isStill) window.addEventListener('scroll', turnPage, { passive: true });
  canvas.addEventListener('pointerenter', stir);

  return () => {
    stage.close();
    crown?.close();
    canvas.removeEventListener('pointerenter', stir);
    window.removeEventListener('scroll', turnPage);
  };
};
