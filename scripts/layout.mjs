/**
 * Opens every page in a real browser at every width and looks for layout problems: arrows and short
 * words left alone, split words, text that is cut off, overlaps or touches an edge, sideways
 * scrolling, photos loaded too small. What counts as one: `scripts/layout/checks.mjs`.
 *
 *   npm run latest:prod            # first a production build on http://localhost:4001
 *   npm run layout                 # everything, a few minutes
 *   npm run layout -- --page services --lang ru     # pages whose address contains this
 *   npm run layout -- --long       # with much longer titles than today's
 *   npm run layout -- --looks      # no checks, only pictures of every kind of page on both sides of each breakpoint
 *   npm run layout -- --url http://localhost:4000
 *
 * The languages can run side by side, which is faster: `--lang lv --tabs 4`, `--lang en --tabs 4` …
 *
 * It prints what it found and leaves the list (`found.json`) and a picture of each in a folder in `.layout/`. A script can't
 * judge beauty: look at the pictures. Needs Google Chrome.
 */
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

import { chromium } from 'playwright-core';

import { breakpoints } from '../src/design-system/tokens.ts';
import { widestWord } from '../src/lib/wordWidth.ts';

import { findProblems } from './layout/checks.mjs';

const { values: options } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:4001' },
    page: { type: 'string' },
    lang: { type: 'string' },
    long: { type: 'boolean', default: false },
    looks: { type: 'boolean', default: false },
    tabs: { type: 'string', default: '8' },
  },
});

const OUT = `.layout/${options.long ? 'long' : 'today'}${options.looks ? '-looks' : ''}${options.lang ? `-${options.lang}` : ''}`;
const LOCALES = ['lv', 'en', 'ru'];
const EDGES = Object.values(breakpoints).map((size) => parseInt(size));

const WIDTHS = [
  ...new Set([
    ...Array.from({ length: (2560 - 320) / 40 + 1 }, (_, step) => 320 + step * 40),
    ...EDGES.flatMap((edge) => [edge - 1, edge, edge + 1]),
  ]),
].sort((a, b) => a - b);

/** A zoomed page is a smaller window with more pixels per point. */
const ZOOMED = [[1280, 720], [1440, 900], [1920, 1080]].flatMap(([width, height]) =>
  [1.25, 1.5, 2].map((zoom) => ({ zoom, width: Math.round(width / zoom), height: Math.round(height / zoom) }))
);

/** Titles as long as real ones get, for `--long`. */
const LONG = {
  lv: ['Daudzdzīvokļu namu iekšpagalmu labiekārtošana', 'Privātmājas dārzs ar terasi, dīķi un augļu kokiem Garkalnes novadā'],
  en: ['Refurbishment of residential courtyards', 'A private garden with a terrace, a pond and fruit trees near Garkalne'],
  ru: ['Комплексное благоустройство придомовых территорий', 'Частный сад с террасой, прудом и фруктовыми деревьями в Гаркалнском крае'],
};

const found = new Map();
let views = 0;

const keep = async (page, { path, view, problems, only }) => {
  views += 1;
  for (const { kind, where, note, y } of problems) {
    const key = [kind, `${localeOf(path)} ${kindOf(path)}`, where].join(' | ');
    const known = found.get(key);
    if (known) {
      known.views.push(view);
      continue;
    }
    const picture = `${String(found.size + 1).padStart(3, '0')}-${kind.replaceAll(' ', '-')}.png`;
    found.set(key, { kind, path, where, note, views: [view], picture });
    const { width, height } = page.viewportSize();
    if (found.size > 400) continue; // Something is wrong everywhere; the list says it.
    const top = only ? 0 : Math.max(0, y - 300);
    await page.screenshot({ path: `${OUT}/${picture}`, fullPage: !only, ...(only ? {} : { clip: { x: 0, y: top, width, height: Math.min(700, height + 200) } }) }).catch(() => undefined);
  }
};

/** Two frames for everything that measures itself, and the photos' own proportions. */
const settle = (page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));

