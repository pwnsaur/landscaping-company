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

import { DESKTOP, launch, PHONE, walkDown } from './browser.mjs';
import { BASE, kinds, save } from './pages.mjs';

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

/** Text and placeholders that can be seen, with their colour and the box they stand in (page coordinates). */
const collect = () => {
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
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect();
    if (box.width < 4 || box.height < 4) continue;
    const style = getComputedStyle(element);
    let opacity = 1;
    for (let up = element; up && up !== document.documentElement; up = up.parentElement) opacity *= +getComputedStyle(up).opacity;
    const [r, g, b, a] = parse(style.color);
    found.push({
      text: element.textContent.trim().replace(/\s+/g, ' ').slice(0, 60),
      tag: element.tagName.toLowerCase(),
      colour: [r, g, b, a * opacity],
      size: parseFloat(style.fontSize),
      weight: +style.fontWeight,
      box: { x: box.x + scrollX, y: box.y + scrollY, width: box.width, height: box.height },
    });
  }
  for (const field of document.querySelectorAll('input[placeholder], textarea[placeholder]')) {
    if (field.value || !isSeen(field)) continue;
    const style = getComputedStyle(field);
    const [r, g, b, a] = parse(getComputedStyle(field, '::placeholder').color);
    const box = field.getBoundingClientRect();
    found.push({
      text: `placeholder: ${field.placeholder}`,
      tag: field.tagName.toLowerCase(),
      colour: [r, g, b, a],
      size: parseFloat(style.fontSize),
      weight: +style.fontWeight,
      // Where the words are: the padded start of the field, one line high.
      box: { x: box.x + scrollX + parseFloat(style.paddingLeft), y: box.y + scrollY + parseFloat(style.paddingTop), width: Math.min(box.width * 0.5, 160), height: parseFloat(style.lineHeight) || 24 },
    });
  }
  return found;
};

const HIDE = '*,*::before,*::after,::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;transition:none!important}';

const measure = async (page) => {
  const texts = await page.evaluate(collect);
  await page.addStyleTag({ content: HIDE });
  await page.waitForTimeout(300);

  const { width, height } = page.viewportSize();
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const TOP = 96;
  const results = [];

  for (let top = 0; top < total; top += Math.round((height - TOP) * 0.7)) {
    const mine = texts.filter((item) => !item.done && item.box.y >= top + (top ? TOP : 0) && item.box.y + item.box.height <= top + height);
    if (!mine.length) continue;
    await page.evaluate((y) => window.scrollTo(0, y), top);
    await page.waitForTimeout(250);
    const at = await page.evaluate(() => scrollY);
    const { data, info } = await sharp(await page.screenshot()).raw().toBuffer({ resolveWithObject: true });
    const scale = info.width / width;

    for (const item of mine) {
      item.done = true;
      const [x0, y0] = [Math.max(0, Math.floor(item.box.x * scale)), Math.max(0, Math.floor((item.box.y - at) * scale))];
      const [x1, y1] = [Math.min(info.width, Math.ceil((item.box.x + item.box.width) * scale)), Math.min(info.height, Math.ceil((item.box.y + item.box.height - at) * scale))];
      const ratios = [];
      const stepX = Math.max(1, Math.floor((x1 - x0) / 40));
      const stepY = Math.max(1, Math.floor((y1 - y0) / 12));
      for (let y = y0; y < y1; y += stepY) {
        for (let x = x0; x < x1; x += stepX) {
          const at = (y * info.width + x) * info.channels;
          const behind = [data[at], data[at + 1], data[at + 2]];
          const [r, g, b, alpha] = item.colour;
          const shown = [r, g, b].map((channel, index) => channel * alpha + behind[index] * (1 - alpha));
          ratios.push(ratio(shown, behind));
        }
      }
      if (!ratios.length) continue;
      ratios.sort((a, b) => a - b);
      const needed = item.size >= 24 || (item.size >= 18.66 && item.weight >= 700) ? 3 : 4.5;
      const tenth = ratios[Math.floor(ratios.length * 0.1)];
      results.push({ text: item.text, tag: item.tag, size: Math.round(item.size), needed, worst: +ratios[0].toFixed(2), tenth: +tenth.toFixed(2), middle: +ratios[Math.floor(ratios.length / 2)].toFixed(2), y: Math.round(item.box.y) });
    }
  }
  return results;
};

const browser = await launch();
const report = [];

for (const [device, settings] of [['phone', { ...PHONE, deviceScaleFactor: 1 }], ['desktop', DESKTOP]]) {
  for (const { kind, path } of await kinds()) {
    const context = await browser.newContext({ ...settings, reducedMotion: withMotion ? 'no-preference' : 'reduce' });
    const page = await context.newPage();
    await page.goto(BASE + path, { waitUntil: 'load' });
    await walkDown(page, withMotion ? 400 : 120);
    if (withMotion) await page.waitForTimeout(1500);
    const texts = await measure(page);
    report.push({ kind, device, path, measured: texts.length, fails: texts.filter((item) => item.tenth < item.needed), touches: texts.filter((item) => item.tenth >= item.needed && item.worst < item.needed) });
    await context.close();
  }
}

await browser.close();
save(withMotion ? 'contrast-motion.json' : 'contrast.json', report);

for (const { kind, device, measured, fails, touches } of report) {
  console.log(`\n${kind} on a ${device}: ${measured} texts, ${fails.length} fail, ${touches.length} touch`);
  for (const item of fails) console.log(`  FAIL ${item.tenth} (worst ${item.worst}, middle ${item.middle}, needs ${item.needed})  ${item.size}px <${item.tag}> "${item.text}"  y=${item.y}`);
  for (const item of touches.slice(0, 6)) console.log(`  touch ${item.worst} (tenth ${item.tenth})  ${item.size}px <${item.tag}> "${item.text}"  y=${item.y}`);
}
