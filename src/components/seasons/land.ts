import { mix, smooth, TAU } from '@/drawing/ease';
import { between, createRandom } from '@/drawing/random';

import type { Place, Turn } from './place';
import { colors, type Season, SPECS } from './specs';

/** Stops in a gradient that fades out: enough for a soft curve, and a power of two so the last one is exactly at 1. */
const FADE_STEPS = 16;

/** Between two `#rrggbb` colours. */
const mixColor = (from: string, to: string, share: number, alpha = 1) => {
  const channel = (color: string, index: number) => parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
  return `rgb(${[0, 1, 2].map((index) => Math.round(mix(channel(from, index), channel(to, index), share))).join(' ')} / ${alpha})`;
};

/** Flowers in the grass, fallen leaves under the tree. Nothing on snow but the tree's shadow. */
const drawGround = (ctx: CanvasRenderingContext2D, { radius, x, y, footY }: Place, season: Season, visible: number) => {
  if (!visible) return;
  const { flowers, hill } = SPECS[season];
  ctx.globalAlpha = (season === 'winter' ? 0.35 : 0.22) * visible;
  ctx.fillStyle = season === 'winter' ? hill : colors.bark;
  ctx.beginPath();
  ctx.ellipse(x + radius * 0.1, footY + 1, radius * 0.42, radius * 0.055, 0, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = 1;

  if (!flowers) return;
  ctx.globalAlpha = visible;
  const random = createRandom(31);
  for (let index = 0; index < 60; index += 1) {
    const side = between(random, -1.1, 1.1);
    const down = between(random, 0.63, 0.96);
    const size = radius * between(random, 0.011, 0.02) * (0.6 + down * 0.6);
    ctx.fillStyle = random() < 0.62 ? flowers[0] : flowers[1];
    ctx.beginPath();
    ctx.ellipse(x + side * radius, y + down * radius, size, size * 0.62, between(random, -0.5, 0.5), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
};

/**
 * The land and the light around the tree. Nothing has an edge: the land thins out to both sides and
 * towards the front, the sky is a haze behind the crown, and all of it passes into the page.
 */
export const drawLand = (ctx: CanvasRenderingContext2D, place: Place, { from, to, turned }: Turn, open: number) => {
  const { width, height, radius, x, y } = place;
  const [before, after] = [SPECS[from], SPECS[to]];
  const tint = (name: 'sky' | 'hill' | 'ground', alpha = 1) => mixColor(before[name], after[name], turned, alpha);
  const sun = {
    x: mix(before.sun.x, after.sun.x, turned),
    y: mix(before.sun.y, after.sun.y, turned),
    size: mix(before.sun.size, after.sun.size, turned),
    strength: mix(before.sun.strength, after.sun.strength, turned),
  };
  const half = width / 2;

  ctx.fillStyle = tint('hill');
  ctx.beginPath();
  ctx.moveTo(0, y + radius * 0.5);
  ctx.bezierCurveTo(x - half * 0.45, y + radius * 0.16, x + half * 0.2, y + radius * 0.62, width, y + radius * 0.3);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.fill();

  const lawn = ctx.createLinearGradient(0, y + radius * 0.52, 0, y + radius * 0.8);
  lawn.addColorStop(0, mixColor(before.hill, after.hill, turned));
  lawn.addColorStop(1, tint('ground'));
  ctx.fillStyle = lawn;
  ctx.beginPath();
  ctx.moveTo(0, y + radius * 0.7);
  ctx.quadraticCurveTo(x, y + radius * 0.5, width, y + radius * 0.66);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.fill();

  drawGround(ctx, place, from, 1 - turned);
  drawGround(ctx, place, to, turned);

  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const fade = (gradient: CanvasGradient, strengthAt: (at: number) => number) => {
    for (let at = 0; at <= 1; at += 1 / FADE_STEPS) {
      gradient.addColorStop(at, mixColor(colors.bark, colors.bark, 0, strengthAt(at)));
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  };
  fade(ctx.createLinearGradient(0, 0, width, 0), (at) => open * smooth(1.12 - 1.12 * Math.abs(at * 2 - 1)));
  fade(ctx.createLinearGradient(0, y + radius * 0.5, 0, height), (at) => 1 - smooth(at));

  // The sun and the sky come in behind the land.
  ctx.globalCompositeOperation = 'destination-over';
  const sunX = x + sun.x * radius;
  // Rises to its place for the time of the year.
  const sunY = y - sun.y * radius + (1 - open) * radius * 0.5;
  ctx.globalAlpha = sun.strength * open;
  ctx.fillStyle = colors.sun;
  ctx.beginPath();
  ctx.arc(sunX, sunY, sun.size * radius, 0, TAU);
  ctx.fill();

  ctx.globalAlpha = open;
  // Wider than high, like haze over a field.
  ctx.translate(x + sun.x * radius * 0.3, y + radius * 0.05);
  ctx.scale(half / radius, 1);
  const haze = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
  for (let at = 0; at <= 1; at += 1 / FADE_STEPS) haze.addColorStop(at, tint('sky', 1 - smooth(at)));
  ctx.fillStyle = haze;
  ctx.fillRect(-radius * 2, -radius, radius * 4, radius * 2);
  ctx.restore();
};
