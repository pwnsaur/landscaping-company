import { media, tokens, z } from '@/design-system';
import { isIos } from '@/utils/isIos';

const { duration, easing } = tokens.motion;
/** As with `glide` and `root` in GlobalStyles, so it looks the same in every browser. */
const GLIDE = { duration: Number.parseFloat(duration.morph), easing: easing.emphasized };
const FADE = { duration: Number.parseFloat(duration.slow), easing: easing.standard };

/**
 * On iPhones the browser shows its pictures of a page change only down to the address bar, and the
 * strip behind the bar turns solid meanwhile. So there the cards move themselves. Only on phones,
 * where all of them have the same shape and one that glides just has to grow or shrink a little.
 */
export const glidesByItself = () => isIos() && window.matchMedia(media.query.down('md')).matches;

type Look = { box: DOMRect; opacity: number };

const lookAt = (element: HTMLElement): Look => ({
  box: element.getBoundingClientRect(),
  opacity: Number.parseFloat(getComputedStyle(element).opacity),
});

const isThere = ({ box }: Look) => box.width > 0;
const isInView = (look: Look) => isThere(look) && look.box.bottom > 0 && look.box.top < window.innerHeight;

/** Everything on the page that comes after an element. */
const whatFollows = (element: HTMLElement) => {
  const rest: HTMLElement[] = [];
  for (let at: Element | null = element; at && at !== document.body; at = at.parentElement) {
    for (let next = at.nextElementSibling; next; next = next.nextElementSibling) {
      if (next instanceof HTMLElement) rest.push(next);
    }
  }
  return rest;
};

/** Puts the last choice at rest, if its cards are still on their way. */
let settle = () => {};

/**
 * Shows other cards (`change`) and lets everything go to its new place: cards that stay glide there,
 * the others dissolve where they stood, new ones dawn in theirs, and so does the light behind them.
 * Chosen again on the way, all go on from where they are.
 */
export const glideCards = (scope: HTMLElement, change: () => void) => {
  const cards = [...scope.querySelectorAll<HTMLElement>('[data-category]')];
  const rest = whatFollows(scope);
  const page = scope.closest('main');
  const seen = new Map([...cards, ...rest].map((element) => [element, lookAt(element)]));
  const light = page && { image: getComputedStyle(page).backgroundImage, height: page.offsetHeight };

  settle();
  const undo: (() => void)[] = [];
  const animations: Animation[] = [];
  settle = () => {
    settle = () => {};
    for (const animation of animations) animation.cancel();
    for (const step of undo) step();
  };
  const run = (element: HTMLElement, frames: Keyframe[], timing: KeyframeAnimationOptions) =>
    animations.push(element.animate(frames, timing));

  /** For as long as it takes. */
  const wear = ({ style }: HTMLElement, css: string) => {
    const own = style.cssText;
    style.cssText = `${own} ${css}`;
    undo.push(() => (style.cssText = own));
  };

  change();
  // Holds the light of the last choice behind the cards, and the cards that dissolve in their place.
  if (page) wear(page, 'position: relative; isolation: isolate');
  const now = new Map([...cards, ...rest].map((element) => [element, lookAt(element)]));

  /** Without an end the browser takes what the element is by itself, also while the page is scrolled. */
  const from = (frame: Keyframe): Keyframe[] => [{ ...frame, offset: 0 }];

  const goHome = (element: HTMLElement, before: Look, after: Look) => {
    const scale = before.box.width / after.box.width;
    wear(element, 'transform-origin: 0 0');
    run(
      element,
      from({
        translate: `${before.box.left - after.box.left}px ${before.box.top - after.box.top}px`,
        scale,
        opacity: before.opacity,
      }),
      GLIDE
    );
  };

  /** Stays where it stood, on top of the page that has already closed up behind it. */
  const dissolve = (element: HTMLElement, { box, opacity }: Look) => {
    wear(
      element,
      `display: block; position: absolute; top: 0; left: 0; width: ${box.width}px; animation: none; pointer-events: none`
    );
    const { left, top } = element.getBoundingClientRect();
    element.style.translate = `${box.left - left}px ${box.top - top}px`;
    run(element, [{ opacity }, { opacity: 0 }], { ...GLIDE, fill: 'forwards' });
  };

  for (const card of cards) {
    const before = seen.get(card)!;
    const after = now.get(card)!;
    if (isThere(before) && isThere(after)) goHome(card, before, after);
    else if (isThere(after)) run(card, from({ opacity: 0 }), GLIDE);
    else if (isInView(before)) dissolve(card, before);
  }

  for (const element of rest) {
    const before = seen.get(element)!;
    const after = now.get(element)!;
    const away = before.box.top - after.box.top;
    if (!away || !isThere(after)) continue;
    if (isInView(before) && isInView(after)) goHome(element, before, after);
    else if (isInView(after)) run(element, from({ opacity: 0 }), FADE);
    else if (isInView(before)) {
      const translate = `0px ${away}px`;
      run(element, [{ translate, opacity: before.opacity }, { translate, opacity: 0 }], FADE);
    }
  }

  if (page && light && light.height !== page.offsetHeight) {
    const last = document.createElement('div');
    last.style.cssText = `position: absolute; inset: 0 0 auto; z-index: ${z.behind}; height: ${Math.min(light.height, page.offsetHeight)}px; background: ${light.image} 0 0 / 100% ${light.height}px no-repeat; pointer-events: none`;
    page.append(last);
    undo.push(() => last.remove());
    run(last, [{ opacity: 1 }, { opacity: 0 }], { ...FADE, fill: 'forwards' });
  }

  // Cancelled ones were settled by the next choice.
  void Promise.all(animations.map(({ finished }) => finished)).then(settle, () => undefined);
};
