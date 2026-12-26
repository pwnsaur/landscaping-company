/**
 * The way into a project on an iPhone: the same picture that view transitions give (the rules in
 * `GlobalStyles` serve both), made of the pages themselves, so that it goes on behind the address bar.
 * `photoTravel` calls it, and only iPhones load it (`iosPart`).
 */
import { openSheet, tokens } from '@/design-system';

import { isInView, placeOf, px, ratioOf, wayBetween } from './photoPlace';
import { ABOVE_PAGE, clearsOnce, layer, layPhoto, PICTURE, type Start } from './photoSheet';

const TRAVEL_MS = parseFloat(tokens.motion.duration.portal);

/** The mist over a photo, and how thick it was. */
type Veil = { element: HTMLElement; opacity: number };

/** What has to be known about a page before it is taken away. */
type Seen = {
  /** The end of the page, if it was on the screen as well. It is no part of the page that changes. */
  footer?: { element: HTMLElement; top: number };
  /** What styled-components put beside the page, and React takes away with it. */
  styles: Element[];
  veils: Map<HTMLElement, Veil>;
  /** How everything looked that moves with the scroll, as styles that keep it so. */
  still: Map<ElementCSSInlineStyle, string>;
};
let seen: Seen | undefined;

const NOT_STYLES = ['offset', 'computedOffset', 'easing', 'composite'];
const cssName = (name: string) => (name.startsWith('--') ? name : name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`));

/**
 * Taken out and put on the sheet, whatever moves with the scroll begins anew, and Safari only finds its
 * place some frames later: until then a card that stands low on the screen would be gone.
 */
const stillOf = (page: Element) => {
  const still: Seen['still'] = new Map();
  for (const { timeline, effect } of page.getAnimations?.({ subtree: true }) ?? []) {
    if (timeline === document.timeline || !(effect instanceof KeyframeEffect) || effect.pseudoElement) continue;
    const element = effect.target as (Element & ElementCSSInlineStyle) | null;
    if (!element) continue;
    const look = getComputedStyle(element);
    const names = new Set(effect.getKeyframes().flatMap((frame) => Object.keys(frame)));
    const values = [...names].filter((name) => !NOT_STYLES.includes(name)).map(cssName);
    const own = values.map((name) => ` ${name}: ${look.getPropertyValue(name)};`).join('');
    still.set(element, `${still.get(element) ?? ' animation: none;'}${own}`);
  }
  return still;
};

/** Remembers the page as it is now, with the photos on it that may set off. */
export const seePage = (starts: Iterable<Start>) => {
  const element = document.querySelector('footer');
  const top = element?.getBoundingClientRect().top ?? Infinity;
  const veils: Seen['veils'] = new Map();
  for (const { box, image } of starts) {
    const veil = image.nextElementSibling;
    if (veil instanceof HTMLElement) veils.set(box, { element: veil, opacity: parseFloat(getComputedStyle(veil).opacity) });
  }
  const page = document.querySelector('main');
  seen = {
    footer: element && top < window.innerHeight ? { element, top } : undefined,
    styles: [...document.querySelectorAll(':has(> main) > style')],
    veils,
    still: page ? stillOf(page) : new Map(),
  };
};

/** A drawing is emptied when its page is left (`openStage`) and a copy of its canvas starts out empty. */
const redraw = (from: HTMLCanvasElement, onto: HTMLCanvasElement) => {
  onto.width = from.width;
  onto.height = from.height;
  if (from.width && from.height) onto.getContext('2d')?.drawImage(from, 0, 0);
};

const isOnScreen = (element: Element) => {
  const { top, bottom, width } = element.getBoundingClientRect();
  return width > 0 && bottom > 0 && top < window.innerHeight * 1.2;
};

/**
 * Puts the page that was left on the sheet, as it was: React has only taken it out of the document.
 * It stands where it stood when the photo is where it was. Two layers: the light that dissolves it
 * changes in every frame, and Safari would draw the whole page anew each time if it were on the same one.
 */
const layPage = (screen: HTMLElement, { box, place }: Start, { footer, styles, still }: Seen) => {
  let page: HTMLElement = box;
  while (page.parentElement) page = page.parentElement;

  const light = layer('inset-block: calc(-1 * var(--beyond-screen)); overflow: clip', screen);
  light.inert = true;
  const sheet = layer(`background: ${tokens.color.bg.canvas}; will-change: transform`, light);
  page.removeAttribute('id');
  page.style.cssText += ' position: absolute; top: 0; left: 0; width: 100%';
  for (const [element, look] of still) element.style.cssText += look;
  for (const image of page.querySelectorAll('img')) image.decoding = 'sync';
  sheet.append(...styles.filter((style) => !style.isConnected), page);

  // Whatever arrived when the page was opened has long done so.
  for (const animation of page.getAnimations?.({ subtree: true }) ?? []) {
    const isEndless = animation.effect?.getComputedTiming().endTime === Infinity;
    if (animation.timeline === document.timeline && !isEndless) animation.finish();
  }
  page.style.top = px(place.box.top - box.getBoundingClientRect().top);
  for (const canvas of page.querySelectorAll('canvas')) {
    if (!isOnScreen(canvas)) continue;
    const copy = canvas.cloneNode() as HTMLCanvasElement;
    redraw(canvas, copy);
    canvas.replaceWith(copy);
  }
  // The top bar, if it was taken out as well: it is on the new page already. A page has a `header` of its own.
  const bar = [...page.querySelectorAll('header')].find((header) => !header.closest('main'));
  bar?.style.setProperty('visibility', 'hidden');
  box.style.visibility = 'hidden';

  if (footer && !page.contains(footer.element)) {
    const copy = footer.element.cloneNode(true) as HTMLElement;
    copy.style.cssText = `position: absolute; left: 0; width: 100%; top: calc(${px(footer.top)} + var(--beyond-screen))`;
    sheet.append(copy);
    const canvases = copy.querySelectorAll('canvas');
    footer.element.querySelectorAll('canvas').forEach((canvas, index) => redraw(canvas, canvases[index]!));
  }

  return { light, sheet };
};

/** The two pictures of the photo: the new page's own file, as soon as it is there, and the old one with its mist on top. */
const layPictures = ({ photo, picture }: ReturnType<typeof layPhoto>, { place, image }: Start, veil: Veil | undefined, box: HTMLElement) => {
  const own = box.querySelector('img')!.cloneNode() as HTMLImageElement;
  own.removeAttribute('class');
  own.decoding = 'sync';
  own.style.cssText = `${PICTURE}; background: url("${image.currentSrc}") 0 0 / 100% 100%`;
  photo.prepend(own);

  const last = layer('', photo);
  last.dataset.portalPart = 'photo';
  last.append(picture);
  if (!veil?.opacity) return;
  const at = layer(
    `inset: auto; left: ${px(place.box.left - place.photo.left)}; top: ${px(place.box.top - place.photo.top)}; width: ${px(place.box.width)}; height: ${px(place.box.height)}`,
    last
  );
  const copy = veil.element.cloneNode() as HTMLElement;
  copy.style.opacity = `${veil.opacity}`;
  at.append(copy);
};

/** From a point on the screen to its farthest corner. */
const reachFrom = (point: string) => {
  const [x = 0, y = 0] = point.split(' ').map(parseFloat);
  return Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
};

/** Moves the values for a place on the screen to an element that begins somewhere else. */
const measuredFrom = (element: HTMLElement, name: '--portal-from' | '--portal-to', value: string) => {
  const { left, top } = element.getBoundingClientRect();
  const [x = 0, y = 0] = value.split(' ').map(parseFloat);
  element.style.setProperty(name, `${px(x - left)} ${px(y - top)}`);
};

/** Opens the next page. If `box` is not in view there, the page that was left just dissolves. */
const open = (start: Start, box: HTMLElement, last: Seen) => {
  // Nothing to show: the page is still there.
  if (start.box.isConnected) return;
  const { screen, remove } = openSheet(ABOVE_PAGE);
  const { light, sheet } = layPage(screen, start, last);
  const ratio = ratioOf(start.image);
  const to = placeOf(box, ratio);

  if (!to || !isInView(to)) {
    const fade = light.animate({ opacity: [1, 0] }, { duration: parseFloat(tokens.motion.duration.slow), easing: tokens.motion.easing.standard, fill: 'forwards' });
    fade.finished.then(remove, remove);
    return;
  }

  // The photo itself, not a copy: that would have to be loaded first, if only for a moment.
  start.image.removeAttribute('class');
  const laid = layPhoto(screen, start, start.image);
  layPictures(laid, start, last.veils.get(start.box), box);

  const next = document.querySelector('main')!;
  const way = wayBetween(start.place, to);
  const names = ['--portal-to', '--portal-x', '--portal-y'] as const;
  for (const name of names) next.style.setProperty(name, way[name]);
  measuredFrom(light, '--portal-from', way['--portal-from']);
  // Light spreads over the screen, and the sheet is larger than that.
  light.style.setProperty('--portal-reach', px(reachFrom(way['--portal-from'])));
  measuredFrom(next, '--portal-to', way['--portal-to']);
  light.dataset.portalPart = 'light';
  sheet.dataset.portalPart = 'last';
  next.dataset.portalPart = 'next';
  // Its own place stays empty until the photo has landed.
  const resting = box.animate({ opacity: [0, 0] }, { duration: TRAVEL_MS, fill: 'forwards' });

  const clear = clearsOnce(() => {
    remove();
    resting.cancel();
    delete next.dataset.portalPart;
    for (const name of names) next.style.removeProperty(name);
  });
  laid.travelTo(to).then(clear, clear);
};

let ways: { start: Start; box: HTMLElement }[] = [];

/**
 * A photo of the page that was left is on the new one as well. Several may be: the first that can be
 * seen on both is the one to follow.
 */
export const openPages = (start: Start, box: HTMLElement) => {
  ways.push({ start, box });
  if (ways.length > 1) return;
  // After Next.js has scrolled the new page to its place.
  queueMicrotask(() => {
    const last = seen;
    const way =
      ways.find(({ start: { image }, box: to }) => {
        const place = placeOf(to, ratioOf(image));
        return place && isInView(place);
      }) ?? ways[0]!;
    ways = [];
    seen = undefined;
    if (last) open(way.start, way.box, last);
  });
};
