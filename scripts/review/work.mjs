/**
 * How much the site works while a visitor looks at it: frames asked for, layout questions, canvases
 * and their memory, what stays behind after many page changes, and where the processor's time goes.
 *
 *   REVIEW_OUT=<scratch> node scripts/review/work.mjs            everything
 *   REVIEW_OUT=<scratch> node scripts/review/work.mjs rest       only one part: rest, canvases, press, leaks, profile
 *
 * `rest`      per page and place on it (top, middle, end): animation frames and layout questions per second
 *             while nothing is touched, and who asks for them.
 * `canvases`  every canvas a page makes, also the ones never put on the page, and the memory of their pixels,
 *             on a phone, a tablet on its side, a laptop and a large screen.
 * `press`     what goes on in the ten seconds after a link is pressed, with and without a page change.
 * `leaks`     memory, elements and listeners after each of several rounds through the site.
 * `profile`   the functions that take the most processor time while a page opens and is scrolled.
 *
 * Counting changes what is counted a little (every frame asked for is given a name), so `profile`
 * runs in a browser without the counters. A profile shows the script's own time: what painting a
 * canvas costs the graphics chip is not in it, and a slowed-down processor makes it report less, not more.
 */
import { launch } from './browser.mjs';
import { BASE, kinds, save } from './pages.mjs';

const DEVICES = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};

