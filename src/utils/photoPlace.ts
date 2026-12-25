/** Where a photo is on the screen, and how it gets from one place to another (see `photoTravel`). */

export type Rect = { left: number; top: number; width: number; height: number };
type Sides = { top: number; right: number; bottom: number; left: number };

export type Place = {
  /** The element that carries the photo (`PhotoMorph`). */
  box: Rect;
  /** How much of it is cut off on each side, and how round the corners of the rest are. */
  cut: Sides;
  corner: number;
  /** The whole photo, with what its frame crops away. */
  photo: Rect;
};

/** The whole photo behind an image that fills its frame (`object-fit: cover`). */
export const wholePhoto = ({ left, top, width, height }: Rect, ratio: number): Rect => {
  const full = Math.max(width, height * ratio);
  return {
    left: left + (width - full) / 2,
    top: top + (height - full / ratio) / 2,
    width: full,
    height: full / ratio,
  };
};

/**
 * What an `inset(…)` cuts off, in pixels. A cover that opens while the page scrolls says it in a sum
 * with percentages; `padding` takes the same words, so the browser works them out.
 */
const cutBy = (clipPath: string, width: number): Sides & { corner: number } => {
  const [sides = '', corner = ''] = clipPath.match(/^inset\((.*)\)$/)?.[1]?.split(' round ') ?? [];
  if (!sides) return { top: 0, right: 0, bottom: 0, left: 0, corner: 0 };
  const sheet = document.createElement('div');
  sheet.style.cssText = `position: absolute; visibility: hidden; width: ${width}px`;
  const probe = sheet.appendChild(document.createElement('div'));
  probe.style.padding = sides;
  document.body.append(sheet);
  const { paddingTop, paddingRight, paddingBottom, paddingLeft } = getComputedStyle(probe);
  const [top = 0, right = 0, bottom = 0, left = 0] = [paddingTop, paddingRight, paddingBottom, paddingLeft].map(
    (side) => parseFloat(side) || 0
  );
  sheet.remove();
  return { top, right, bottom, left, corner: parseFloat(corner) || 0 };
};

/** What a photo's frame cuts off: a cover clips itself, a card has round corners. */
export const cropOf = (frame: Element, width: number) => {
  const { clipPath, borderTopLeftRadius } = getComputedStyle(frame);
  const { corner, ...cut } = cutBy(clipPath, width);
  return { cut, corner: corner || parseFloat(borderTopLeftRadius) || 0 };
};

/** Width by height; 0 while nothing of the photo has arrived. */
export const ratioOf = ({ naturalWidth, naturalHeight }: HTMLImageElement) => naturalWidth / (naturalHeight || 1);

/**
 * On a page that has just opened the photo's file may still be on the way: `ratio` is what is known
 * from the page before.
 */
export const placeOf = (box: HTMLElement, ratio?: number): Place | undefined => {
  const image = box.querySelector('img');
  const shape = ratio ?? (image && ratioOf(image));
  if (!image?.parentElement || !shape) return undefined;
  const bounds = box.getBoundingClientRect();

  return {
    box: bounds,
    ...cropOf(image.parentElement, bounds.width),
    photo: wholePhoto(image.getBoundingClientRect(), shape),
  };
};

export const isInView = ({ box }: Place) => box.top + box.height > 0 && box.top < window.innerHeight;

export const px = (value: number) => `${Math.round(value * 100) / 100}px`;

const move = (x: number, y: number, scale: number) =>
  `translate(${px(x)}, ${px(y)}) scale(${Math.round(scale * 1e4) / 1e4})`;

/** What can be seen of the photo, as a cut-out of a box that is somewhere else. */
const cutOut = ({ box, cut, corner }: Place, of: Rect) =>
  `inset(${[
    box.top + cut.top - of.top,
    of.left + of.width - (box.left + box.width - cut.right),
    of.top + of.height - (box.top + box.height - cut.bottom),
    box.left + cut.left - of.left,
  ].map(px).join(' ')} round ${px(corner)})`;

const middleOf = ({ box, cut }: Place) => ({
  x: box.left + (box.width + cut.left - cut.right) / 2,
  y: box.top + (box.height + cut.top - cut.bottom) / 2,
});

/**
 * The way from one place to another, as values for `GlobalStyles`. The browser holds a picture of
 * the photo on each page, cropped differently. Both follow the whole photo behind them, so they lie
 * exactly on top of each other all the way. Everything is measured from the box they arrive in.
 */
export const wayBetween = (from: Place, to: Place) => {
  const grows = to.photo.width / from.photo.width;
  const start = middleOf(from);
  const end = middleOf(to);

  return {
    '--portal-from': `${px(start.x)} ${px(start.y)}`,
    '--portal-to': `${px(end.x)} ${px(end.y)}`,
    '--portal-x': px(end.x - start.x),
    '--portal-y': px(end.y - start.y),
    '--photo-width': px(from.box.width),
    '--photo-height': px(from.box.height),
    '--photo-frame-from': cutOut(from, to.box),
    '--photo-frame-to': cutOut(to, to.box),
    '--photo-old-from': move(from.box.left - to.box.left, from.box.top - to.box.top, 1),
    '--photo-old-to': move(
      to.photo.left + (from.box.left - from.photo.left) * grows - to.box.left,
      to.photo.top + (from.box.top - from.photo.top) * grows - to.box.top,
      grows
    ),
    '--photo-new-from': move(
      from.photo.left + (to.box.left - to.photo.left) / grows - to.box.left,
      from.photo.top + (to.box.top - to.photo.top) / grows - to.box.top,
      1 / grows
    ),
  };
};

/** The photo in one place, as styles for a sheet over the whole screen with the whole photo in it. */
export const poseOnScreen = (place: Place, size: Rect) => ({
  frame: cutOut(place, { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }),
  photo: move(place.photo.left, place.photo.top, place.photo.width / size.width),
});
