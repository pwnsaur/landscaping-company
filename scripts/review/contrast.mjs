/**
 * Contrast of every piece of text against what is really behind it, measured from pixels. axe-core
 * gives up where the background is a gradient, a drawing or a photo, which on this site is most
 * places. Each page is photographed with its text made invisible; the text's own colour is then
 * compared with the pixels of the box it stands in.
 *
 * Reports text whose contrast is under WCAG AA (4.5, or 3 for large text) in a tenth of its box
 * or more ("fails"), and text that only touches something too close in a few pixels ("touches").
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/contrast.mjs [--motion]
 */
import sharp from 'sharp';

import { DESKTOP, inTurns, launch, PHONE, walkDown } from './browser.mjs';
import { openHurried } from './hurry.mjs';
import { kinds, save } from './pages.mjs';

const withMotion = process.argv.includes('--motion');

const luminance = ([r, g, b]) => {
  const linear = (value) => {
    const channel = value / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};
const ratio = (a, b) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

/**
 * Text and placeholders that stand on the screen right now, fully shown, with their colour and the
 * box they stand in. Asked again at every step down the page: what appears while scrolling is only
 * there once it has come up, and fades again when the page goes back to the top. Each is given once.
 */
const collect = ({ clearTop, leavesAbove }) => {
  // Through a canvas: computed colours come in many notations (`rgb()`, `color(srgb …)` from color-mix).
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1;
  const pen = canvas.getContext('2d', { willReadFrequently: true });
  const parse = (colour) => {
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = '#000';
    pen.fillStyle = colour;
    pen.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
    // Canvas pixels are premultiplied on the way in: undo it for see-through colours.
    return a === 0 ? [0, 0, 0, 0] : [r, g, b, a / 255];
  };
  const isSeen = (element) => {
    for (let node = element; node && node !== document.documentElement; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (style.clipPath === 'inset(50%)' || (style.position === 'absolute' && style.clip !== 'auto' && node.offsetWidth <= 2)) return false;
    }
    return true;
  };
  const found = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const seen = new Set();
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    if (!node.data.trim() || !element || seen.has(element) || ['SCRIPT', 'STYLE', 'NOSCRIPT', 'TITLE'].includes(element.tagName)) continue;
    seen.add(element);
    if (!isSeen(element)) continue;
    if (element.dataset.contrastDone) continue;
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect();
    if (box.width < 4 || box.height < 4) continue;
    if (box.top < clearTop || box.bottom > innerHeight) continue;
    const style = getComputedStyle(element);
    let opacity = 1;
    for (let up = element; up && up !== document.documentElement; up = up.parentElement) opacity *= +getComputedStyle(up).opacity;
    // Still on its way in: it is measured a step later, when it stands higher. Unless this is the
    // last step that shows it: then it is see-through on purpose, and is measured as it is.
    if (opacity < 0.95 && box.top >= leavesAbove) continue;
    element.dataset.contrastDone = '1';
    const [r, g, b, a] = parse(style.color);
    found.push({
      text: element.textContent.trim().replace(/\s+/g, ' ').slice(0, 60),
      tag: element.tagName.toLowerCase(),
      colour: [r, g, b, a * opacity],
      size: parseFloat(style.fontSize),
      weight: +style.fontWeight,
      box: { x: box.x, y: box.y, width: box.width, height: box.height },
      at: Math.round(box.y + scrollY),
    });
  }
  for (const field of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (field.value || field.dataset.contrastDone || !isSeen(field)) continue;
    const style = getComputedStyle(field);
    const [r, g, b, a] = parse(getComputedStyle(field, '::placeholder').color);
    const box = field.getBoundingClientRect();
    if (box.top < clearTop || box.bottom > innerHeight) continue;
    field.dataset.contrastDone = '1';
    found.push({
      text: `placeholder: ${field.placeholder}`,
      tag: field.tagName.toLowerCase(),
      colour: [r, g, b, a],
      size: parseFloat(style.fontSize),
      weight: +style.fontWeight,
      // Where the words are: the padded start of the field, one line high.
      box: { x: box.x + parseFloat(style.paddingLeft), y: box.y + parseFloat(style.paddingTop), width: Math.min(box.width * 0.5, 160), height: parseFloat(style.lineHeight) || 24 },
      at: Math.round(box.y + scrollY),
    });
  }
  return found;
};

const HIDE = '*,*::before,*::after,::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}';

