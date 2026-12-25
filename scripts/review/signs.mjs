/**
 * What tells a visitor that a thing can be pressed, and what answers when they do. For every kind
 * of page, on a phone and on a desktop:
 *
 *   REVIEW_OUT=<scratch> node scripts/review/signs.mjs [--device phone|desktop] [--kind home] [--lang lv]
 *
 * - every link, button and field: where it is, how large its place to press is, and which of the
 *   site's signs it carries at rest (a filled button, the round handle, a pill, an underline, a field,
 *   an icon), or none;
 * - whether it answers a finger (`:active`), a pointer (`:hover`) and the keyboard (`:focus-visible`):
 *   the browser is told to hold each state, and what changes in the thing and inside it is compared;
 * - what carries one of those signs and can't be pressed;
 * - photos: which open something and which don't;
 * - fields: what kind of keyboard they ask for, and whether an iPhone would zoom in on them.
 *
 * A sign is read from the computed styles, so it is what the browser draws, not what the code means.
 */
import { parseArgs } from 'node:util';

import { launch } from './browser.mjs';
import { BASE, kinds, localized, save } from './pages.mjs';

const { values: options } = parseArgs({
  options: { device: { type: 'string' }, kind: { type: 'string' }, lang: { type: 'string', default: 'lv' } },
});

const DEVICES = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
};

/** Smaller than this in either direction is hard to hit with a thumb (Apple's and Google's guides: 44 to 48). */
const THUMB = 44;

