/**
 * What a layout problem is. `findProblems` runs inside the page (so it can use nothing from outside
 * itself) and returns `{ kind, where, note, y }` for everything suspicious in view of `root`.
 * A finding is a reason to look at the screenshot, not a verdict.
 */
export const findProblems = ({ root = 'body', isScreen = false } = {}) => {
  const found = [];
  const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
  const scope = document.querySelector(root);
  if (!scope) return [{ kind: 'missing', where: root, note: 'not on the page', y: 0 }];

  const styles = new Map();
  const styleOf = (element) => {
    if (!styles.has(element)) styles.set(element, getComputedStyle(element));
    return styles.get(element);
  };
  /** Without the <style> tags that styled-components puts beside server-rendered elements. */
  const wordsOf = (element) => element.innerText || element.textContent;
  const short = (text) => text.replace(/\s+/g, ' ').trim().slice(0, 48);
  const report = (kind, element, note, box) =>
    found.push({
      kind,
      where: `${element.tagName.toLowerCase()} “${short(wordsOf(element) || element.getAttribute('aria-label') || element.alt || element.src?.split('/').at(-1).slice(-40) || '')}”`,
      note,
      y: Math.round((box ?? element.getBoundingClientRect()).top + window.scrollY),
    });
  const parents = function* (element) {
    for (let up = element; up && up !== document.documentElement; up = up.parentElement) yield up;
  };
  const isInline = (element) => styleOf(element).display === 'inline' || styleOf(element).display === 'contents';

  /** Not on the screen for anybody: invisible, see-through, only for screen readers, folded away. */
  const isHidden = (element) => {
    if (!element.checkVisibility({ visibilityProperty: true })) return true;
    for (const up of parents(element)) {
      const { opacity, clipPath, gridTemplateRows } = styleOf(up);
      if (+opacity < 0.05 || clipPath === 'inset(50%)' || gridTemplateRows === '0px') return true;
      if (up.tagName === 'NEXTJS-PORTAL' || up.tagName === 'NOSCRIPT' || up.hasAttribute('inert')) return true;
    }
    return false;
  };
  const floats = (element) => [...parents(element)].some((up) => ['fixed', 'sticky'].includes(styleOf(up).position));
  const scrollsSideways = (element) =>
    [...parents(element)].some((up) => ['auto', 'scroll'].includes(styleOf(up).overflowX) && up.scrollWidth > up.clientWidth + 1);

  // ---- Sideways scrolling
  const page = document.documentElement;
  if (page.scrollWidth > page.clientWidth + 1) {
    report('sideways', document.body, `${page.scrollWidth - page.clientWidth}px wider than the window`);
  }

  // ---- Text, block by block and line by line
  const blocks = new Map();
  const walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.data.trim() || ['SCRIPT', 'STYLE', 'TEXTAREA', 'OPTION'].includes(node.parentElement.tagName)) continue;
    let block = node.parentElement;
    while (isInline(block)) block = block.parentElement;
    if (!blocks.has(block)) blocks.set(block, []);
    blocks.get(block).push(node);
  }

  const lines = [];
  for (const [block, nodes] of blocks) {
    if (isHidden(block) || nodes.every((node) => isHidden(node.parentElement))) continue;
    const words = [];
    for (const node of nodes) {
      if (isHidden(node.parentElement)) continue;
      for (const { 0: text, index } of node.data.matchAll(/[^\s]+/g)) {
        const range = document.createRange();
        range.setStart(node, index);
        range.setEnd(node, index + text.length);
        const rects = [...range.getClientRects()].filter(({ width }) => width > 0.5);
        if (rects.length) words.push({ text, rects, node, index });
      }
    }
    if (!words.length) continue;

    const own = [];
    for (const { text, rects, node, index } of words) {
      for (const rect of rects) {
        const line = own.find(({ top, bottom }) => Math.min(bottom, rect.bottom) - Math.max(top, rect.top) > 0.5 * Math.min(bottom - top, rect.height));
        if (line) {
          line.left = Math.min(line.left, rect.left);
          line.right = Math.max(line.right, rect.right);
          line.words.push(text);
        } else {
          own.push({ block, left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, words: [text] });
        }
      }
      // A word on two lines: fine after its own hyphen or dash, not otherwise.
      const tops = new Set(rects.map(({ top }) => Math.round(top / 6)));
      if (tops.size > 1 && rects.at(-1).top - rects[0].top > rects[0].height * 0.6) {
        const range = document.createRange();
        let cut = 1;
        for (; cut < text.length; cut++) {
          range.setStart(node, index + cut);
          range.setEnd(node, index + cut + 1);
          if (range.getBoundingClientRect().top - rects[0].top > rects[0].height * 0.6) break;
        }
        if (!/[-–—/@.]$/.test(text.slice(0, cut))) report('split word', block, `${text.slice(0, cut)}|${text.slice(cut)}`, rects[0]);
      }
    }
    own.sort((a, b) => a.top - b.top);
    lines.push(...own);

    const box = block.getBoundingClientRect();
    const style = styleOf(block);
    const inner = { left: box.left + parseFloat(style.paddingLeft), right: box.right - parseFloat(style.paddingRight) };
    const isFree = scrollsSideways(block);
    const isTurned = [...parents(block)].some((up) => !['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(styleOf(up).transform));

    for (const line of own) {
      if (!isFree && (line.left < 10 || line.right > view.width - 10)) {
        report('edge of the screen', block, `${Math.round(Math.min(line.left, view.width - line.right))}px left`, line);
      }
      if (!isFree && !isTurned && box.width > 1 && (line.right > inner.right + 2 || line.left < inner.left - 2)) {
        report('out of its column', block, `by ${Math.round(Math.max(line.right - inner.right, inner.left - line.left))}px`, line);
      }
      if (isScreen && (line.top < 0 || line.bottom > view.height) && ![...parents(block)].some((up) => ['auto', 'scroll'].includes(styleOf(up).overflowY))) {
        report('off the screen', block, `${Math.round(Math.max(-line.top, line.bottom - view.height))}px`, line);
      }
      for (const up of parents(block)) {
        const { overflowX, overflowY } = styleOf(up);
        if (overflowY === 'auto' || overflowY === 'scroll') break; // It can be scrolled to.
        const frame = up.getBoundingClientRect();
        const cutX = ['hidden', 'clip'].includes(overflowX) && (line.right > frame.right + 2 || line.left < frame.left - 2);
        const cutY = ['hidden', 'clip'].includes(overflowY) && (line.bottom > frame.bottom + 4 || line.top < frame.top - 4);
        if ((cutX || cutY) && up !== document.body) {
          report('cut off', block, `“${short(line.words.join(' '))}”`, line);
          break;
        }
      }
    }

    // ---- The shape of a paragraph
    const widest = Math.max(...own.map(({ left, right }) => right - left));
    const last = own.at(-1);
    const isTitle = /^H\d$/.test(block.tagName);
    if (own.length > 1 && last.words.length === 1) {
      const share = (last.right - last.left) / widest;
      if (share < (isTitle ? 0.25 : 0.14)) report('lone word', block, `“${last.words[0]}” on line ${own.length}`, last);
    }
    const letters = words.reduce((sum, { text }) => sum + text.length + 1, 0);
    if (own.length > 3 && letters / own.length < (isTitle ? 7 : 13)) {
      report('cramped', block, `${own.length} lines of ${Math.round(letters / own.length)} letters`);
    }
    if (isTitle && own.length > 4) report('cramped', block, `a title of ${own.length} lines`);
  }

  // ---- Text on text. Letters don't fill the height of their line.
  const solid = lines
    .filter(({ block }) => !floats(block) || root !== 'body')
    .map((line) => ({ ...line, top: line.top + (line.bottom - line.top) * 0.2, bottom: line.bottom - (line.bottom - line.top) * 0.2 }))
    .sort((a, b) => a.top - b.top);
  solid.forEach((line, index) => {
    for (let next = index + 1; next < solid.length && solid[next].top < line.bottom; next++) {
      const other = solid[next];
      if (Math.min(line.right, other.right) - Math.max(line.left, other.left) > 2 && line.bottom - other.top > 2) {
        report('overlap', line.block, `on “${short(wordsOf(other.block))}”`, line);
      }
    }
  });

  // ---- Arrows and icons that lost their words
  const near = (mark, texts) => texts.some(({ top, bottom }) => Math.min(bottom, mark.bottom) - Math.max(top, mark.top) > 0);
  const linesIn = (element) => lines.filter(({ block }) => element.contains(block) || block.contains(element));
  for (const element of scope.querySelectorAll('a, a *, button, button *, h1, h2, h3, p, li, span')) {
    if (element.closest('nextjs-portal') || isHidden(element)) continue;
    if (element.matches('svg')) {
      const words = element.closest('a, button, p, li');
      const texts = words ? linesIn(words) : [];
      const box = element.getBoundingClientRect();
      if (texts.length && box.width < 48 && styleOf(element).position !== 'absolute' && !near(box, texts)) report('icon alone', words, 'svg', box);
      continue;
    }
    for (const side of ['::before', '::after']) {
      const mark = getComputedStyle(element, side);
      if (mark.content === 'none' || mark.position === 'absolute' || (mark.maskImage === 'none' && mark.backgroundImage === 'none')) continue;
      if (isInline(element) && mark.display === 'inline-block') {
        // Each line of an inline element is a box of its own: the one with the mark must have words too.
        const boxes = [...element.getClientRects()].filter(({ width }) => width > 1);
        const box = side === '::after' ? boxes.at(-1) : boxes[0];
        if (box && linesIn(element).length && !near(box, linesIn(element))) report('icon alone', element, side, box);
      } else if (!element.textContent.trim() && parseFloat(mark.width) > 12) {
        // A mark in a place of its own beside a title.
        const words = element.closest('a, button');
        const titles = words ? linesIn(words).filter(({ block }) => /^H\d$/.test(block.tagName)) : [];
        if (titles.length && !near(element.getBoundingClientRect(), titles)) report('icon alone', words, 'handle');
      } else if (styleOf(element).flexWrap === 'wrap') {
        report('icon alone', element, `${side} may wrap`);
      }
    }
  }

  // ---- Photos asked for in a smaller size than they are shown
  const pixels = (size) => {
    const [, amount, unit] = size.match(/^([\d.]+)(vw|rem|px)$/) ?? [];
    return amount * { vw: window.innerWidth / 100, rem: parseFloat(getComputedStyle(page).fontSize), px: 1 }[unit];
  };
  for (const image of scope.querySelectorAll('img[srcset][sizes]')) {
    const box = image.getBoundingClientRect();
    if (!box.width || isHidden(image)) continue;
    const files = image.srcset.split(', ').map((entry) => parseInt(entry.split(' ').at(-1)));
    const ratio = image.dataset.ratio ? +image.dataset.ratio : image.naturalWidth / image.naturalHeight || 1.5;
    const shown = image.offsetWidth ? Math.max(image.offsetWidth, image.offsetHeight * ratio) : box.width;
    for (const density of new Set([1, 2, Math.min(2, window.devicePixelRatio)])) {
      const size = image.sizes
        .split(/,(?![^(]*\))/)
        .map((entry) => entry.trim().match(/^(?:(\(.*\))\s+)?(\S+)$/))
        .find((entry) => entry && (!entry[1] || (!entry[1].includes('resolution') && matchMedia(entry[1]).matches)));
      if (!size) continue;
      const asked = pixels(size[2]) * density;
      const file = files.find((width) => width >= asked) ?? files.at(-1);
      if (file < files.at(-1) && file < shown * density * 0.9) {
        report('soft photo', image, `${file}px file for ${Math.round(shown * density)}px (${density}x)`, box);
      }
    }
  }

  return found;
};
