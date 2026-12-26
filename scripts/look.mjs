/**
 * Pictures of pages, side by side on one sheet, in a second or two. For looking at a change without
 * writing a script for it.
 *
 *   npm run look -- /about                          the top of a page, on a phone and on a laptop
 *   npm run look -- / /en /ru --width 390,768,1280  several pages and widths
 *   npm run look -- /about --at 50% --at 1200 --at 'main h2:nth-of-type(2)'    places on the page
 *   npm run look -- /about --all                    screen after screen, down to the end
 *   npm run look -- / --width 390 --click 'header button'
 *   npm run look -- / --url http://localhost:4001 --url http://localhost:4011   before and after
 *   npm run look -- /projects --run 'document.querySelectorAll("main h3").length'   prints the answer
 *
 *   --height 700, --still (no motion), --out <file.png>, --url (http://localhost:4001 unless told)
 *
 * It also says when a page has errors in the console or can be scrolled sideways. The pages run ten
 * times faster than for a visitor (`review/hurry.mjs`): good for how things look once they have arrived,
 * not for how they move or how fast they are. Needs Google Chrome.
 */
import { tmpdir } from 'node:os';
import path from 'node:path';
import { parseArgs } from 'node:util';

import sharp from 'sharp';

import { DESKTOP, inTurns, launch, PHONE } from './review/browser.mjs';
import { openHurried } from './review/hurry.mjs';

const { values: options, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    width: { type: 'string', default: '390,1280' },
    height: { type: 'string' },
    at: { type: 'string', multiple: true, default: ['0'] },
    all: { type: 'boolean', default: false },
    click: { type: 'string', multiple: true, default: [] },
    run: { type: 'string' },
    still: { type: 'boolean', default: false },
    url: { type: 'string', multiple: true, default: ['http://localhost:4001'] },
    out: { type: 'string', default: path.join(tmpdir(), `look-${Date.now()}.png`) },
  },
});
const paths = positionals.length ? positionals : ['/'];

/** What a page needs to arrive, and then to answer a scroll or a press. In its own time. */
const ARRIVES_MS = 2500;
const ANSWERS_MS = 1500;
/** A page without an end would fill the disk. */
const MOST_SCREENS = 40;
/** Wider pictures than this are drawn smaller. */
const TILE = 780;
const SHEET = 2400;
const GAP = 12;
const LABEL = 26;

const settingsFor = (width) => {
  const { viewport, ...device } = width < 768 ? PHONE : DESKTOP;
  return { ...device, deviceScaleFactor: 1, viewport: { width, height: Number(options.height ?? viewport.height) }, reducedMotion: options.still ? 'reduce' : 'no-preference' };
};

/** Scrolls to `1200`, `50%` or the first thing a selector finds, which then stands a little below the top. */
const goTo = (page, place) =>
  page.evaluate((where) => {
    const [, share] = where.match(/^([\d.]+)%$/) ?? [];
    const end = document.documentElement.scrollHeight - innerHeight;
    if (share) return window.scrollTo(0, (end * share) / 100);
    if (/^\d+$/.test(where)) return window.scrollTo(0, Number(where));
    const thing = document.querySelector(where);
    if (!thing) throw new Error(`Nothing on the page is ${where}`);
    return window.scrollTo(0, thing.getBoundingClientRect().top + scrollY - 120);
  }, place);

const screens = (page) =>
  page.evaluate((most) => Array.from({ length: Math.min(most, Math.ceil(document.documentElement.scrollHeight / innerHeight)) }, (_, index) => String(index * innerHeight)), MOST_SCREENS);

const look = async (browser, { url, pathname, width }) => {
  const name = `${options.url.length > 1 ? new URL(url).host : ''}${pathname} ${width}`;
  const said = [];
  const tiles = [];
  const listen = (page) => {
    // Vercel's own scripts are only there on Vercel.
    page.on('console', (message) => message.type() === 'error' && !/_vercel|status of 404/.test(message.text()) && said.push(message.text().slice(0, 200)));
    page.on('pageerror', (error) => said.push(`uncaught: ${error.message.slice(0, 200)}`));
  };
  let opened;
  try {
    opened = await openHurried(browser, settingsFor(width), new URL(pathname, url).href, { onPage: listen });
    const { page, pause } = opened;
    await pause(ARRIVES_MS);
    for (const place of options.all ? await screens(page) : options.at) {
      if (place !== '0') {
        await goTo(page, place);
        await pause(ANSWERS_MS);
      }
      for (const selector of options.click) {
        await page.locator(selector).first().click();
        await pause(ANSWERS_MS);
      }
      tiles.push({ label: `${name}${place === '0' ? '' : `  at ${place}`}`, picture: await page.screenshot() });
    }
    if (options.run) said.push(`answers: ${JSON.stringify(await page.evaluate(options.run))}`);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    if (over > 0) said.push(`can be scrolled sideways by ${over} px`);
  } catch (error) {
    said.push(`stopped: ${error.message.split('\n')[0]}`);
    process.exitCode = 1;
  } finally {
    await opened?.close();
  }
  for (const line of new Set(said)) console.log(`${name}: ${line}`);
  return tiles;
};

const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;');

/** Puts the pictures in rows, each with its name above it. */
const lay = async (tiles) => {
  const parts = [];
  let [left, top, rowHeight, sheetWidth] = [0, 0, 0, 0];
  for (const { label, picture } of tiles) {
    const { data, info } = await sharp(picture).resize({ width: TILE, withoutEnlargement: true }).png().toBuffer({ resolveWithObject: true });
    if (left && left + info.width > SHEET) [left, top, rowHeight] = [0, top + rowHeight + GAP, 0];
    const words = `<svg width="${info.width}" height="${LABEL}"><text x="4" y="18" font-family="Helvetica" font-size="15" fill="#fff">${escape(label)}</text></svg>`;
    parts.push({ input: Buffer.from(words), left, top }, { input: data, left, top: top + LABEL });
    left += info.width + GAP;
    sheetWidth = Math.max(sheetWidth, left - GAP);
    rowHeight = Math.max(rowHeight, info.height + LABEL);
  }
  await sharp({ create: { width: sheetWidth, height: top + rowHeight, channels: 3, background: '#555' } }).composite(parts).png().toFile(options.out);
};

const browser = await launch();
const jobs = paths.flatMap((pathname) => options.width.split(',').flatMap((width) => options.url.map((url) => ({ url, pathname, width: Number(width) }))));
const tiles = (await inTurns(jobs.map((job) => () => look(browser, job)))).flat();
await browser.close();
if (tiles.length) {
  await lay(tiles);
  console.log(`${tiles.length} pictures: ${options.out}`);
}