const open = async (page, path) => {
  await page.goto(options.url + path, { waitUntil: 'load' });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.querySelectorAll('img[srcset]')].map((image) => {
        const copy = new Image();
        copy.src = image.srcset.split(' ')[0];
        return copy.decode().then(() => (image.dataset.ratio = copy.naturalWidth / copy.naturalHeight), () => undefined);
      })
    );
  });
};

const lengthen = (page, locale) => {
  const [service, project] = LONG[locale];
  return page.evaluate(
    ({ service, project, widest }) => {
      const texts = (element) => {
        const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        return nodes.filter((node) => node.data.trim());
      };
      const put = (element, title) =>
        texts(element).forEach((node, index) => {
          node.data = index ? '' : title;
        });
      for (const link of document.querySelectorAll('main a[href*="/services/"], main a[href*="/projects/"]')) {
        const title = link.querySelector('h2, h3') ?? link;
        put(title, link.href.includes('/services/') ? service : project);
      }
      const { pathname } = location;
      if (/\/(services|projects)\/./.test(pathname)) document.querySelector('h1').textContent = (pathname.includes('/services/') ? service : project);
      for (const element of document.querySelectorAll('[style*="--widest-word"]')) element.style.setProperty('--widest-word', widest);
    },
    { service, project, widest: widestWord([service]) }
  );
};

const localeOf = (path) => LOCALES.find((locale) => path === `/${locale}` || path.startsWith(`/${locale}/`)) ?? 'lv';

/** Runs the jobs in a few tabs at a time. */
const inTabs = async (browser, jobs) => {
  const queue = [...jobs];
  const tab = async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const context = await browser.newContext({ reducedMotion: 'reduce', ...job.context });
      try {
        await job.run(await context.newPage());
      } catch (error) {
        console.error(`${job.name}: ${error.message.split('\n')[0]}`);
        process.exitCode = 1;
      }
      await context.close();
    }
  };
  await Promise.all(Array.from({ length: +options.tabs }, tab));
};

const everyWidth = (path) => ({
  name: path,
  run: async (page) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, path);
    if (options.long) await lengthen(page, localeOf(path));
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: width < 700 ? 800 : 900 });
      await settle(page);
      await keep(page, { path, view: `${width}`, problems: await page.evaluate(findProblems) });
    }
  },
});

const zoomed = (path, { zoom, width, height }) => ({
  name: `${path} at ${zoom * 100}%`,
  context: { deviceScaleFactor: zoom, viewport: { width, height } },
  run: async (page) => {
    await open(page, path);
    await settle(page);
    await keep(page, { path, view: `${width}x${height} (${zoom * 100}%)`, problems: await page.evaluate(findProblems) });
  },
});

/** Scenes that take the whole screen, in windows that are low. */
const LOW = [[320, 480], [375, 600], [667, 375], [768, 600], [844, 390], [1023, 600], [1024, 600], [1280, 600], [1920, 600]];

const scene = (name, path, sizes, { root, context, prepare }) =>
  sizes.map(([width, height]) => ({
    name: `${name} ${path} ${width}x${height}`,
    context: { viewport: { width, height }, ...context },
    run: async (page) => {
      await page.goto(options.url + path, { waitUntil: 'load' });
      await page.waitForTimeout(500);
      for await (const step of prepare(page)) {
        const problems = await page.evaluate(findProblems, { root, isScreen: step !== 'still' && name !== 'mistakes' });
        const view = `${width}x${height}${step ? ` ${step}` : ''}`;
        await keep(page, { path: `${path} (${name})`, view, problems, only: true });
        await page.screenshot({ path: `${OUT}/scene-${name}-${localeOf(path)}-${view.replaceAll(' ', '-')}.png` });
      }
    },
  }));

const menu = async function* (page) {
  await page.locator('header button').first().click();
  await page.waitForTimeout(1500);
  yield '';
};

const viewer = async function* (page) {
  await page.locator('main button:has(img)').first().click();
  await page.waitForTimeout(1200);
  yield '';
};