/** A canvas is as large as its place on the screen, so its memory is counted on four sizes of screen. */
const SCREENS = {
  ...DEVICES,
  'tablet on its side': { viewport: { width: 1194, height: 834 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  'large screen': { viewport: { width: 2560, height: 1440 }, deviceScaleFactor: 2 },
};

const only = process.argv[2];
const wants = (part) => !only || only === part;

/** Runs in the page before any of its scripts. */
const counters = () => {
  const work = (window.__work = { frames: 0, askedBy: {}, canvases: [], seen: new WeakSet(), listeners: {}, rects: 0, styles: 0 });
  work.alive = () => work.canvases.map((ref) => ref.deref()).filter(Boolean);

  const ask = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => {
    const [, , asker = ''] = new Error().stack.split('\n');
    const who = asker.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+/, '').slice(0, 110);
    return ask((time) => {
      work.frames += 1;
      work.askedBy[who] = (work.askedBy[who] ?? 0) + 1;
      callback(time);
    });
  };

  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (...args) {
    // Weakly: a canvas that is kept here would keep the whole page it stood on.
    if (!work.seen.has(this)) {
      work.seen.add(this);
      work.canvases.push(new WeakRef(this));
    }
    return getContext.apply(this, args);
  };

  const nameOf = (target) =>
    target === window ? 'window' : target === document ? 'document' : target === document.documentElement ? 'html' : target === document.body ? 'body' : undefined;
  const { addEventListener, removeEventListener } = EventTarget.prototype;
  EventTarget.prototype.addEventListener = function (type, listener, options) {
    const name = nameOf(this);
    if (name && listener) (work.listeners[`${name} ${type}`] ??= new Set()).add(listener);
    return addEventListener.call(this, type, listener, options);
  };
  EventTarget.prototype.removeEventListener = function (type, listener, options) {
    const name = nameOf(this);
    if (name && listener) work.listeners[`${name} ${type}`]?.delete(listener);
    return removeEventListener.call(this, type, listener, options);
  };

  const { getBoundingClientRect } = Element.prototype;
  Element.prototype.getBoundingClientRect = function () {
    work.rects += 1;
    return getBoundingClientRect.call(this);
  };
  const { getComputedStyle } = window;
  window.getComputedStyle = (...args) => {
    work.styles += 1;
    return getComputedStyle(...args);
  };
};

const open = async (browser, device, { counted = true } = {}) => {
  const context = await browser.newContext(SCREENS[device]);
  if (counted) await context.addInitScript(counters);
  const page = await context.newPage();
  return { context, page };
};

const settle = async (page, ms = 2500) => {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(ms);
};

/** What happened in the page during `ms`, per second. */
const watch = async (page, ms = 3000) => {
  const read = () =>
    page.evaluate(() => {
      const { frames, rects, styles, askedBy } = window.__work;
      return { frames, rects, styles, askedBy: { ...askedBy } };
    });
  const before = await read();
  await page.waitForTimeout(ms);
  const after = await read();
  const perSecond = (key) => Math.round(((after[key] - before[key]) / ms) * 1000);
  const askers = Object.entries(after.askedBy)
    .map(([who, count]) => [who, Math.round(((count - (before.askedBy[who] ?? 0)) / ms) * 1000)])
    .filter(([, rate]) => rate > 0)
    .sort((a, b) => b[1] - a[1]);
  return { frames: perSecond('frames'), rects: perSecond('rects'), styles: perSecond('styles'), askers };
};

const scrollTo = (page, share) =>
  page.evaluate((part) => window.scrollTo(0, (document.documentElement.scrollHeight - window.innerHeight) * part), share);

const results = {};

const atRest = async (browser, pages) => {
  const rows = [];
  for (const device of Object.keys(DEVICES)) {
    for (const { kind, path } of pages) {
      const { context, page } = await open(browser, device);
      await page.goto(BASE + path);
      await settle(page, 4000);
      for (const [place, share] of [['top', 0], ['middle', 0.5], ['end', 1]]) {
        await scrollTo(page, share);
        await page.waitForTimeout(2500);
        const seen = await watch(page);
        rows.push({ device, kind, place, 'frames/s': seen.frames, 'rects/s': seen.rects, 'styles/s': seen.styles, askers: seen.askers.slice(0, 3).map(([who, rate]) => `${rate}/s ${who}`).join(' | ') });
      }
      await context.close();
    }
  }
  console.table(rows.map(({ askers, ...row }) => row));
  for (const row of rows.filter(({ askers }) => askers)) console.log(`${row.device} ${row.kind} ${row.place}: ${row.askers}`);
  results.rest = rows;
};

const canvases = async (browser, pages) => {
  const rows = [];
  for (const device of Object.keys(SCREENS)) {
    for (const { kind, path } of pages) {
      const { context, page } = await open(browser, device);
      await page.goto(BASE + path);
      await settle(page, 1500);
      // Slowly down the page, so that every drawing starts and paints what it keeps.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let top = 0; top < height; top += 400) {
        await page.evaluate((y) => window.scrollTo(0, y), top);
        await page.waitForTimeout(160);
      }
      await page.waitForTimeout(800);
      const found = await page.evaluate(() =>
        window.__work.alive().map((canvas) => ({ width: canvas.width, height: canvas.height, onPage: canvas.isConnected }))
      );
      // Four bytes for every pixel, whether or not anything is painted there.
      const megabytes = (list) => +(list.reduce((sum, { width, height }) => sum + width * height * 4, 0) / 2 ** 20).toFixed(1);
      const onPage = found.filter((canvas) => canvas.onPage);
      const kept = found.filter((canvas) => !canvas.onPage);
      rows.push({
        device,
        kind,
        'MB in all': megabytes(found),
        'on the page': onPage.length,
        MB: megabytes(onPage),
        'kept aside': kept.length,
        'MB aside': megabytes(kept),
        largest: found
          .sort((a, b) => b.width * b.height - a.width * a.height)
          .slice(0, 3)
          .map(({ width, height }) => `${width}x${height}`)
          .join(' '),
      });
      await context.close();
    }
  }
  console.table(rows);
  results.canvases = rows;
};

