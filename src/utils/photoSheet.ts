/**
 * A photo on its way between two pages, on a sheet above them (`openSheet`): where the browser has no
 * pictures of its own to move, or shows them only down to the address bar. `photoTravel` says when.
 */
import { openSheet, tokens } from '@/design-system';

import { isInView, type Place, placeOf, poseOnScreen, px, ratioOf, type Rect, wayBetween } from './photoPlace';

const TRAVEL_MS = parseFloat(tokens.motion.duration.portal);
const { glide, sway, standard } = tokens.motion.easing;
/** Behind the top bar, above everything else on the page. */
const ABOVE_PAGE = `calc(${tokens.z.nav} - 1)`;

/** Where a photo set off from. */
export type Start = {
  box: HTMLElement;
  place: Place;
  image: HTMLImageElement;
  /** How thick the mist over it was. */
  mist: number;
  /** The end of the page, if it was on the screen as well. It is no part of the page that changes. */
  footer?: { element: HTMLElement; top: number };
  /** What styled-components put beside the page, and React takes away with it. */
  styles: Element[];
};

const MOVES_ON = ['wheel', 'touchmove'] as const;

/** Clears up once: when the photo has landed, or as soon as the visitor moves on. Nothing stays in the way. */
const clearsOnce = (clear: () => void) => {
  const once = () => {
    for (const move of MOVES_ON) window.removeEventListener(move, once);
    clear();
    clear = () => {};
  };
  for (const move of MOVES_ON) window.addEventListener(move, once, { passive: true });
  return once;
};

const layer = (style: string, parent: HTMLElement) => {
  const element = parent.appendChild(document.createElement('div'));
  element.style.cssText = `position: absolute; inset: 0; ${style}`;
  return element;
};

const PICTURE = 'position: absolute; inset: 0; width: 100%; height: 100%; max-width: none';

/** Lays the photo on the sheet, exactly where it was on the page that is left. */
const layPhoto = (screen: HTMLElement, { place, image }: Start) => {
  const size: Rect = { left: 0, top: 0, width: place.photo.width, height: place.photo.height };
  // Above the page that is left. Its cut-out may reach past its edges, and so past those of the screen.
  const frame = layer('z-index: 2', screen);
  const photo = layer(`inset: 0 auto auto 0; transform-origin: 0 0; width: ${px(size.width)}; height: ${px(size.height)}`, frame);
  const picture = new Image();
  picture.decoding = 'sync';
  picture.src = image.currentSrc;
  picture.style.cssText = PICTURE;
  photo.append(picture);

  const from = poseOnScreen(place, size);
  frame.style.clipPath = from.frame;
  photo.style.transform = from.photo;

  return {
    frame,
    photo,
    picture,
    travelTo: (to: Place) => {
      const end = poseOnScreen(to, size);
      const timing = { duration: TRAVEL_MS, easing: glide, fill: 'forwards' } as const;
      photo.animate({ transform: [from.photo, end.photo] }, timing);
      return frame.animate({ clipPath: [from.frame, end.frame] }, timing).finished;
    },
  };
};

/** From here on the photo moves so little that it can be exchanged for the one in its place. */
const NEARLY_THERE = 0.8;

