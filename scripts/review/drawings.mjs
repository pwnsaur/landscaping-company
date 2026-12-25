/**
 * Does the site still look the same? Lays two running builds beside each other, one from before a
 * change and one from after it, and counts the pixels that differ. For changes that should not be seen.
 *
 *   REVIEW_OUT=<scratch> node scripts/review/drawings.mjs http://localhost:4055 http://localhost:4056
 *   … --only canvases    the drawings, each at the same moments of its life (the clock is ours, so both
 *                        builds are at exactly the same one)
 *   … --page /about      one page
 *   … --keep             save every picture, not only what differs (to see that they show something)
 *   … --only pages       whole pages without motion, on a phone, a tablet and a laptop
 *
 * Whatever differs is saved as three pictures: before, after and where. A drawing depends on nothing but
 * its seed, its size and the clock, so an unchanged one differs in 0 pixels.
 *
 * For the old build: `SERVED_BUILD=.next-served npx next build`, then the same with `next start -p 4055`.
 */
import { parseArgs } from 'node:util';

import sharp from 'sharp';

import { launch } from './browser.mjs';
import { localeOf, out } from './pages.mjs';

const { values: options, positionals: SITES } = parseArgs({
  allowPositionals: true,
  options: { only: { type: 'string' }, page: { type: 'string' }, keep: { type: 'boolean' } },
});
if (SITES.length !== 2) throw new Error('Name two sites: the one from before and the one from after.');

const wants = (part) => !options.only || options.only === part;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const SCREENS = {
  laptop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  tablet: { viewport: { width: 834, height: 1112 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

/** Two pictures as raw pixels: how many differ, and by how much at most (of 255). */
const compare = async (before, after, ignore = 0) => {
  const [a, b] = await Promise.all([before, after].map((png) => sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true })));
  if (a.info.width !== b.info.width || a.info.height !== b.info.height) {
    return { differ: Infinity, most: 255, size: `${a.info.width}x${a.info.height} then ${b.info.width}x${b.info.height}` };
  }
  let differ = 0;
  let most = 0;
  const where = Buffer.alloc(a.data.length, 255);
  for (let index = 0; index < a.data.length; index += 4) {
    let gap = 0;
    // What can't be seen has no colour: compare what the eye gets, on the paper of the page.
    const [seenA, seenB] = [a.data[index + 3] / 255, b.data[index + 3] / 255];
    for (let channel = 0; channel < 3; channel += 1) {
      const onPaper = (data, seen) => data[index + channel] * seen + 245 * (1 - seen);
      gap = Math.max(gap, Math.round(Math.abs(onPaper(a.data, seenA) - onPaper(b.data, seenB))));
    }
    if (gap <= ignore) continue;
    differ += 1;
    most = Math.max(most, gap);
    where[index + 1] = where[index + 2] = Math.max(0, 200 - gap * 8);
  }
  const { width, height } = a.info;
  return { differ, share: differ / (width * height), most, where: () => sharp(where, { raw: { width, height, channels: 4 } }).png().toBuffer() };
};

const rows = [];
const note = async (name, before, after, ignore) => {
  if (!before || !after) {
    rows.push({ name, differ: 'missing in one of them' });
    return;
  }
  const { differ, share = 1, most, size, where } = await compare(before, after, ignore);
  rows.push({ name, differ, '%': +(share * 100).toFixed(3), most, ...(size && { size }) });
  const file = name.replaceAll(/[^\w]+/g, '-');
  if (options.keep) await sharp(after).toFile(out('drawings', `${file}-kept.png`));
  if (!differ) return;
  await sharp(before).toFile(out('drawings', `${file}-1-before.png`));
  await sharp(after).toFile(out('drawings', `${file}-2-after.png`));
  if (where) await sharp(await where()).toFile(out('drawings', `${file}-3-where.png`));
};

/** The canvases on the screen now, as they are, by their place on the page. */
const readCanvases = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('canvas')].flatMap((canvas, index) => {
      const { top, bottom } = canvas.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight || !canvas.width) return [];
      return [{ index, url: canvas.toDataURL() }];
    })
  );

/**
 * Runs in the page before anything else: time stands still until `goOn` moves it, frame by frame, and chance
 * always falls the same way. Playwright's own clock starts a few real milliseconds apart in every page.
 */
