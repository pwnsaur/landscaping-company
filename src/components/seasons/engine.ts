import { between, createRandom } from '@/components/meadow/random';
import { tokens } from '@/design-system';
import { breezeAt } from '@/utils/breeze';

import { growLeaves, growTree, type Leaf, type Tree } from './tree';

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type Season = (typeof SEASONS)[number];

const { seasons } = tokens.color;

/** What is in the air: petals, seeds, leaves or snow. Sizes in tree heights, speeds in tree heights a second. */
type Drift = { count: number; size: readonly [number, number]; fall: readonly [number, number]; sideways: number };

type Tones = readonly [string, string, string, string];

type SeasonSpec = {
  sky: string;
  hill: string;
  ground: string;
  /** Leaves from the shaded to the lit side of the crown. None in winter. */
  leaves?: Tones;
  /** What is scattered in the grass. */
  flowers?: readonly [string, string];
  /** Leaves per twig and their size. The first pass fills the crown, the second catches the light. */
  foliage: { shade: number; lit: number; size: readonly [number, number] } | null;
  /** Height of the sun above the middle of the drawing, in halves of its size: high in summer, low in winter. */
  sun: { x: number; y: number; size: number; strength: number };
  drift: Drift;
};

type LeafColors = { shade: string; leaf: string; lit: string; glint: string; flower: string; flowerAlt: string };

const leafy = ({ shade, leaf, lit, glint, flower, flowerAlt }: LeafColors) => ({
  leaves: [shade, leaf, lit, glint] as const,
  flowers: [flower, flowerAlt] as const,
});

const SPECS: Record<Season, SeasonSpec> = {
  spring: {
    ...seasons.spring,
    ...leafy(seasons.spring),
    foliage: { shade: 0.8, lit: 3.4, size: [0.008, 0.014] },
    sun: { x: 0.5, y: 0.38, size: 0.13, strength: 0.75 },
    drift: { count: 9, size: [0.007, 0.011], fall: [0.05, 0.09], sideways: 0.05 },
  },
  summer: {
    ...seasons.summer,
    ...leafy(seasons.summer),
    foliage: { shade: 1.6, lit: 4, size: [0.011, 0.018] },
    sun: { x: 0.8, y: 0.3, size: 0.15, strength: 1 },
    drift: { count: 7, size: [0.004, 0.006], fall: [-0.03, -0.012], sideways: 0.04 },
  },
  autumn: {
    ...seasons.autumn,
    ...leafy(seasons.autumn),
    foliage: { shade: 0.7, lit: 2.7, size: [0.01, 0.017] },
    sun: { x: 0.6, y: 0.16, size: 0.16, strength: 0.8 },
    drift: { count: 9, size: [0.012, 0.018], fall: [0.07, 0.13], sideways: 0.08 },
  },
  winter: {
    ...seasons.winter,
    foliage: null,
    sun: { x: 0.52, y: 0.06, size: 0.12, strength: 0.7 },
    drift: { count: 34, size: [0.004, 0.0085], fall: [0.045, 0.1], sideways: 0.02 },
  },
};

/** The crown is painted once onto a few sheets that sway out of step, so the foliage shimmers. */
const SHEETS = 4;
const MAX_PIXEL_RATIO = 2;
const MAX_STEP_MS = 100;
const GROW_MS = 2600;
/** Stops in a gradient that fades out: enough for a soft curve, and a power of two so the last one is exactly at 1. */
const FADE_STEPS = 16;

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const easeOut = (value: number) => 1 - (1 - value) ** 3;
const smooth = (value: number) => clamp(value) ** 2 * (3 - 2 * clamp(value));
const mixNumber = (from: number, to: number, share: number) => from + (to - from) * share;

/** Between two `#rrggbb` colours. */
const mixColor = (from: string, to: string, share: number, alpha = 1) => {
  const channel = (color: string, index: number) => parseInt(color.slice(1 + index * 2, 3 + index * 2), 16);
  return `rgb(${[0, 1, 2].map((index) => Math.round(mixNumber(channel(from, index), channel(to, index), share))).join(' ')} / ${alpha})`;
};

/** How fast the tree follows the page, per second: a quick scroll doesn't make the year flicker by. */
const FOLLOW = 3.2;
/** Each season stays for a while before it turns into the next. */
const TURNING = [0.22, 0.78] as const;

