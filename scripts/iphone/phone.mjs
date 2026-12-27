/**
 * What a script needs to try something on the phone while `npm run iphone` is running.
 * Places are in points, as CSS counts them; seconds for a finger, milliseconds for waiting.
 */
import { execFile, spawn } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';

import { devicectl, OUT, XCODE } from './finger.mjs';

const post = async (address, body = {}) => {
  const answer = await fetch(`http://localhost:4777${address}`, { method: 'POST', body: JSON.stringify(body) }).catch(() => {
    throw new Error('Start it first: npm run iphone');
  });
  const { error, ...result } = await answer.json();
  if (error) throw new Error(error);
  return result;
};

const { phone } = await post('/state');

const cable = () => {
  if (!phone) throw new Error('Started with --page: there is no phone on the cable.');
  return phone.id;
};

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// The page

/** Runs `code` in the page on the phone, like the inside of an async function: `await js('return scrollY')`. */
export const js = async (code, wait) => (await post('/js', { js: code, wait })).value;

/** Errors of the page since it was loaded. */
export const errors = () => js('return __errors');

/** Slows down (`{ delay: 800 }`) or cuts (`{ down: true }`) the network; `match` picks addresses. `net()` ends it. */
export const net = (change) => post('/net', change);

/** Loads a page. A visitor would tap: use `visit` before anything about Back, which skips pages a script opened. */
export const load = async (address, settle = 1000) => {
  const mark = Math.random();
  await js(`window.__leaving = ${mark}; setTimeout(() => location.assign(${JSON.stringify(address)}), 30)`);
  for (let tries = 0; tries < 40; tries++) {
    await sleep(250);
    const there = await js(`return window.__leaving !== ${mark} && document.readyState === 'complete'`, 3000).catch(() => false);
    if (there) {
      await sleep(settle);
      return;
    }
  }
  throw new Error(`${address} did not load`);
};

// The finger. A path is a list of [x, y, second], counted from the top left corner of the screen.

/** Where the page begins under the clock on a phone with a Dynamic Island, held upright. Measure other phones on a `shot`. */
export const TOP = 59;

/** Up to several paths at once, each with its own timing: two fingers, or a flick and then a tap. */
export const play = (...paths) => post('/finger', { do: 'play', paths });

/** A straight way from one place to another in `seconds`; it begins at `at` and can rest at the end. */
export const line = ([x0, y0], [x1, y1], seconds, { at = 0, rest = 0 } = {}) => {
  const steps = Math.max(2, Math.round(seconds * 60));
  const points = Array.from({ length: steps + 1 }, (_, step) => {
    const part = step / steps;
    return [x0 + (x1 - x0) * part, y0 + (y1 - y0) * part, at + seconds * part];
  });
  return rest ? [...points, [x1, y1, at + seconds + rest]] : points;
};

export const touch = ([x, y], { at = 0, seconds = 0.05 } = {}) => [[x, y, at], [x, y, at + seconds]];

/** A flick that leaves the page gliding: `up` brings what is further up, `down` what is further down. */
export const flick = (way) => (way === 'up' ? line([210, 300], [210, 700], 0.08) : line([210, 650], [210, 250], 0.08));

const size = () => js('return [screen.width, screen.height]');

/** Safari's Back button in the bar at the bottom, as a path. */
export const backButton = async (at = 0) => touch([58, (await size())[1] - 58], { at });

/** The swipe from the left edge that goes back, as a path. */
export const edgeSwipe = async (at = 0) => {
  const [width, height] = await size();
  return line([1, height / 2], [width * 0.8, height / 2], 0.25, { at });
};

/** Taps an element, scrolled into view first. `selector` is CSS; of several, the first one that can be seen. */
export const tap = async (selector) => {
  const place = await js(`
    const inView = (element) => {
      const { left, top, width, height } = element.getBoundingClientRect();
      const x = left + width / 2, y = top + height / 2;
      const hit = width && height && document.elementFromPoint(x, y);
      return hit && (element.contains(hit) || hit.contains(element)) ? [x, y] : null;
    };
    const all = [...document.querySelectorAll(${JSON.stringify(selector)})];
    for (const element of all) { const place = inView(element); if (place) return place; }
    for (const element of all) {
      element.scrollIntoView({ block: 'center' });
      await new Promise((done) => setTimeout(done, 400));
      const place = inView(element);
      if (place) return place;
    }
    return null;`);
  if (!place) throw new Error(`Nothing to tap: ${selector}`);
  await play(touch([place[0], place[1] + TOP]));
};

/** Opens one of the main pages the way a visitor does, through the menu, so that Back works as for them. */
export const visit = async (address) => {
  await load(address === '/services' ? '/about' : '/services');
  await tap('header button[aria-controls="mobile-nav"]');
  await sleep(900);
  await tap(`#mobile-nav a[href="${address}"]`);
  await sleep(1500);
};

/** Types into the field that has the focus. The form is never really sent: the Mac holds the message back. */
export const type = (text) => post('/finger', { do: 'type', text });

/** `upright`, `left` or `right`. Turn it back at the end. */
export const turn = async (to) => {
  await post('/finger', { do: 'rotate', to });
  await sleep(1200);
};

/** Leaves Safari for the Home Screen, and comes back. */
export const goHome = () => post('/finger', { do: 'home' });
export const comeBack = () => post('/finger', { do: 'activate' });

// What there is to see

/**
 * Writes down every frame while `during` happens: `{ ms, y, path, value }`. `value` is what `watch`, a piece of
 * JavaScript, gives in that frame, such as the place of the menu.
 */
export const record = async (during, { watch = 'null', after = 900 } = {}) => {
  await js(`
    const frames = (window.__frames = []);
    const from = performance.now();
    const look = () => {
      if (window.__frames !== frames) return;
      frames.push({ ms: Math.round(performance.now() - from), y: Math.round(scrollY), path: location.pathname, value: ${watch} });
      requestAnimationFrame(look);
    };
    look();`);
  await during();
  await sleep(after);
  const frames = await js('const frames = window.__frames; window.__frames = undefined; return frames');
  if (!frames) throw new Error('The page was loaded anew while it was being recorded');
  return frames;
};

/** How evenly the frames came, in milliseconds: 17 is 60 a second. */
export const pace = (frames) => {
  const gaps = frames.slice(1).map(({ ms }, index) => ms - frames[index].ms).sort((a, b) => a - b);
  return { usual: gaps[gaps.length >> 1], slowest: gaps.at(-1) };
};

/** A picture of the whole screen, `.iphone/<name>.png`. It can show the owner's own tabs and messages: keep it here. */
export const shot = async (name) => {
  const file = path.join(OUT, `${name}.png`);
  await devicectl(cable(), 'capture screenshot', '--destination', file);
  await promisify(execFile)('sips', ['-Z', '1400', file]);
  return file;
};

/** A film of the screen, `.iphone/<name>.mp4`. It takes a moment to begin: wait a second before the touch. */
export const film = (name, seconds) => {
  const file = path.join(OUT, `${name}.mp4`);
  const args = ['devicectl', 'device', 'capture', 'screenrecording', '--device', cable(), '--destination', file];
  const camera = spawn('xcrun', [...args, '--duration', String(seconds), '--quiet'], { env: XCODE });
  return new Promise((resolve, reject) =>
    camera.on('exit', (code) => (code === 0 ? resolve(file) : reject(new Error('The film failed'))))
  );
};