/** Runs in the page: marks everything that can be pressed and reads how it looks at rest. */
const readSigns = async (THUMB_PX) => {
  const PRESSABLE = 'a[href], button, input:not([type=hidden]), textarea, select, summary, [role=button], [role=link], [tabindex]:not([tabindex="-1"])';
  const isShown = (el) => {
    const box = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    // Not what waits above the page for the keyboard (the skip link).
    return box.width > 1 && box.height > 1 && box.bottom + scrollY > 0 && style.visibility !== 'hidden' && style.display !== 'none' && !el.closest('[hidden], [inert], [aria-hidden="true"]');
  };
  const bar = document.querySelector('header');
  const where = (el) => (bar?.contains(el) ? 'top bar' : el.closest('footer') ? 'footer' : el.closest('[role=dialog]') ? 'dialog' : 'page');
  const rgb = (value) => (value.match(/[\d.]+/g) ?? []).slice(0, 4).map(Number);
  const isClear = (value) => value === 'transparent' || rgb(value)[3] === 0;
  const pseudo = (el, which) => {
    const style = getComputedStyle(el, which);
    if (style.content === 'none' || style.content === 'normal') return undefined;
    return { width: parseFloat(style.width) || 0, radius: style.borderTopLeftRadius, background: style.backgroundImage !== 'none' || !isClear(style.backgroundColor), mask: style.maskImage && style.maskImage !== 'none' };
  };
  /** The round plate with an arrow: a pseudo-element about 40 px wide, round, with a picture in it. */
  const hasHandle = (el) =>
    [el, ...el.querySelectorAll('*')].some((part) =>
      ['::after', '::before'].some((which) => {
        const drawn = pseudo(part, which);
        return drawn && drawn.width >= 32 && drawn.width <= 56 && drawn.background && parseFloat(drawn.radius) >= 16;
      })
    );
  const hasArrow = (el) =>
    [el, ...el.querySelectorAll('*')].some((part) => ['::after', '::before'].some((which) => pseudo(part, which)?.mask));
  const isUnderlined = (el) =>
    [el, ...el.querySelectorAll('*')].some((part) => {
      const style = getComputedStyle(part);
      // A line that is there to be seen: not a see-through one, and not one that only grows under a pointer.
      const line = style.textDecorationLine.includes('underline') && !isClear(style.textDecorationColor);
      const border = parseFloat(style.borderBottomWidth) > 0 && !isClear(style.borderBottomColor) && part.children.length === 0 && style.display.includes('inline');
      const [across = '', down = ''] = style.backgroundSize.split(' ');
      const drawn = style.backgroundImage.includes('gradient') && parseFloat(down) <= 3 && parseFloat(across) > 0;
      // And a hairline drawn as a shadow right under the words (the phone number and the e-mail address).
      const shadow = /\b0px 1px 0px 0px\b/.test(style.boxShadow) && !/rgba\(0, 0, 0, 0\)/.test(style.boxShadow);
      return part.innerText?.trim() && (line || border || drawn || shadow);
    });

  const signOf = (el) => {
    const style = getComputedStyle(el);
    const tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return 'field';
    const filled = !isClear(style.backgroundColor);
    const outlined = parseFloat(style.borderTopWidth) > 0 && !isClear(style.borderTopColor);
    const round = parseFloat(style.borderTopLeftRadius) >= 16;
    const text = (el.innerText ?? '').trim();
    if (!text && (el.querySelector('svg') || el.querySelector('img') === null) && round) return 'round icon button';
    if (!text && el.querySelector('svg')) return 'icon';
    if (round && outlined && text) return filled ? 'pill, filled' : 'pill';
    if (round && filled && text) return 'filled button';
    if (hasHandle(el)) return 'handle';
    if (isUnderlined(el)) return hasArrow(el) ? 'underline + arrow' : 'underline';
    if (el.querySelector('img') && !text) return 'photo only';
    if (hasArrow(el)) return 'arrow only';
    // "What can be pressed is a little firmer than what is read": heavier letters and nothing else.
    const firmer = [el, ...el.querySelectorAll('*')].some((part) => (part.innerText ?? '').trim() && Number(getComputedStyle(part).fontWeight) >= 600);
    return firmer ? 'firmer words' : 'none';
  };

  /** The colour of the words around a link: how different is the link's own? */
  const standsOut = (el) => {
    const own = getComputedStyle(el);
    const around = el.parentElement ? getComputedStyle(el.parentElement) : own;
    return own.color !== around.color || own.fontWeight !== around.fontWeight;
  };

  const all = [...document.querySelectorAll(PRESSABLE)].filter(isShown);
  // The outermost pressable thing counts: a button inside a link is the link's.
  const things = all.filter((el) => !all.some((other) => other !== el && other.contains(el) && other.tagName !== 'FORM'));

  things.forEach((el, index) => {
    el.dataset.sign = String(index);
  });
  const describe = (el) => {
    const index = Number(el.dataset.sign);
    const box = el.getBoundingClientRect();
    const href = el.getAttribute('href') ?? '';
    const goes = el.tagName !== 'A' ? el.tagName.toLowerCase() : href.startsWith('tel:') ? 'phone' : href.startsWith('mailto:') ? 'e-mail' : /^https?:/.test(href) && !href.includes(location.host) ? 'other site' : href.startsWith('#') ? 'same page' : 'page';
    return {
      n: index,
      where: where(el),
      goes,
      says: (el.getAttribute('aria-label') || el.innerText || el.getAttribute('placeholder') || '').trim().replace(/\s+/g, ' ').slice(0, 44),
      sign: signOf(el),
      standsOut: standsOut(el),
      photo: !!el.querySelector('img'),
      width: Math.round(box.width),
      height: Math.round(box.height),
      small: box.width < THUMB_PX || box.height < THUMB_PX,
      top: Math.round(box.top + scrollY),
      cursor: getComputedStyle(el).cursor,
    };
  };

  // Each thing is read while it stands in the upper part of the screen: lines that are drawn and
  // things that come up while scrolling look different, or are not there yet, anywhere else.
  const read = new Map();
  const length = document.documentElement.scrollHeight;
  for (let top = 0; top < length; top += innerHeight * 0.5) {
    scrollTo(0, top);
    await new Promise((resolve) => setTimeout(resolve, 450));
    for (const el of things) {
      if (read.has(el)) continue;
      const box = el.getBoundingClientRect();
      const middle = box.top + Math.min(box.height, innerHeight) / 2;
      if (middle >= 0 && middle <= innerHeight * 0.7) read.set(el, describe(el));
    }
  }
  for (const el of things) if (!read.has(el)) read.set(el, describe(el));
  scrollTo(0, 0);
  await new Promise((resolve) => setTimeout(resolve, 300));
  const rows = things.map((el) => read.get(el));

  // Signs on things that can't be pressed.
  const inPressable = (el) => !!el.closest(PRESSABLE);
  const lookAlike = [];
  for (const el of document.querySelectorAll('main *, footer *, header *')) {
    if (inPressable(el) || !isShown(el) || el.querySelector(PRESSABLE)) continue;
    const style = getComputedStyle(el);
    const text = (el.innerText ?? '').trim().replace(/\s+/g, ' ').slice(0, 44);
    const own = [...el.childNodes].some((node) => node.nodeType === 3 && node.textContent.trim());
    const reasons = [];
    if (own && style.textDecorationLine.includes('underline')) reasons.push('underlined');
    if (style.cursor === 'pointer') reasons.push('pointer cursor');
    if (own && parseFloat(style.borderTopLeftRadius) >= 16 && (parseFloat(style.borderTopWidth) > 0 || !isClear(style.backgroundColor)) && el.getBoundingClientRect().height < 64) reasons.push('pill or button shape');
    if (['::after', '::before'].some((which) => { const drawn = pseudo(el, which); return drawn && drawn.width >= 32 && drawn.width <= 56 && drawn.background && parseFloat(drawn.radius) >= 16; })) reasons.push('round plate');
    if (reasons.length) lookAlike.push({ what: `${el.tagName.toLowerCase()} "${text}"`, why: reasons.join(', '), top: Math.round(el.getBoundingClientRect().top + scrollY) });
  }

  const photos = [...document.querySelectorAll('main img')].filter(isShown).map((img) => {
    const door = img.closest('a[href], button');
    return { opens: door ? (door.tagName === 'A' ? 'a page' : 'the viewer or a button') : 'nothing', width: Math.round(img.getBoundingClientRect().width), top: Math.round(img.getBoundingClientRect().top + scrollY) };
  });

  const fields = [...document.querySelectorAll('input:not([type=hidden]), textarea, select')].filter(isShown).map((el) => ({
    name: el.name || el.id,
    type: el.type,
    inputmode: el.getAttribute('inputmode') ?? '',
    autocomplete: el.getAttribute('autocomplete') ?? '',
    enterkeyhint: el.getAttribute('enterkeyhint') ?? '',
    letters: Math.round(parseFloat(getComputedStyle(el).fontSize) * 10) / 10,
    zoomsOnIphone: parseFloat(getComputedStyle(el).fontSize) < 16,
    label: (document.querySelector(`label[for="${el.id}"]`)?.textContent ?? el.getAttribute('aria-label') ?? '').trim(),
    placeholder: el.getAttribute('placeholder') ?? '',
  }));

  return { rows, lookAlike, photos, fields };
};

