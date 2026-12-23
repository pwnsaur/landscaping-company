import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';
import { breezeAt } from '@/utils/breeze';

import type { Season } from './growBranch';

const { branch, scene } = tokens.color;

type Kind = {
  /** How many on a screen 1280px wide; a phone gets half. */
  count: number;
  colors: string[];
  size: readonly [number, number];
  /** Down in px per second; negative rises. */
  fall: readonly [number, number];
  /** How far it swings from side to side, in px. */
  swing: number;
  /** How much of a gust it takes along, in px per second. */
  carried: number;
  opacity: number;
  /** Where the air starts, as a share of the height: the lights of a summer evening stay over the grass. */
  top: number;
};

/** Few enough that the words in front stay the only thing to look at. */
const KINDS: Record<Season, Kind> = {
  winter: { count: 46, colors: [branch.snow], size: [1, 2.7], fall: [15, 34], swing: 12, carried: 130, opacity: 0.95, top: 0 },
  spring: { count: 9, colors: [branch.blossomPink, branch.blossom], size: [3, 4.6], fall: [13, 22], swing: 26, carried: 170, opacity: 0.9, top: 0 },
  summer: { count: 14, colors: [scene.sun], size: [1.1, 1.9], fall: [-7, -2], swing: 20, carried: 60, opacity: 1, top: 0.6 },
  autumn: { count: 7, colors: [branch.autumnLeaf, branch.autumnLeafAlt], size: [7, 11], fall: [18, 30], swing: 30, carried: 190, opacity: 0.85, top: 0 },
};

type Speck = { x: number; y: number; size: number; fall: number; phase: number; pace: number; color: string };

const MAX_PIXEL_RATIO = 2;
const MAX_STEP_MS = 100;
/** The air fills slowly, not at once. */
const FILL_MS = 2400;
/** Specks appear and disappear this far from the edges they cross, as a share of the height. */
const SOFT_EDGE = 0.22;
/** Out of sight on either side, in px, before a speck comes in on the other one. */
const MARGIN = 40;
/** The leaf of the branch (`Branch`), 35 units long. */
const LEAF = 'M0 0C7-10 21-11 35 0C23 9 9 9 0 0Z';

export const fillAir = (
  canvas: HTMLCanvasElement,
  season: Season,
  { isFilled = false }: { isFilled?: boolean } = {}
): (() => void) | undefined => {
  const ctx = canvas.getContext('2d');
  if (!ctx || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const kind = KINDS[season];
  const random = createRandom(7);
  const leaf = season === 'autumn' ? new Path2D(LEAF) : undefined;
  let specks: Speck[] = [];
  let width = 0;
  let height = 0;
  let elapsed = isFilled ? FILL_MS : 0;
  let last = 0;
  let frame = 0;

  const measure = () => {
    if (canvas.clientWidth === width && canvas.clientHeight === height) return;
    const [oldWidth, oldHeight] = [width || 1, height || 1];
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

    if (specks.length) {
      for (const speck of specks) {
        speck.x *= width / oldWidth;
        speck.y *= height / oldHeight;
      }
      return;
    }
    const count = Math.round(kind.count * Math.max(0.5, Math.min(1.4, width / 1280)));
    specks = Array.from({ length: count }, (_, index) => ({
      x: random() * width,
      y: height * between(random, kind.top, 1),
      size: between(random, ...kind.size),
      fall: between(random, ...kind.fall),
      phase: random() * Math.PI * 2,
      pace: between(random, 0.5, 1.1),
      color: kind.colors[index % kind.colors.length]!,
    }));
  };

  const drawSpeck = ({ size, phase, pace, color }: Speck, seconds: number, opacity: number) => {
    const turn = phase + seconds * pace;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;

    if (leaf) {
      ctx.rotate(Math.sin(turn) * 1.1 + phase);
      // Turning over: it gets narrow and wide again.
      ctx.scale(size / 24, (size / 24) * (0.35 + 0.65 * Math.abs(Math.cos(turn * 0.8))));
      ctx.fill(leaf);
      return;
    }

    ctx.beginPath();
    if (season === 'spring') {
      ctx.ellipse(0, 0, size, size * (0.4 + 0.3 * Math.abs(Math.cos(turn * 0.9))), turn * 0.7, 0, Math.PI * 2);
    } else {
      ctx.arc(0, 0, size, 0, Math.PI * 2);
    }
    ctx.fill();

    if (season === 'summer') {
      // A soft light around it, like a glow-worm's.
      ctx.globalAlpha = opacity * 0.3;
      ctx.fillStyle = branch.heart;
      ctx.beginPath();
      ctx.arc(0, 0, size * 4, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const tick = (now: number) => {
    const step = Math.min(now - last, MAX_STEP_MS);
    last = now;
    elapsed += step;
    const seconds = elapsed / 1000;
    const filled = Math.min(1, elapsed / FILL_MS);
    const top = height * kind.top;

    ctx.clearRect(0, 0, width, height);
    for (const speck of specks) {
      // Small ones are further away: slower, and the wind moves them less.
      const near = speck.size / kind.size[1];
      const gust = breezeAt(now, speck.x, width);
      speck.x += (5 + gust * kind.carried) * near * (step / 1000);
      // A gust holds up what falls.
      speck.y += speck.fall * (1 - Math.abs(gust) * 0.5) * (step / 1000);
      if (speck.x > width + MARGIN) speck.x = -MARGIN;
      if (speck.x < -MARGIN) speck.x = width + MARGIN;
      if (speck.y > height) speck.y = top;
      if (speck.y < top) speck.y = height;

      const edge = Math.min(1, Math.min(speck.y - top, height - speck.y) / ((height - top) * SOFT_EDGE));
      const glow = season === 'summer' ? 0.5 + 0.5 * Math.sin(seconds * speck.pace * 1.3 + speck.phase) : 1;
      const opacity = filled * edge * glow * kind.opacity;
      if (opacity < 0.02) continue;

      ctx.save();
      ctx.translate(speck.x + Math.sin(seconds * speck.pace + speck.phase) * kind.swing * near, speck.y);
      drawSpeck(speck, seconds, opacity);
      ctx.restore();
    }
    frame = window.requestAnimationFrame(tick);
  };

  const visibility = new IntersectionObserver(([entry]) => {
    window.cancelAnimationFrame(frame);
    if (!entry?.isIntersecting) return;
    last = performance.now();
    frame = window.requestAnimationFrame(tick);
  });
  const resize = new ResizeObserver(measure);

  measure();
  visibility.observe(canvas);
  resize.observe(canvas);

  return () => {
    window.cancelAnimationFrame(frame);
    visibility.disconnect();
    resize.disconnect();
  };
};
