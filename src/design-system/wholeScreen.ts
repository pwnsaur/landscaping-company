import { HELD_OVERHANG } from './mixins';

/**
 * How something lies over the whole screen of an iPhone, also behind Safari's address bar. Not with
 * `position: fixed`: Safari cuts that off at the bar and fills the strip behind it with one colour
 * (WebKit: `RenderLayerCompositor::viewportConstrainedSublayers`, `LocalFrameView::fixedContainerEdges`).
 * So it is a part of the page that is held on the screen: a box as long as the page (`body` is its
 * measure), in that one that stays in place while the page scrolls, and in that one as wide as the
 * screen. The rules for the last two are those of `aroundHeld` and `heldInPlace`.
 *
 * What is in it goes on behind the bar and under the clock with
 * `inset-block: calc(-1 * var(--beyond-screen))`, which is 0 in every other browser. It ends where the
 * page ends, and never makes the page longer or wider. Every touch goes through it; what is to be
 * touched says `pointer-events: auto`.
 */
export const alongPage = 'position: absolute; inset: 0; overflow: clip; will-change: opacity; pointer-events: none;';
export const heldOnScreen =
  'position: sticky; top: 0; width: 80%; height: 100vh; height: 100dvh; margin-inline: auto; visibility: hidden;';
export const wideAsScreen = `position: absolute; inset: 0 ${HELD_OVERHANG}; visibility: visible;`;

/** The id of what holds the top bar, the page and the footer (`Layout`). It is as long as the page. */
export const SHELL_ID = 'shell';

/**
 * A sheet over the whole screen for a moment, for scripts. In JSX use `WholeScreen`. `remove` takes it
 * away again. It lies in the shell: from outside it could only cover the top bar, never lie under it.
 */
export const openSheet = (zIndex: string) => {
  const box = (style: string, parent: HTMLElement) => {
    const element = parent.appendChild(document.createElement('div'));
    element.style.cssText = style;
    return element;
  };
  const page = box(`${alongPage} z-index: ${zIndex}`, document.getElementById(SHELL_ID) ?? document.body);
  page.setAttribute('aria-hidden', 'true');

  return { screen: box(wideAsScreen, box(heldOnScreen, page)), remove: () => page.remove() };
};
