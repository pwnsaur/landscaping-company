/**
 * A page whose time runs faster, so that looking at it doesn't mean waiting for it.
 *
 * Most of what a script does with this site is wait: until a page has arrived, a menu has opened, a
 * drawing has grown. In a hurried page a second takes a tenth of a second. Everything still happens, in
 * the same order and in the same steps: the page's clock, its timers and its frames run `SPEED` times
 * faster, and Chrome plays its transitions as fast. What comes over the network takes as long as ever,
 * so `pause` also waits until nothing is on its way.
 *
 *   const { page, pause, close } = await openHurried(browser, PHONE, '/about');
 *   await page.locator('header button').first().click();
 *   await pause(900);          // 900 ms for the page, about 90 for us
 *
 * For how a page looks or what it says once something is over. Not for how it moves, how fast it is or
 * what a finger does: touches and scrolling by the browser itself keep their own time, so measure those
 * in an ordinary page (`browser.newContext`).
 */
import { BASE } from './pages.mjs';

export const SPEED = 10;

/** Runs in the page before anything of its own. */
const runFaster = (speed) => {
  const FRAME = 1000 / 60;
  const RealDate = Date;
  const realNow = performance.now.bind(performance);
  const nextFrame = window.requestAnimationFrame.bind(window);
  const later = window.setTimeout.bind(window);
  const again = window.setInterval.bind(window);
  const idle = window.requestIdleCallback?.bind(window);
  const began = RealDate.now();
  /** While frames run, the time of the frame; otherwise the time it is. */
  let inFrame;
  const now = () => inFrame ?? realNow() * speed;

  performance.now = now;
  window.Date = class extends RealDate {
    constructor(...parts) {
      if (parts.length) super(...parts);
      else super(began + now());
    }
    static now() {
      return Math.round(began + now());
    }
  };
  window.setTimeout = (run, wait = 0, ...values) => later(run, wait / speed, ...values);
  window.setInterval = (run, wait = 0, ...values) => again(run, wait / speed, ...values);
  if (idle) window.requestIdleCallback = (run, options) => idle(run, options?.timeout ? { timeout: options.timeout / speed } : options);

  // Between two real frames lie several of the page's own. It gets every one of them, so what grows
  // step by step takes the same steps.
  let frames = new Map();
  let lastId = 0;
  let last = 0;
  let isAsked = false;
  const ask = () => {
    if (isAsked) return;
    isAsked = true;
    nextFrame(play);
  };
  const play = () => {
    isAsked = false;
    const until = realNow() * speed;
    // After a rest there is nothing to catch up on.
    last = Math.max(last, until - FRAME * speed * 1.5);
    while (frames.size && last < until) {
      last = Math.min(until, last + FRAME);
      const due = frames;
      frames = new Map();
      inFrame = last;
      for (const run of due.values()) {
        try {
          run(last);
        } catch (error) {
          window.reportError(error);
        }
      }
      inFrame = undefined;
    }
    if (frames.size) ask();
  };
  window.requestAnimationFrame = (run) => {
    frames.set((lastId += 1), run);
    ask();
    return lastId;
  };
  window.cancelAnimationFrame = (id) => void frames.delete(id);
  window.realFrames = async (count) => {
    for (let left = count; left; left -= 1) await new Promise((resolve) => { nextFrame(resolve); });
  };
};

const sleep = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });

/** Makes the pages of a context hurry. Call it before the first page is opened. */
export const hurry = async (context, speed = SPEED) => {
  await context.addInitScript(runFaster, speed);
};

/** For a page of a hurried context: waits `ms` of its time, and until nothing is on its way to it. */
export const pauseOf = async (page, speed = SPEED) => {
  const session = await page.context().newCDPSession(page);
  await session.send('Animation.enable');
  await session.send('Animation.setPlaybackRate', { playbackRate: speed });

  const underway = new Set();
  page.on('request', (request) => underway.add(request));
  for (const over of ['requestfinished', 'requestfailed']) page.on(over, (request) => underway.delete(request));

  return async (ms) => {
    await sleep(ms / speed);
    // Not for ever: some requests are never answered.
    for (const end = Date.now() + 5000; underway.size && Date.now() < end; ) await sleep(10);
    // What has just come still has to be drawn.
    await page.evaluate(() => window.realFrames(2));
  };
};

/** Opens a page of the review's server, or any whole address, and hands over what is needed to work with it. */
export const openHurried = async (browser, settings, path, { speed = SPEED, onPage } = {}) => {
  const context = await browser.newContext(settings);
  try {
    await hurry(context, speed);
    const page = await context.newPage();
    onPage?.(page);
    const pause = await pauseOf(page, speed);
    await page.goto(new URL(path, BASE).href, { waitUntil: 'load' });
    return { context, page, pause, close: () => context.close() };
  } catch (error) {
    // Nobody else could close it.
    await context.close();
    throw error;
  }
};