let sharedTree: Tree | undefined;
const getTree = () => (sharedTree ??= growTree(16));

type Flake = { x: number; y: number; size: number; fall: number; phase: number; turn: number; tone: number };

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
  const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let left = 0;
  let ratio = 1;
  let sheets: Partial<Record<Season, HTMLCanvasElement[]>> = {};
  let flakes: Record<Season, Flake[]>;
  let year = getYear();
  let frame = 0;
  let last = 0;
  let elapsed = isStill || isGrown ? 60_000 : 0;
  let isOnScreen = true;
  /** How much a gust bends the tree right now; a damped spring. */
  let gust = 0;
  let gustSpeed = 0;

  /** The middle of the drawing and half its size, the foot of the tree and its height, in px. The canvas is wider: room to fade. */
  const layout = () => {
    const size = height * 0.94;
    const radius = size * 0.48;
    return { radius, x: width / 2, y: height - radius - 2, footY: height - radius * 0.36, tall: size * 0.84 };
  };

  /** The season it is, the one that follows, and how far it has turned into it. */
  const now = () => {
    const at = isStill ? Math.round(year) : year;
    const index = Math.min(SEASONS.length - 2, Math.floor(at));
    const turned = smooth((at - index - TURNING[0]) / (TURNING[1] - TURNING[0]));
    return { from: SEASONS[index]!, to: SEASONS[index + 1]!, turned };
  };

  const toneOf = (season: Season, light: number, from: 0 | 1 = 0) => {
    const rank = light > 0.55 ? 3 : light > 0.05 ? 2 : light > -0.45 ? 1 : 0;
    return SPECS[season].leaves?.[Math.max(from, rank)] ?? seasons.snow;
  };

  const paintSheets = (season: Season) => {
    const { foliage } = SPECS[season];
    if (!foliage) return [];
    const { tall } = layout();
    const passes: { leaves: Leaf[]; isShade: boolean }[] = [
      {
        leaves: growLeaves(tree, {
          seed: 5,
          perTwig: foliage.shade,
          size: [foliage.size[1] * 1.3, foliage.size[1] * 2.1],
          reach: 0.045,
        }),
        isShade: true,
      },
      { leaves: growLeaves(tree, { seed: 9, perTwig: foliage.lit, size: foliage.size, reach: 0.062 }), isShade: false },
    ];

    return Array.from({ length: SHEETS }, (_, sheet) => {
      const image = document.createElement('canvas');
      image.width = canvas.width;
      image.height = canvas.height;
      const paint = image.getContext('2d');
      if (!paint) return image;
      const { x, footY } = layout();
      paint.setTransform(ratio, 0, 0, ratio, x * ratio, footY * ratio);

      for (const { leaves, isShade } of passes) {
        leaves.forEach((leaf, index) => {
          // The shade goes on the first sheets, behind the light.
          const own = isShade ? index % 2 : index % SHEETS;
          if (own !== sheet) return;
          paint.fillStyle = isShade ? toneOf(season, leaf.light - 0.7) : toneOf(season, leaf.light, season === 'spring' ? 1 : 0);
          paint.beginPath();
          paint.ellipse(leaf.x * tall, leaf.y * tall, leaf.size * tall, leaf.size * tall * 0.62, leaf.angle, 0, Math.PI * 2);
          paint.fill();
        });
      }
      return image;
    });
  };

  /** One season at a time, so no frame has to wait for all of them. */
  const paintNext = () => {
    const { from, to } = now();
    const season = [from, to, ...SEASONS].find((name) => !sheets[name]);
    if (season) sheets[season] = paintSheets(season);
  };

  const scatter = (season: Season) => {
    const { drift } = SPECS[season];
    const random = createRandom(77);
    return Array.from({ length: drift.count }, () => ({
      x: between(random, -0.5, 0.5),
      y: random(),
      size: between(random, ...drift.size),
      fall: between(random, ...drift.fall),
      phase: random() * Math.PI * 2,
      turn: between(random, 0.6, 1.6),
      tone: random(),
    }));
  };

  const setUp = () => {
    ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    left = canvas.getBoundingClientRect().left;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    sheets = {};
    paintNext();
    paintNext();
    flakes = {
      spring: scatter('spring'),
      summer: scatter('summer'),
      autumn: scatter('autumn'),
      winter: scatter('winter'),
    };
  };

  /**
   * The land and the light around the tree. Nothing has an edge: the land thins out to both sides and
   * towards the front, the sky is a haze behind the crown, and all of it passes into the page.
   */
  const drawLand = (open: number) => {
    const { radius, x, y } = layout();
    const { from, to, turned } = now();
    const [before, after] = [SPECS[from], SPECS[to]];
    const tint = (name: 'sky' | 'hill' | 'ground', alpha = 1) => mixColor(before[name], after[name], turned, alpha);
    const sun = {
      x: mixNumber(before.sun.x, after.sun.x, turned),
      y: mixNumber(before.sun.y, after.sun.y, turned),
      size: mixNumber(before.sun.size, after.sun.size, turned),
      strength: mixNumber(before.sun.strength, after.sun.strength, turned),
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

    drawGround(from, 1 - turned);
    drawGround(to, turned);

    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const fade = (gradient: CanvasGradient, strengthAt: (at: number) => number) => {
      for (let at = 0; at <= 1; at += 1 / FADE_STEPS) {
        gradient.addColorStop(at, mixColor(seasons.bark, seasons.bark, 0, strengthAt(at)));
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
    ctx.fillStyle = seasons.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, sun.size * radius, 0, Math.PI * 2);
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

  /** Flowers in the grass, fallen leaves under the tree. Nothing on snow but the tree's shadow. */
  const drawGround = (season: Season, visible: number) => {
    if (!visible) return;
    const { flowers, hill } = SPECS[season];
    const { radius, x, y, footY } = layout();
    ctx.globalAlpha = (season === 'winter' ? 0.35 : 0.22) * visible;
    ctx.fillStyle = season === 'winter' ? hill : seasons.bark;
    ctx.beginPath();
    ctx.ellipse(x + radius * 0.1, footY + 1, radius * 0.42, radius * 0.055, 0, 0, Math.PI * 2);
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
      ctx.ellipse(x + side * radius, y + down * radius, size, size * 0.62, between(random, -0.5, 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /** Every fork starts when the branch before it has grown. */
  const drawBranches = (grown: number, snow: number) => {
    const { tall } = layout();
    ctx.lineCap = 'round';
    ctx.strokeStyle = seasons.bark;
    for (const { from, bend, to, width: thick, order } of tree.branches) {
      const share = easeOut(clamp(grown * 5 - order * 0.62));
      if (share <= 0) continue;
      // The start of a quadratic curve, cut off at `share`.
      const midX = from[0] + (bend[0] - from[0]) * share;
      const midY = from[1] + (bend[1] - from[1]) * share;
      const farX = bend[0] + (to[0] - bend[0]) * share;
      const farY = bend[1] + (to[1] - bend[1]) * share;
      ctx.lineWidth = Math.max(0.55, thick * tall * (0.4 + 0.6 * share));
      ctx.beginPath();
      ctx.moveTo(from[0] * tall, from[1] * tall);
      ctx.quadraticCurveTo(midX * tall, midY * tall, (midX + (farX - midX) * share) * tall, (midY + (farY - midY) * share) * tall);
      ctx.stroke();
    }

    if (!snow) return;
    // Snow lies on whatever isn't too steep.
    ctx.strokeStyle = seasons.snow;
    ctx.globalAlpha = clamp((grown - 0.75) * 4) * snow;
    for (const { from, bend, to, width: thick, order } of tree.branches) {
      const steep = Math.abs(to[1] - from[1]) / (Math.abs(to[0] - from[0]) + 0.001);
      if (order === 0 || order > 5 || steep > 1.9) continue;
      const lift = thick * tall * 0.42 + 0.3;
      ctx.lineWidth = Math.max(0.7, thick * tall * 0.5);
      ctx.beginPath();
      ctx.moveTo(from[0] * tall, from[1] * tall - lift);
      ctx.quadraticCurveTo(bend[0] * tall, bend[1] * tall - lift, to[0] * tall, to[1] * tall - lift);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  };

  const drawFlakes = (season: Season, seconds: number, visible: number) => {
    if (!visible) return;
    const { drift } = SPECS[season];
    const { radius, x, footY, tall } = layout();
    for (const flake of flakes[season]) {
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
        season === 'winter' ? seasons.snow : season === 'summer' ? seasons.sun : toneOf(season, flake.tone * 1.4 - 0.4, 1);
      ctx.beginPath();
      // Petals and leaves turn over as they fall.
      const flat = fromCrown ? Math.max(0.16, Math.abs(Math.cos(seconds * flake.turn + flake.phase))) : 1;
      ctx.ellipse(flakeX, flakeY, size, size * (fromCrown ? 0.7 : 1) * flat, Math.sin(seconds * flake.turn * 0.7 + flake.phase) * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  const draw = () => {
    const seconds = elapsed / 1000;
    const grown = clamp(elapsed / GROW_MS);
    const { x, footY } = layout();
    const { from, to, turned } = now();
    // The wind that bows the meadow and stirs the branch goes through this crown too.
    const breeze = isStill ? 0 : 0.03 * breezeAt(performance.now(), left + x, window.innerWidth);
    const sway = (phase: number) =>
      isStill ? 0 : 0.011 * Math.sin(seconds * 0.8 + phase) + 0.005 * Math.sin(seconds * 1.9 + phase * 2.3) + gust + breeze;

    ctx.clearRect(0, 0, width, height);
    drawLand(easeOut(clamp(elapsed / 1000)));

    // Leaning is a shear around the foot: the higher, the further.
    const lean = (amount: number, paint: () => void) => {
      ctx.save();
      ctx.translate(x, footY);
      ctx.transform(1, 0, -amount, 1, 0, 0);
      paint();
      ctx.restore();
    };

    lean(sway(0), () => drawBranches(grown, to === 'winter' ? smooth(turned * 1.6 - 0.6) : 0));

    // The new leaves come in before the old ones have gone, one sheet after the other.
    const drawCrown = (season: Season, share: (sheet: number) => number) =>
      sheets[season]?.forEach((sheet, index) => {
        const visible = share(index);
        const open = easeOut(clamp(grown * 2.6 - 1.05 - index * 0.16)) * visible;
        if (!open) return;
        lean(sway(index * 0.7), () => {
          const size = 0.86 + 0.14 * open;
          ctx.globalAlpha = open;
          ctx.scale(size, size);
          ctx.drawImage(sheet, -x, -footY, width, height);
        });
      });
    drawCrown(from, (index) => 1 - smooth(turned * 1.9 - 0.45 - index * 0.15));
    drawCrown(to, (index) => smooth(turned * 1.9 - index * 0.15));

    const inTheAir = isStill ? 1 : clamp((elapsed - GROW_MS * 0.8) / 1200);
    drawFlakes(from, seconds, inTheAir * (1 - turned));
    drawFlakes(to, seconds, inTheAir * turned);
  };

  const tick = (time: number) => {
    const step = Math.min(time - last, MAX_STEP_MS);
    last = time;
    elapsed += step;
    gustSpeed += (-14 * gust - 2.6 * gustSpeed) * (step / 1000);
    gust += gustSpeed * (step / 1000);
    year += (getYear() - year) * (1 - Math.exp((-FOLLOW * step) / 1000));
    paintNext();
    draw();
    frame = window.requestAnimationFrame(tick);
  };

  const play = () => {
    if (isStill || frame || !isOnScreen) return;
    last = window.performance.now();
    frame = window.requestAnimationFrame(tick);
  };

  const pause = () => {
    window.cancelAnimationFrame(frame);
    frame = 0;
  };

  const stir = (event: PointerEvent) => {
    const isFromLeft = event.offsetX < width / 2;
    gustSpeed += isFromLeft ? 0.3 : -0.3;
  };

  const visibility = new IntersectionObserver(([entry]) => {
    isOnScreen = Boolean(entry?.isIntersecting);
    if (isOnScreen) play();
    else pause();
  });

  const resize = new ResizeObserver(() => {
    // It has no size while the page is being left.
    if (!canvas.clientWidth || (canvas.clientWidth === width && canvas.clientHeight === height)) return;
    setUp();
    draw();
  });

  /** Without motion there are no frames: the season changes when the page has been scrolled to it. */
  const turnPage = () => {
    const next = getYear();
    if (Math.round(next) === Math.round(year)) return;
    year = next;
    paintNext();
    paintNext();
    draw();
  };

  setUp();
  draw();
  if (isStill) window.addEventListener('scroll', turnPage, { passive: true });
  visibility.observe(canvas);
  resize.observe(canvas);
  canvas.addEventListener('pointerenter', stir);

  return () => {
    pause();
    visibility.disconnect();
    resize.disconnect();
    canvas.removeEventListener('pointerenter', stir);
    window.removeEventListener('scroll', turnPage);
  };
};