/** Back: the page stands there as it was left, and the photo travels home above it. */
export const bringHome = (start: Start, box: HTMLElement) => {
  const { screen, remove } = openSheet(ABOVE_PAGE);
  const veil = layer(`inset-block: calc(-1 * var(--beyond-screen)); background: ${tokens.color.bg.canvas}`, screen);
  const { frame, travelTo } = layPhoto(screen, start);

  let setsOff = 0;
  const resting: Animation[] = [];
  const clear = clearsOnce(() => {
    // The visitor may move on before the photo has set off.
    window.cancelAnimationFrame(setsOff);
    remove();
    for (const animation of resting) animation.cancel();
  });

  const settle = () => {
    const to = placeOf(box, ratioOf(start.image));
    const isSeen = to && isInView(to);
    veil.animate({ opacity: [1, 0] }, { duration: TRAVEL_MS / 2, easing: sway, fill: 'forwards' });
    if (isSeen) {
      void travelTo(to).catch(() => undefined);
      // Its own place stays empty until it is nearly there.
      resting.push(box.animate({ opacity: [0, 0, 1, 1], offset: [0, NEARLY_THERE, NEARLY_THERE, 1] }, { duration: TRAVEL_MS }));
    }
    const fade = isSeen ? { opacity: [1, 1, 0], offset: [0, NEARLY_THERE, 1] } : { opacity: [1, 0] };
    frame.animate(fade, { duration: isSeen ? TRAVEL_MS : TRAVEL_MS / 2, fill: 'forwards' }).finished.then(clear, clear);
  };
  // The place on the page is settled in the first frame (`pageReturn`).
  setsOff = window.requestAnimationFrame(() => {
    setsOff = window.requestAnimationFrame(settle);
  });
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
const layPage = (screen: HTMLElement, { box, place, footer, styles }: Start) => {
  let page: HTMLElement = box;
  while (page.parentElement) page = page.parentElement;

  const light = layer('inset-block: calc(-1 * var(--beyond-screen)); overflow: clip', screen);
  light.inert = true;
  const sheet = layer(`background: ${tokens.color.bg.canvas}; will-change: transform`, light);
  page.removeAttribute('id');
  page.style.cssText += ' position: absolute; top: 0; left: 0; width: 100%';
  for (const image of page.querySelectorAll('img')) image.decoding = 'sync';
  sheet.append(...styles.filter((style) => !style.isConnected), page);

  // Whatever arrived when the page was opened has long done so.
  for (const animation of page.getAnimations?.({ subtree: true }) ?? []) {
    const isEndless = animation.effect?.getComputedTiming().endTime === Infinity;
    if (animation.timeline === document.timeline && !isEndless) animation.finish();
  }
  // Twice: things that dawn while they come up the screen stand a little lower until they are in place.
  for (let turn = 0; turn < 2; turn++) {
    page.style.top = px(parseFloat(page.style.top) + place.box.top - box.getBoundingClientRect().top);
  }
  for (const canvas of page.querySelectorAll('canvas')) {
    if (!isOnScreen(canvas)) continue;
    const copy = canvas.cloneNode() as HTMLCanvasElement;
    redraw(canvas, copy);
    canvas.replaceWith(copy);
  }
  // The top bar is on the new page already.
  page.querySelector('header')?.style.setProperty('visibility', 'hidden');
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
const layPictures = ({ photo, picture }: ReturnType<typeof layPhoto>, { place, image, mist }: Start, box: HTMLElement) => {
  const own = box.querySelector('img')!.cloneNode() as HTMLImageElement;
  own.removeAttribute('class');
  own.decoding = 'sync';
  own.style.cssText = `${PICTURE}; background: url("${image.currentSrc}") 0 0 / 100% 100%`;
  photo.prepend(own);

  const last = layer('', photo);
  last.dataset.portalPart = 'photo';
  last.append(picture);
  const veil = image.nextElementSibling;
  if (!mist || !(veil instanceof HTMLElement)) return;
  const at = layer(
    `inset: auto; left: ${px(place.box.left - place.photo.left)}; top: ${px(place.box.top - place.photo.top)}; width: ${px(place.box.width)}; height: ${px(place.box.height)}`,
    last
  );
  const copy = veil.cloneNode() as HTMLElement;
  copy.style.opacity = `${mist}`;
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

/**
 * A link was pressed: the same picture that view transitions give (the rules in `GlobalStyles` serve
 * both), made of the pages themselves. Without a `box` that is in view the page just dissolves.
 */
export const openOnSheet = (start: Start, box?: HTMLElement) => {
  // Nothing to show: the page is still there.
  if (start.box.isConnected) return;
  const { screen, remove } = openSheet(ABOVE_PAGE);
  const { light, sheet } = layPage(screen, start);
  const ratio = ratioOf(start.image);
  const to = box && placeOf(box, ratio);

  if (!to || !isInView(to)) {
    const fade = light.animate({ opacity: [1, 0] }, { duration: parseFloat(tokens.motion.duration.slow), easing: standard, fill: 'forwards' });
    fade.finished.then(remove, remove);
    return;
  }

  const laid = layPhoto(screen, start);
  layPictures(laid, start, box);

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
