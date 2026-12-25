import { TAU } from '@/drawing/ease';

import type { Place } from './place';
import { type Season, SPECS, toneOf } from './specs';
import { growLeaves, type Tree } from './tree';

/** The crown is painted once onto a few sheets that sway out of step, so the foliage shimmers. */
export const SHEETS = 4;

/** What one sheet shows, in px from the foot of the tree. */
type Sheet = { image: HTMLCanvasElement; left: number; top: number; wide: number; high: number };

type Dot = { x: number; y: number; size: number; angle: number; tone: string };

/** Every leaf of a season in the order it is painted, sheet by sheet, in px from the foot of the tree. */
const leavesFor = (tree: Tree, season: Season, tall: number) => {
  const sheets = Array.from({ length: SHEETS }, (): Dot[] => []);
  const { foliage } = SPECS[season];
  if (!foliage) return sheets;
  const [small, large] = foliage.size;
  const shade = growLeaves(tree, { seed: 5, perTwig: foliage.shade, size: [large * 1.3, large * 2.1], reach: 0.045 });
  const lit = growLeaves(tree, { seed: 9, perTwig: foliage.lit, size: [small, large], reach: 0.062 });

  const add = (sheet: number, { x, y, size, angle }: (typeof lit)[number], tone: string) =>
    sheets[sheet]?.push({ x: x * tall, y: y * tall, size: size * tall, angle, tone });
  // The shade goes on the first sheets, behind the light.
  shade.forEach((leaf, index) => add(index % 2, leaf, toneOf(season, leaf.light - 0.7)));
  lit.forEach((leaf, index) => add(index % SHEETS, leaf, toneOf(season, leaf.light, season === 'spring' ? 1 : 0)));
  return sheets;
};

/** Only as large as the leaves on it: a sheet the size of the drawing would be mostly empty. */
const paintSheet = (leaves: readonly Dot[], { width, height, ratio, x, footY }: Place): Sheet | undefined => {
  // Whole canvas pixels of the drawing, or the leaves would be a little less sharp than on it.
  const [footLeft, footTop] = [x * ratio, footY * ratio];
  const edge = (across: (leaf: Dot) => number, foot: number, most: number) => {
    const within = (value: number) => Math.min(Math.round(most * ratio), Math.max(0, value));
    const from = leaves.reduce((least, leaf) => Math.min(least, across(leaf) - leaf.size), Infinity);
    const to = leaves.reduce((far, leaf) => Math.max(far, across(leaf) + leaf.size), -Infinity);
    return [within(Math.floor(foot + from * ratio) - 1), within(Math.ceil(foot + to * ratio) + 1)] as const;
  };
  const [left, right] = edge((leaf) => leaf.x, footLeft, width);
  const [top, bottom] = edge((leaf) => leaf.y, footTop, height);

  const image = document.createElement('canvas');
  image.width = right - left;
  image.height = bottom - top;
  const paint = image.getContext('2d');
  if (!paint) return undefined;
  paint.setTransform(ratio, 0, 0, ratio, footLeft - left, footTop - top);
  for (const leaf of leaves) {
    paint.fillStyle = leaf.tone;
    paint.beginPath();
    paint.ellipse(leaf.x, leaf.y, leaf.size, leaf.size * 0.62, leaf.angle, 0, TAU);
    paint.fill();
  }
  return { image, left: left / ratio - x, top: top / ratio - footY, wide: image.width / ratio, high: image.height / ratio };
};

/**
 * The foliage of the seasons in view. A season is painted when it comes near, one sheet a frame, and
 * let go when it is over: all of them together would weigh more than every other drawing of the site.
 */
export const createCrown = (tree: Tree, place: Place) => {
  const painted = new Map<Season, { leaves: Dot[][]; sheets: (Sheet | undefined)[] }>();

  const at = (season: Season) => {
    const known = painted.get(season);
    if (known) return known;
    const fresh = { leaves: leavesFor(tree, season, place.tall), sheets: [] };
    painted.set(season, fresh);
    return fresh;
  };

  const letGo = (isOver: (season: Season) => boolean) => {
    for (const [season, { sheets }] of painted) {
      if (!isOver(season)) continue;
      // Gives the memory back now. Safari would keep it until it next cleans up.
      for (const sheet of sheets) if (sheet) sheet.image.width = 0;
      painted.delete(season);
    }
  };

  /** Painted on the spot if it has to be seen now. */
  const sheetOf = (season: Season, index: number) => {
    const { leaves, sheets } = at(season);
    if (!(index in sheets) && leaves[index]?.length) sheets[index] = paintSheet(leaves[index], place);
    return sheets[index];
  };

  return {
    /** Draws one sheet from the foot of the tree at 0,0. */
    draw: (ctx: CanvasRenderingContext2D, season: Season, index: number) => {
      const sheet = sheetOf(season, index);
      if (sheet) ctx.drawImage(sheet.image, sheet.left, sheet.top, sheet.wide, sheet.high);
    },
    /** Gets one more sheet ready for the seasons in view, and lets go of the others. */
    prepare: (inView: readonly Season[]) => {
      letGo((season) => !inView.includes(season));
      for (const season of inView) {
        const { leaves, sheets } = at(season);
        const next = leaves.findIndex((own, index) => own.length > 0 && !(index in sheets));
        if (next < 0) continue;
        sheetOf(season, next);
        return;
      }
    },
    close: () => letGo(() => true),
  };
};
