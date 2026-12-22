/**
 * Builds the raster icons from src/app/icon.svg:
 *   src/app/apple-icon.png  180×180, full bleed (iOS rounds the corners itself)
 *   public/favicon.ico      16 + 32 px, for browsers that ignore SVG icons
 *
 * Run after changing icon.svg:  npm run icons
 */
import { readFile, writeFile } from 'node:fs/promises';

import sharp from 'sharp';

const svg = await readFile(new URL('../src/app/icon.svg', import.meta.url), 'utf8');
const fullBleed = svg.replace(/rx="[^"]*"/, 'rx="0"');

const png = (source, size) =>
  sharp(Buffer.from(source), { density: 72 * (size / 32) * 2 })
    .resize(size, size)
    .png()
    .toBuffer();

await writeFile(new URL('../src/app/apple-icon.png', import.meta.url), await png(fullBleed, 180));

// ICO container holding PNG images (supported by every current browser).
const images = await Promise.all([16, 32].map((size) => png(svg, size)));
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(images.length, 4);
let offset = 6 + 16 * images.length;
const entries = images.map((image, index) => {
  const size = [16, 32][index];
  const entry = Buffer.alloc(16);
  entry.writeUInt8(size, 0);
  entry.writeUInt8(size, 1);
  entry.writeUInt16LE(1, 4);
  entry.writeUInt16LE(32, 6);
  entry.writeUInt32LE(image.length, 8);
  entry.writeUInt32LE(offset, 12);
  offset += image.length;
  return entry;
});
await writeFile(
  new URL('../public/favicon.ico', import.meta.url),
  Buffer.concat([header, ...entries, ...images])
);

console.log('Wrote src/app/apple-icon.png and public/favicon.ico');
