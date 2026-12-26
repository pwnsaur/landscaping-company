/**
 * Pictures of every kind of page as a visitor scrolls it, screen by screen, laid side by side on
 * sheets that can be looked at in one go. With motion on, the way most visitors see it.
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/shots.mjs [--device phone|desktop] [--lang lv] [--kind home] [--still]
 *
 * Sheets land in REVIEW_OUT/shots/<device>-<lang>-<kind>-<n>.png.
 */
import { parseArgs } from 'node:util';

import sharp from 'sharp';

import { DESKTOP, inTurns, launch, PHONE } from './browser.mjs';
import { openHurried } from './hurry.mjs';
import { kinds, localized, out } from './pages.mjs';

const { values: options } = parseArgs({
  options: {
    device: { type: 'string', default: 'phone' },
    lang: { type: 'string', default: 'lv' },
    kind: { type: 'string' },
    still: { type: 'boolean', default: false },
    width: { type: 'string' },
    height: { type: 'string' },
  },
});

const isPhone = options.device === 'phone';
const settings = isPhone ? { ...PHONE, deviceScaleFactor: 1 } : DESKTOP;
if (options.width) settings.viewport = { width: +options.width, height: +(options.height ?? settings.viewport.height) };
/** Screens on one sheet, and how much smaller they are drawn. */
const COLUMNS = isPhone ? 4 : 2;
const SHRINK = isPhone ? 1 : 0.6;

const browser = await launch();

const photograph = async ({ kind, path }) => {
  const { page, pause, close } = await openHurried(browser, { ...settings, reducedMotion: options.still ? 'reduce' : 'no-preference' }, localized(options.lang, path));
  await pause(2500);

  const { width, height } = page.viewportSize();
  const tiles = [];
  for (let top = 0; ; top += height) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await pause(900);
    tiles.push(await sharp(await page.screenshot()).resize(Math.round(width * SHRINK)).png().toBuffer());
    const { y, end } = await page.evaluate(() => ({ y: scrollY, end: document.documentElement.scrollHeight - innerHeight }));
    if (y >= end - 1 || tiles.length > 40) break;
  }

  const [tileWidth, tileHeight] = [Math.round(width * SHRINK), Math.round(height * SHRINK)];
  const GAP = 8;
  for (let first = 0, sheet = 1; first < tiles.length; first += COLUMNS, sheet += 1) {
    const row = tiles.slice(first, first + COLUMNS);
    await sharp({ create: { width: COLUMNS * tileWidth + (COLUMNS - 1) * GAP, height: tileHeight, channels: 3, background: '#888' } })
      .composite(row.map((input, index) => ({ input, left: index * (tileWidth + GAP), top: 0 })))
      .png()
      .toFile(out('shots', `${options.device}-${options.lang}-${kind}-${String(sheet).padStart(2, '0')}.png`));
  }
  console.log(`${kind}: ${tiles.length} screens`);
  await close();
};

const wanted = (await kinds()).filter(({ kind }) => !options.kind || options.kind === kind);
await inTurns(wanted.map((page) => () => photograph(page)));
await browser.close();