const measure = async ({ page, pause }, ms) => {
  // The rule that hides the words is in the page all the time and switched on only for the picture.
  await page.evaluate((css) => {
    const style = document.createElement('style');
    style.id = 'contrast-hide';
    style.media = 'not all';
    style.textContent = css;
    document.head.append(style);
  }, HIDE);
  const hide = (isOn) => page.evaluate((on) => (document.getElementById('contrast-hide').media = on ? 'all' : 'not all'), isOn);

  const { width, height } = page.viewportSize();
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  /** Below the bar at the top of the page, which may lie over the words. */
  const TOP = 96;
  const results = [];

  const step = Math.round((height - TOP) * 0.5);
  for (let top = 0; top < total; top += step) {
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await pause(ms);
    const isLast = top + step >= total || (await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 1));
    // What stands above this line will be under the bar, or gone, at the next step.
    const mine = await page.evaluate(collect, { clearTop: top ? TOP : 0, leavesAbove: isLast ? height : TOP + step });
    if (!mine.length) continue;
    await hide(true);
    await pause(200);
    const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
    await hide(false);
    const scale = info.width / width;

    for (const item of mine) {
      const [x0, y0] = [Math.max(0, Math.floor(item.box.x * scale)), Math.max(0, Math.floor(item.box.y * scale))];
      const [x1, y1] = [Math.min(info.width, Math.ceil((item.box.x + item.box.width) * scale)), Math.min(info.height, Math.ceil((item.box.y + item.box.height) * scale))];
      const ratios = [];
      const stepX = Math.max(1, Math.floor((x1 - x0) / 40));
      const stepY = Math.max(1, Math.floor((y1 - y0) / 12));
      for (let y = y0; y < y1; y += stepY) {
        for (let x = x0; x < x1; x += stepX) {
          const pixel = (y * info.width + x) * info.channels;
          const behind = [data[pixel], data[pixel + 1], data[pixel + 2]];
          const [r, g, b, alpha] = item.colour;
          const shown = [r, g, b].map((channel, index) => channel * alpha + behind[index] * (1 - alpha));
          ratios.push(ratio(shown, behind));
        }
      }
      if (!ratios.length) continue;
      ratios.sort((a, b) => a - b);
      const needed = item.size >= 24 || (item.size >= 18.66 && item.weight >= 700) ? 3 : 4.5;
      const tenth = ratios[Math.floor(ratios.length * 0.1)];
      results.push({ text: item.text, tag: item.tag, size: Math.round(item.size), needed, worst: +ratios[0].toFixed(2), tenth: +tenth.toFixed(2), middle: +ratios[Math.floor(ratios.length / 2)].toFixed(2), y: item.at });
    }
  }
  return results;
};

const browser = await launch();
const pages = await kinds();

const look = async ({ device, settings, kind, path }) => {
  const opened = await openHurried(browser, { ...settings, reducedMotion: withMotion ? 'no-preference' : 'reduce' }, path);
  // Once down and back, so every photo and drawing is there.
  await walkDown(opened.page, withMotion ? 400 : 120, opened.pause);
  if (withMotion) await opened.pause(1500);
  const texts = await measure(opened, withMotion ? 700 : 250);
  await opened.close();
  return { kind, device, path, measured: texts.length, fails: texts.filter((item) => item.tenth < item.needed), touches: texts.filter((item) => item.tenth >= item.needed && item.worst < item.needed) };
};

const report = await inTurns(
  [['phone', { ...PHONE, deviceScaleFactor: 1 }], ['desktop', DESKTOP]].flatMap(([device, settings]) => pages.map((page) => () => look({ device, settings, ...page })))
);
await browser.close();
save(withMotion ? 'contrast-motion.json' : 'contrast.json', report);

for (const { kind, device, measured, fails, touches } of report) {
  console.log(`\n${kind} on a ${device}: ${measured} texts, ${fails.length} fail, ${touches.length} touch`);
  for (const item of fails) console.log(`  FAIL ${item.tenth} (worst ${item.worst}, middle ${item.middle}, needs ${item.needed})  ${item.size}px <${item.tag}> "${item.text}"  y=${item.y}`);
  for (const item of touches.slice(0, 6)) console.log(`  touch ${item.worst} (tenth ${item.tenth})  ${item.size}px <${item.tag}> "${item.text}"  y=${item.y}`);
}
