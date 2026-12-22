/**
 * Draws the shadows of leafy branches that move over the top of the inner pages
 * (src/components/landscape/LeafShade.tsx):
 *   public/shade/near.webp  thin twigs close to the page: smaller leaves, softer edges
 *   public/shade/far.webp   a bough further up: larger leaves, almost only light and dark
 *
 * Only the transparency matters: the page uses the pictures as masks and brings the colour.
 * They are blurred here, once, because blurring in the browser would cost work in every frame.
 *
 * Run after changing the drawing:  npm run shade
 */
import { mkdir } from 'node:fs/promises';

import sharp from 'sharp';

const WIDTH = 1200;
const HEIGHT = 900;

/** The same seed always grows the same branch (mulberry32, as in components/meadow/random.ts). */
const createRandom = (seed) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

const round = (value) => Number(value.toFixed(1));

/** A pointed leaf with a slight bend. */
const leaf = (x, y, angle, length, width) => {
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const at = (along, across) => `${round(x + cos * along - sin * across)} ${round(y + sin * along + cos * across)}`;
  return (
    `<path d="M${at(0, 0)}C${at(length * 0.25, -width)} ${at(length * 0.7, -width * 0.8)} ${at(length, 0)}` +
    `C${at(length * 0.72, width * 0.6)} ${at(length * 0.3, width)} ${at(0, 0)}Z"/>`
  );
};

/** A twig that curves as it goes, with leaves on both sides and smaller twigs branching off. */
const branch = ({ random, x, y, angle, length, bend, leafSize, depth }) => {
  const steps = Math.max(5, Math.round(length / (leafSize * 0.5)));
  const step = length / steps;
  const shapes = [];
  let line = `M${round(x)} ${round(y)}`;

  for (let index = 1; index <= steps; index += 1) {
    const along = index / steps;
    angle += bend / steps + (random() - 0.5) * 0.1;
    x += Math.cos(angle) * step;
    y += Math.sin(angle) * step;
    line += `L${round(x)} ${round(y)}`;
    if (along < 0.12) continue;

    const side = index % 2 ? 1 : -1;
    const size = leafSize * (0.75 + random() * 0.5) * (1 - along * 0.3);
    shapes.push(leaf(x, y, angle + side * (0.6 + random() * 0.5), size, size * (0.2 + random() * 0.08)));

    if (depth > 0 && index % 3 === 0 && along < 0.85) {
      shapes.push(
        branch({
          random,
          x,
          y,
          angle: angle + side * -(0.5 + random() * 0.35),
          length: length * (0.34 + random() * 0.16) * (1 - along * 0.4),
          bend: bend * 0.6 + (random() - 0.5) * 0.5,
          leafSize: leafSize * 0.88,
          depth: depth - 1,
        })
      );
    }
  }

  shapes.push(leaf(x, y, angle, leafSize * 0.9, leafSize * 0.2));
  return `<path d="${line}" fill="none" stroke="#000" stroke-width="${round(leafSize * 0.07 * (depth + 1))}" stroke-linecap="round"/>${shapes.join('')}`;
};

const PICTURES = {
  near: {
    seed: 7,
    blur: 5,
    branches: [
      { x: 1240, y: 60, angle: 2.86, length: 900, bend: -0.5, leafSize: 78, depth: 1 },
      { x: 1040, y: -40, angle: 2.1, length: 560, bend: 0.35, leafSize: 70, depth: 1 },
      { x: 1250, y: 420, angle: 2.75, length: 430, bend: 0.4, leafSize: 72, depth: 1 },
    ],
  },
  far: {
    seed: 19,
    blur: 15,
    branches: [
      { x: 1260, y: -30, angle: 2.62, length: 1020, bend: 0.3, leafSize: 150, depth: 1 },
      { x: 800, y: -60, angle: 2.35, length: 620, bend: 0.5, leafSize: 130, depth: 1 },
      { x: 1270, y: 330, angle: 2.45, length: 560, bend: 0.4, leafSize: 140, depth: 1 },
    ],
  },
};

const folder = new URL('../public/shade/', import.meta.url);
await mkdir(folder, { recursive: true });

for (const [name, { seed, blur, branches }] of Object.entries(PICTURES)) {
  const random = createRandom(seed);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">${branches
    .map((shape) => branch({ random, ...shape }))
    .join('')}</svg>`;
  const { size } = await sharp(Buffer.from(svg))
    .blur(blur)
    // Blurred shapes lose nothing at half size.
    .resize(WIDTH / 2)
    .webp({ quality: 40, alphaQuality: 60, effort: 6 })
    .toFile(new URL(`${name}.webp`, folder).pathname);
  console.log(`Wrote public/shade/${name}.webp (${(size / 1024).toFixed(1)} KB)`);
}