/** The steps beside the garden, at four moments of the story. In a very low window they just stand below it. */
const garden = async function* (page) {
  const track = await page.evaluate(() => {
    const steps = document.querySelector('main ol');
    steps.id = 'steps';
    let stage = steps;
    while (stage.tagName !== 'MAIN' && getComputedStyle(stage).position !== 'sticky') stage = stage.parentElement;
    const isHeld = stage.tagName !== 'MAIN';
    const track = stage.parentElement;
    return { top: (isHeld ? track : steps).getBoundingClientRect().top + scrollY, room: isHeld ? track.offsetHeight - innerHeight : 0 };
  });
  for (const part of track.room ? [0.1, 0.35, 0.6, 0.9] : [0]) {
    await page.evaluate((top) => window.scrollTo(0, top), track.top + track.room * part);
    await page.waitForTimeout(1200);
    yield track.room ? `${part * 100}%` : 'still';
  }
};

const mistakes = async function* (page) {
  await page.locator('form button[type=submit]').click();
  await page.waitForTimeout(600);
  yield '';
};

const kindOf = (path) => {
  const [first = 'home', second] = path.split('/').filter((part) => part && !LOCALES.includes(part));
  return second ? `${first}-one` : first;
};

const looks = (path) => ({
  name: `looks of ${path}`,
  context: { deviceScaleFactor: 0.5 },
  run: async (page) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await open(page, path);
    if (options.long) await lengthen(page, localeOf(path));
    for (const width of [320, 375, ...EDGES.flatMap((edge) => [edge - 1, edge]), 1920, 2560]) {
      await page.setViewportSize({ width, height: 900 });
      // Photos load when they come into view.
      await page.evaluate(async () => {
        for (let top = 0; top < document.body.scrollHeight; top += 700) {
          window.scrollTo(0, top);
          await new Promise((next) => setTimeout(next, 40));
        }
        window.scrollTo(0, 0);
      });
      await page.waitForTimeout(400);
      await page.screenshot({ path: `${OUT}/look-${kindOf(path)}-${localeOf(path)}-${width}.png`, fullPage: true });
    }
  },
});

const sitemap = await (await fetch(`${options.url}/sitemap.xml`)).text();
const paths = [...sitemap.matchAll(/<loc>([^<]+)/g)]
  .map(([, address]) => new URL(address).pathname)
  .concat(['/not-here', '/en/not-here', '/ru/not-here'])
  .filter((path) => (!options.page || path.includes(options.page)) && (!options.lang || localeOf(path) === options.lang));
const oneOfEach = [...new Map(paths.map((path) => [`${localeOf(path)} ${kindOf(path)}`, path])).values()];

const jobs = options.looks ? oneOfEach.map(looks) : paths.map(everyWidth);
if (!options.long && !options.looks) {
  jobs.push(...oneOfEach.flatMap((path) => ZOOMED.map((size) => zoomed(path, size))));
  for (const path of oneOfEach) {
    const kind = kindOf(path);
    if (kind === 'home') {
      jobs.push(...scene('menu', path, LOW.filter(([width]) => width < 1024), { root: '#mobile-nav', prepare: menu }));
      jobs.push(...scene('garden', path, [...LOW, [320, 512], [390, 700], [1366, 640]], { root: '#steps', context: { reducedMotion: 'no-preference' }, prepare: garden }));
    }
    if (kind === 'projects-one') jobs.push(...scene('viewer', path, LOW, { root: '[role=dialog]', prepare: viewer }));
    if (kind === 'contacts') jobs.push(...scene('mistakes', path, [[320, 4000], [768, 4000], [1024, 4000], [1440, 4000]], { root: 'main', prepare: mistakes }));
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
await inTabs(browser, jobs);
await browser.close();

const list = [...found.values()].sort((a, b) => a.kind.localeCompare(b.kind) || a.path.localeCompare(b.path));
writeFileSync(`${OUT}/found.json`, JSON.stringify(list, null, 2));
const span = (all) => (all.length > 6 ? `${all[0]} … ${all.at(-1)} (${all.length})` : all.join(', '));
for (const [kind, group] of Map.groupBy(list, ({ kind }) => kind)) {
  console.log(`\n${kind}: ${group.length}`);
  for (const { path, where, note, views: all, picture } of group) console.log(`  ${path}  ${where}  ${note}  [${span(all)}]  ${picture}`);
}
console.log(`\n${views} views of ${paths.length} pages, ${list.length} to look at. Pictures: ${OUT}/`);