const afterPress = async (browser) => {
  const rows = [];
  for (const device of Object.keys(DEVICES)) {
    // A link that opens no page: an e-mail address or a phone number.
    {
      const { context, page } = await open(browser, device);
      await page.goto(`${BASE}/projects`);
      await settle(page, 3000);
      const calm = await watch(page, 3000);
      await page.evaluate(() => {
        // The link would hand over to a mail program; here it only has to be a press on a link.
        const link = document.querySelector('a[href^="mailto:"], a[href^="tel:"]');
        link?.addEventListener('click', (event) => event.preventDefault());
        link?.scrollIntoView({ block: 'center' });
      });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(600);
      await page.evaluate(() => document.querySelector('a[href^="mailto:"], a[href^="tel:"]')?.click());
      const first = await watch(page, 4000);
      await page.waitForTimeout(3000);
      const late = await watch(page, 2500);
      await page.waitForTimeout(1500);
      const over = await watch(page, 3000);
      rows.push({ device, press: 'a link that opens no page (e-mail or phone)', when: 'before', ...flat(calm) });
      rows.push({ device, press: '', when: '0-4 s after', ...flat(first) });
      rows.push({ device, press: '', when: '7-9.5 s after', ...flat(late) });
      rows.push({ device, press: '', when: '11-14 s after', ...flat(over) });
      await context.close();
    }
    // A project opened from the list.
    {
      const { context, page } = await open(browser, device);
      await page.goto(`${BASE}/projects`);
      await settle(page, 3000);
      await page.locator('main a[href^="/projects/"]').first().click();
      await page.waitForTimeout(1500);
      const first = await watch(page, 3000);
      await page.waitForTimeout(2500);
      const late = await watch(page, 2500);
      await page.waitForTimeout(1500);
      const over = await watch(page, 3000);
      rows.push({ device, press: 'a project in the list', when: '1.5-4.5 s after', ...flat(first) });
      rows.push({ device, press: '', when: '7-9.5 s after', ...flat(late) });
      rows.push({ device, press: '', when: '11-14 s after', ...flat(over) });
      await context.close();
    }
  }
  console.table(rows.map(({ askers, ...row }) => row));
  for (const row of rows.filter(({ askers }) => askers)) console.log(`${row.device} ${row.when}: ${row.askers}`);
  results.press = rows;
};

const flat = ({ frames, rects, styles, askers }) => ({
  'frames/s': frames,
  'rects/s': rects,
  'styles/s': styles,
  askers: askers.slice(0, 2).map(([who, rate]) => `${rate}/s ${who}`).join(' | '),
});

const leaks = async (browser) => {
  const ROUNDS = 6;
  const { context, page } = await open(browser, 'desktop');
  const session = await context.newCDPSession(page);
  await session.send('HeapProfiler.enable');
  await page.goto(`${BASE}/`);
  await settle(page, 3000);

  const measure = async () => {
    await session.send('HeapProfiler.collectGarbage');
    await session.send('HeapProfiler.collectGarbage');
    const { usedSize } = await session.send('Runtime.getHeapUsage');
    const { nodes, jsEventListeners } = await session.send('Memory.getDOMCounters');
    const listeners = await page.evaluate(() => Object.fromEntries(Object.entries(window.__work.listeners).map(([name, set]) => [name, set.size]).filter(([, size]) => size)));
    const canvases = await page.evaluate(() => {
      const alive = window.__work.alive();
      const megabytes = (list) => +(list.reduce((sum, { width, height }) => sum + width * height * 4, 0) / 2 ** 20).toFixed(1);
      const left = alive.filter((canvas) => !canvas.isConnected);
      return { made: window.__work.canvases.length, alive: alive.length, 'not on the page': left.length, 'MB not on the page': megabytes(left) };
    });
    return { heap: +(usedSize / 2 ** 20).toFixed(2), nodes, jsEventListeners, ...canvases, listeners };
  };
  const go = async (selector) => {
    await page.locator(selector).first().click();
    await page.waitForTimeout(900);
  };

  const rows = [{ round: 0, ...(await measure()) }];
  for (let round = 1; round <= ROUNDS; round += 1) {
    await go('header a[href="/projects"]');
    await go('main a[href^="/projects/"]');
    await page.goBack();
    await page.waitForTimeout(900);
    await go('header a[href="/services"]');
    await go('main a[href^="/services/"]');
    await go('header a[href="/about"]');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.5));
    await page.waitForTimeout(600);
    await go('header a[href="/contacts"]');
    await go('header a[href="/"]');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight * 0.4));
    await page.waitForTimeout(600);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1200);
    rows.push({ round, ...(await measure()) });
  }
  console.table(rows.map(({ listeners, ...row }) => row));
  const [first, last] = [rows[1].listeners, rows.at(-1).listeners];
  const grown = Object.keys(last).filter((name) => last[name] > (first[name] ?? 0)).map((name) => `${name}: ${first[name] ?? 0} -> ${last[name]}`);
  console.log('listeners on window, document, html and body after the last round:', JSON.stringify(last));
  console.log(grown.length ? `more of them than after the first round: ${grown.join(', ')}` : 'none more than after the first round');
  results.leaks = rows;
  await context.close();
};