const ownClock = () => {
  const START = Date.UTC(2026, 5, 15, 10); // June: petals, lights and leaves change with the month, winter has none.
  const FRAME = 1000 / 60;
  const RealDate = Date;
  const nextFrame = window.requestAnimationFrame.bind(window);
  let now = 0;
  let lastId = 0;
  let frames = new Map();
  const timers = new Map();

  window.Date = class extends RealDate {
    constructor(...parts) {
      if (parts.length) super(...parts);
      else super(START + now);
    }
    static now() {
      return START + now;
    }
  };
  performance.now = () => now;
  window.requestAnimationFrame = (run) => (frames.set((lastId += 1), run), lastId);
  window.cancelAnimationFrame = (id) => void frames.delete(id);
  window.setTimeout = (run, wait = 0, ...values) => (timers.set((lastId += 1), { at: now + wait, run: () => run(...values) }), lastId);
  window.setInterval = (run, wait = 0, ...values) => (timers.set((lastId += 1), { at: now + wait, every: Math.max(wait, 1), run: () => run(...values) }), lastId);
  window.clearTimeout = window.clearInterval = (id) => void timers.delete(id);
  let seed = 7;
  Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // React does its work between two frames, on a channel of its own.
  const { port1, port2 } = new MessageChannel();
  window.realFrames = async (count) => { for (let left = count; left; left -= 1) await new Promise((resolve) => { nextFrame(resolve); }); };
  const letOthersWork = () => new Promise((resolve) => { port1.onmessage = resolve; port2.postMessage(0); });
  window.goOn = async (ms) => {
    for (const end = now + ms; now < end - 1e-6; ) {
      now = Math.min(end, now + FRAME);
      for (const [id, timer] of [...timers]) {
        if (timer.at > now || !timers.has(id)) continue;
        if (timer.every) timer.at += timer.every;
        else timers.delete(id);
        timer.run();
      }
      const due = frames;
      frames = new Map();
      for (const run of due.values()) run(now);
      await letOthersWork();
    }
  };
};

/** For pages whose time runs by itself. */
const realFrames = () => {
  window.realFrames = async (count) => { for (let left = count; left; left -= 1) await new Promise((resolve) => { window.requestAnimationFrame(resolve); }); };
};

/** One photo stands in for all of them: the real ones come in whatever size the browser already has. */
const PHOTO = await sharp({ create: { width: 900, height: 600, channels: 3, background: '#7d9a6b' } }).png().toBuffer();

const openPage = async (context) => {
  const page = await context.newPage();
  const underway = new Set();
  page.on('request', (request) => underway.add(request));
  for (const over of ['requestfinished', 'requestfailed']) page.on(over, (request) => underway.delete(request));
  await page.route('**/_next/image*', (route) => route.fulfill({ contentType: 'image/png', body: PHOTO }));
  await page.route('**/_vercel/**', (route) => route.abort());
  /** Until the browser has noticed where we are and fetched what it needs there. */
  const settle = async () => {
    for (let quiet = 0, tries = 0; quiet < 3 && tries < 100; tries += 1) {
      await page.evaluate(async () => {
        await window.realFrames(4);
        await new Promise((resolve) => { window.requestIdleCallback(resolve, { timeout: 200 }); });
      });
      quiet = underway.size ? 0 : quiet + 1;
    }
  };
  return { page, settle };
};

/** Our clock goes on by `ms`. */
const goOn = async ({ page, settle }, ms) => {
  await settle();
  await page.evaluate((time) => window.goOn(time), ms);
};

/** Down the page in these shares of its length, and how long to stay at each. */
const WALKS = {
  '/': { at: [0, 0.06, 0.1, 0.14, 0.18, 0.22, 0.26, 0.3, 0.34, 0.38, 0.42, 1], first: [200, 900, 2400, 5000] },
  '/about': { at: [0, 0.2, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 1], first: [200, 900, 2400, 5000] },
  '/services/ainavu-projektesana': { at: [0], first: [500, 2000, 2000, 3000, 6000] },
  '/services/teritorijas-labiekartosana': { at: [0], first: [500, 2000, 2000, 3000, 6000] },
  '/services/apstadijumu-ierikosana': { at: [0], first: [500, 2000, 2000, 3000, 6000] },
  '/services/zaliena-ierikosana': { at: [0], first: [500, 2000, 2000, 3000, 6000] },
  '/services/darza-kopsana': { at: [0], first: [500, 2000, 2000, 3000, 6000] },
};