/** What the browser draws for a thing and everything inside it, as one string per state. */
const lookOf = (page) =>
  page.evaluate(() => {
    const PROPS = ['color', 'backgroundColor', 'backgroundImage', 'backgroundSize', 'backgroundPosition', 'opacity', 'transform', 'translate', 'scale', 'rotate', 'boxShadow', 'outlineStyle', 'outlineWidth', 'textDecorationLine', 'textDecorationColor', 'borderTopColor', 'borderBottomColor', 'filter', 'clipPath'];
    const read = (el, which) => {
      const style = getComputedStyle(el, which);
      return PROPS.map((prop) => style[prop]).join('|');
    };
    return Object.fromEntries(
      [...document.querySelectorAll('[data-sign]')].map((el) => {
        // The thing, what is inside it, and the photo or mist beside its words (a card's whole link).
        const parts = [el, ...el.querySelectorAll('*')].slice(0, 60);
        return [el.dataset.sign, parts.map((part) => `${read(part)}#${read(part, '::after')}#${read(part, '::before')}`).join('\n')];
      })
    );
  });

const browser = await launch();
const results = [];

for (const device of Object.keys(DEVICES)) {
  if (options.device && options.device !== device) continue;
  for (const { kind, path } of await kinds()) {
    if (options.kind && options.kind !== kind) continue;
    const context = await browser.newContext(DEVICES[device]);
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    await page.goto(BASE + localized(options.lang, path), { waitUntil: 'load' });
    await page.waitForTimeout(1500);
    // Down the page once, so that what appears while scrolling is there.
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let top = 0; top < height; top += 500) {
      await page.evaluate((y) => window.scrollTo(0, y), top);
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(600);

    const found = await page.evaluate(readSigns, THUMB);

    // Hold each state on every thing at once and see what changed after the transitions are over.
    await session.send('DOM.enable');
    await session.send('CSS.enable');
    const { root } = await session.send('DOM.getDocument', { depth: 0 });
    const { nodeIds } = await session.send('DOM.querySelectorAll', { nodeId: root.nodeId, selector: '[data-sign]' });
    const rest = await lookOf(page);
    const answers = {};
    for (const state of ['active', 'hover', 'focus-visible']) {
      for (const nodeId of nodeIds) await session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: state === 'focus-visible' ? ['focus', 'focus-visible'] : [state] });
      await page.waitForTimeout(1100);
      const held = await lookOf(page);
      answers[state] = Object.fromEntries(Object.keys(rest).map((key) => [key, held[key] !== rest[key]]));
      for (const nodeId of nodeIds) await session.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: [] });
      await page.waitForTimeout(700);
    }

    const rows = found.rows.map((row) => ({ ...row, finger: answers.active[row.n], pointer: answers.hover[row.n], keyboard: answers['focus-visible'][row.n] }));
    results.push({ device, kind, rows, lookAlike: found.lookAlike, photos: found.photos, fields: found.fields });

    console.log(`\n=== ${device} ${kind}: ${rows.length} things to press`);
    console.table(rows.map(({ n, top, cursor, standsOut, photo, ...row }) => row));
    if (found.lookAlike.length) {
      console.log('carries a sign and can\'t be pressed:');
      console.table(found.lookAlike);
    }
    const byDoor = found.photos.reduce((count, { opens }) => ({ ...count, [opens]: (count[opens] ?? 0) + 1 }), {});
    console.log('photos:', JSON.stringify(byDoor));
    if (found.fields.length) console.table(found.fields);
    await context.close();
  }
}

await browser.close();

// One table over all pages: each sign, how many carry it, how many answer.
const all = results.flatMap(({ device, kind, rows }) => rows.map((row) => ({ device, kind, ...row })));
for (const device of Object.keys(DEVICES)) {
  const mine = all.filter((row) => row.device === device);
  if (!mine.length) continue;
  const bySign = {};
  for (const row of mine) {
    const entry = (bySign[row.sign] ??= { things: 0, 'answer a finger': 0, 'answer a pointer': 0, 'show the keyboard': 0, 'smaller than a thumb': 0 });
    entry.things += 1;
    entry['answer a finger'] += row.finger ? 1 : 0;
    entry['answer a pointer'] += row.pointer ? 1 : 0;
    entry['show the keyboard'] += row.keyboard ? 1 : 0;
    entry['smaller than a thumb'] += row.small ? 1 : 0;
  }
  console.log(`\n=== ${device}, all pages together`);
  console.table(bySign);
}
console.log(`\nSaved: ${save(`signs${options.device ? `-${options.device}` : ''}.json`, results)}`);
