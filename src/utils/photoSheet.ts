/**
 * A photo on its way between two pages, on a sheet above them (`openSheet`): where the browser has no
 * pictures of its own to move. `photoTravel` says when.
 */
import { openSheet, tokens } from '@/design-system';

import { isInView, type Place, placeOf, poseOnScreen, px, ratioOf, type Rect } from './photoPlace';

export const TRAVEL_MS = parseFloat(tokens.motion.duration.portal);
const { glide, sway } = tokens.motion.easing;
/** Behind the top bar, above everything else on the page. */
export const ABOVE_PAGE = `calc(${tokens.z.nav} - 1)`;

/** Where a photo set off from. */
export type Start = { box: HTMLElement; place: Place; image: HTMLImageElement };

const MOVES_ON = ['wheel', 'touchmove'] as const;

/** Clears up once: when the photo has landed, or as soon as the visitor moves on. Nothing stays in the way. */
export const clearsOnce = (clear: () => void) => {
  const once = () => {
    for (const move of MOVES_ON) window.removeEventListener(move, once);
    clear();
    clear = () => {};
  };
  for (const move of MOVES_ON) window.addEventListener(move, once, { passive: true });
  return once;
};

export const layer = (style: string, parent: HTMLElement) => {
  const element = parent.appendChild(document.createElement('div'));
  element.style.cssText = `position: absolute; inset: 0; ${style}`;
  return element;
};

export const PICTURE = 'position: absolute; inset: 0; width: 100%; height: 100%; max-width: none';

/** The file that is shown already. */
const copyOf = (image: HTMLImageElement) => {
  const copy = new Image();
  copy.decoding = 'sync';
  copy.src = image.currentSrc;
  return copy;
};

/** Lays the photo on the sheet, exactly where it was on the page that is left. */
export const layPhoto = (screen: HTMLElement, { place, image }: Start, picture = copyOf(image)) => {
  const size: Rect = { left: 0, top: 0, width: place.photo.width, height: place.photo.height };
  // Above the page that is left. Its cut-out may reach past its edges, and so past those of the screen.
  const frame = layer('z-index: 2', screen);
  const photo = layer(`inset: 0 auto auto 0; transform-origin: 0 0; width: ${px(size.width)}; height: ${px(size.height)}`, frame);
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