/** Self time by function from a sampling profile. */
const hottest = async (profile, top = 22) => {
  const self = new Map();
  const delta = profile.timeDeltas;
  const byId = new Map(profile.nodes.map((node) => [node.id, node]));
  profile.samples.forEach((id, index) => self.set(id, (self.get(id) ?? 0) + (delta[index] ?? 0)));
  const functions = new Map();
  let script = 0;
  let total = 0;
  for (const [id, micros] of self) {
    const { functionName, url, lineNumber, columnNumber } = byId.get(id).callFrame;
    total += micros;
    if (['(idle)', '(program)', '(root)'].includes(functionName)) continue;
    script += micros;
    const key = `${functionName || '(anonymous)'} ${url.replace(/https?:\/\/[^/]+/, '')}:${lineNumber}:${columnNumber}`;
    const entry = functions.get(key) ?? { micros: 0, url, lineNumber, columnNumber, functionName };
    entry.micros += micros;
    functions.set(key, entry);
  }
  const sources = new Map();
  const rows = [];
  for (const [key, entry] of [...functions].sort((a, b) => b[1].micros - a[1].micros).slice(0, top)) {
    let near = '';
    if (entry.url.startsWith('http')) {
      if (!sources.has(entry.url)) sources.set(entry.url, await fetch(entry.url).then((answer) => answer.text()).catch(() => ''));
      const line = sources.get(entry.url).split('\n')[entry.lineNumber] ?? '';
      near = line.slice(Math.max(0, entry.columnNumber - 30), entry.columnNumber + 170).replace(/\s+/g, ' ');
    }
    rows.push({ ms: +(entry.micros / 1000).toFixed(1), share: `${((entry.micros / script) * 100).toFixed(1)}%`, where: key.slice(0, 90), near });
  }
  return { seconds: +(total / 1e6).toFixed(1), scriptMs: Math.round(script / 1000), rows };
};

const profile = async (browser, pages) => {
  const path = (kind) => pages.find((page) => page.kind === kind)?.path;
  const runs = [
    ['home, opened and scrolled to its end', 'desktop', '/', 'scroll'],
    ['home on a phone, opened and scrolled to its end', 'phone', '/', 'scroll'],
    ['about, opened and scrolled to its end', 'desktop', path('about'), 'scroll'],
    ['projects, a project opened and left alone for 11 s', 'desktop', path('projects'), 'open'],
    ['a service page, opened and scrolled to its end', 'desktop', path('service'), 'scroll'],
    // A site without such a page has nothing to watch there.
  ].filter(([, , address]) => address);
  results.profile = [];
  for (const [name, device, address, what] of runs) {
    const { context, page } = await open(browser, device, { counted: false });
    const session = await context.newCDPSession(page);
    await session.send('Profiler.enable');
    await session.send('Profiler.setSamplingInterval', { interval: 200 });
    await session.send('Profiler.start');
    await page.goto(BASE + address);
    await settle(page, 2000);
    if (what === 'scroll') {
      const height = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
      await page.mouse.move(400, 400);
      for (let top = 0; top < height; top += 90) {
        await page.mouse.wheel(0, 90);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(1500);
    } else {
      await page.locator('main a[href^="/projects/"]').first().click();
      await page.waitForTimeout(11_000);
    }
    const { profile: taken } = await session.send('Profiler.stop');
    const { seconds, scriptMs, rows } = await hottest(taken);
    console.log(`\n${name}: ${seconds} s watched, ${scriptMs} ms of script`);
    console.table(rows.map(({ near, ...row }) => row));
    rows.forEach((row, index) => console.log(`  ${index}: ${row.near}`));
    results.profile.push({ name, seconds, scriptMs, rows });
    await context.close();
  }
};

const browser = await launch();
try {
  const pages = (await kinds()).filter(({ kind }) => kind !== 'missing');
  if (wants('rest')) await atRest(browser, pages);
  if (wants('canvases')) await canvases(browser, pages);
  if (wants('press')) await afterPress(browser);
  if (wants('leaks')) await leaks(browser);
  if (wants('profile')) await profile(browser, pages);
} finally {
  await browser.close();
}
console.log(`\nSaved: ${save(`work${only ? `-${only}` : ''}.json`, results)}`);
