import { clamp, smooth, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import type { Place } from './place';
import { colors, type Season, SPECS, toneOf } from './specs';

type Flake = { x: number; y: number; size: number; fall: number; phase: number; turn: number; tone: number };

const scatter = (season: Season): Flake[] => {
  const { drift } = SPECS[season];
  const random = createRandom(77);
  return Array.from({ length: drift.count }, () => ({
    x: between(random, -0.5, 0.5),
    y: random(),
    size: between(random, ...drift.size),
    fall: between(random, ...drift.fall),
    phase: random() * TAU,
    turn: between(random, 0.6, 1.6),
    tone: random(),
  }));
};

/** What is in the air in each season: the same petals, seeds, leaves and snow every time. */
const FLAKES: Record<Season, Flake[]> = {
  spring: scatter('spring'),
  summer: scatter('summer'),
  autumn: scatter('autumn'),
  winter: scatter('winter'),
};

/** `gust` is how much the wind bends the tree right now. */
export const drawFlakes = (
  ctx: CanvasRenderingContext2D,
  { width, radius, x, footY, tall }: Place,
  season: Season,
  { seconds, gust, visible }: { seconds: number; gust: number; visible: number }
) => {
  if (!visible) return;
  const { drift } = SPECS[season];
  for (const flake of FLAKES[season]) {
    const way = (((flake.y + (seconds * flake.fall) / 1.1) % 1) + 1) % 1;
    // Snow falls from the sky, petals and leaves from the crown, seeds rise from the grass.
    const fromCrown = season === 'spring' || season === 'autumn';
    const flakeY = footY - tall * (fromCrown ? 0.62 : 1.2) * (1 - way) + (fromCrown ? radius * 0.2 * way : radius * 0.3);
    const flakeX =
      x + (flake.x * (fromCrown ? 0.95 : 2.2) + Math.sin(seconds * 0.9 + flake.phase) * drift.sideways + gust * 1.6 * way) * tall * 0.5 +
      way * drift.sideways * tall;
    const size = flake.size * tall;
    // What is in the air ends where the haze does.
    const near = smooth(2.4 - (2.4 * Math.abs(flakeX - x)) / (width / 2));
    ctx.globalAlpha = visible * near * clamp(way * 6) * clamp((1 - way) * 5) * (season === 'summer' ? 0.8 : 1);
    ctx.fillStyle =
      season === 'winter' ? colors.snow : season === 'summer' ? colors.sun : toneOf(season, flake.tone * 1.4 - 0.4, 1);
    ctx.beginPath();
    // Petals and leaves turn over as they fall.
    const flat = fromCrown ? Math.max(0.16, Math.abs(Math.cos(seconds * flake.turn + flake.phase))) : 1;
    ctx.ellipse(flakeX, flakeY, size, size * (fromCrown ? 0.7 : 1) * flat, Math.sin(seconds * flake.turn * 0.7 + flake.phase) * 1.2, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};