const watchDrawings = async (browser, site, path, screen) => {
  const context = await browser.newContext(SCREENS[screen]);
  const { page, settle } = await openPage(context);
  await page.addInitScript(ownClock);
  await page.goto(site + path, { waitUntil: 'load' });
  await settle();

  const pictures = new Map();
  const { at, first } = WALKS[path];
  let time = 0;
  for (const share of at) {
    await page.evaluate((part) => window.scrollTo(0, Math.round((document.documentElement.scrollHeight - window.innerHeight) * part)), share);
    for (const ms of share === 0 ? first : [1800, 1800]) {
      await goOn({ page, settle }, ms);
      time += ms;
      for (const { index, url } of await readCanvases(page)) {
        pictures.set(`${path} ${screen} at ${share} canvas ${index} after ${time} ms`, Buffer.from(url.split(',')[1], 'base64'));
      }
    }
  }
  await context.close();
  return pictures;
};

const PAGES = ['/', '/services', '/services/ainavu-projektesana', '/projects', '/projects/enas-darzs-tukums', '/about', '/contacts', '/en/missing', '/ru', '/ru/services'];

/** Chrome strews its gradients differently every time. What still differs is photographed again before it counts. */
const DITHER = 4;

const photographPage = async (browser, site, path, screen) => {
  const context = await browser.newContext({ ...SCREENS[screen], deviceScaleFactor: 1, reducedMotion: 'reduce', locale: localeOf(path) });
  const { page, settle } = await openPage(context);
  await page.addInitScript(realFrames);
  await page.goto(site + path, { waitUntil: 'load' });
  // Everything that loads or is drawn on the way down has to be there.
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let top = 0; top < height; top += 700) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await sleep(60);
  }
  await page.evaluate(async () => {
    window.scrollTo(0, 0);
    // Not for ever: a photo that is not shown at this width may never be decoded.
    const enough = new Promise((resolve) => { setTimeout(resolve, 3000); });
    await Promise.race([enough, Promise.all([...document.images].map((image) => image.decode().catch(() => undefined)))]);
  });
  await settle();
  const picture = await page.screenshot({ fullPage: true, animations: 'disabled' });
  await context.close();
  return picture;
};

/** Now and then Chrome never answers. Such a page is opened again. */
const PATIENCE_MS = 45_000;
const patiently = async (work) => {
  for (let left = 2; ; left -= 1) {
    const isDone = await Promise.race([work().then((result) => ({ result })), sleep(PATIENCE_MS)]);
    if (isDone) return isDone.result;
    if (left === 0) throw new Error('Chrome does not answer.');
  }
};

/** A few at a time: more would only wait for each other. */
const inTurns = async (jobs, count = 4) => {
  const waiting = [...jobs];
  await Promise.all(Array.from({ length: count }, async () => { while (waiting.length) await waiting.shift()(); }));
};

const browser = await launch();
const isWanted = (path) => !options.page || options.page === path;
try {
  const jobs = [];
  if (wants('canvases')) {
    for (const path of Object.keys(WALKS).filter(isWanted)) {
      for (const screen of ['laptop', 'phone']) {
        jobs.push(async () => {
          const [before, after] = await Promise.all(SITES.map((site) => watchDrawings(browser, site, path, screen)));
          for (const name of new Set([...before.keys(), ...after.keys()])) await note(name, before.get(name), after.get(name));
        });
      }
    }
  }
  if (wants('pages')) {
    for (const path of PAGES.filter(isWanted)) {
      for (const screen of Object.keys(SCREENS)) {
        jobs.push(async () => {
          const photograph = () => Promise.all(SITES.map((site) => patiently(() => photographPage(browser, site, path, screen))));
          let pair = await photograph();
          for (let again = 0; again < 2 && (await compare(...pair, DITHER)).differ; again += 1) pair = await photograph();
          await note(`page ${path} ${screen}`, ...pair, DITHER);
        });
      }
    }
  }
  await inTurns(jobs);
} finally {
  await browser.close();
}

const changed = rows.filter(({ differ }) => differ !== 0).sort((a, b) => a.name.localeCompare(b.name));
if (changed.length) console.table(changed);
console.log(`${rows.length} pictures compared, ${changed.length} differ.${changed.length ? ` Before, after and where: ${out('drawings')}` : ''}`);
if (changed.length) process.exitCode = 1;
