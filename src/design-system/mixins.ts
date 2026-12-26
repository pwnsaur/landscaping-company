import { css, keyframes } from 'styled-components';

import { type IconName, iconSvg, LEAF_PATH } from './icons';
import { media } from './media';
import { tokens, type TextRole, type TextStyle, type ThemeName } from './tokens';
import { color, layout, motion, radius, space, themeVariables, vars } from './vars';

type CssArgs = Parameters<typeof css>;

const textRole = (role: TextRole) => {
  const style = vars.text[role];
  const { uppercase, balanced } = tokens.text[role] as TextStyle;

  return css`
    font-family: ${style.family};
    font-size: ${style.size};
    line-height: ${style.lineHeight};
    font-weight: ${style.weight};
    letter-spacing: ${style.tracking};
    ${uppercase && 'text-transform: uppercase;'}
    ${balanced && 'text-wrap: balance;'}
  `;
};

/**
 * Typography roles as mixins, for styling elements that aren't `<Text>`
 * (e.g. a button label or a styled link):
 *
 *   const Label = styled.span`${text.label}`;
 */
export const text = Object.fromEntries(
  (Object.keys(tokens.text) as TextRole[]).map((role) => [role, textRole(role)])
) as Record<TextRole, ReturnType<typeof css>>;

/**
 * Re-points colour tokens for everything inside the element:
 *
 *   const Footer = styled.footer`${theme.inverse} background: ${color.gradient.deep};`;
 *
 * Text, links, buttons, borders and focus rings inside then render for a dark
 * surface on their own — no "on dark" props needed.
 */
export const theme = Object.fromEntries(
  Object.entries(themeVariables).map(([name, declarations]) => [
    name,
    css`
      ${declarations}
      color: ${color.text.primary};
    `,
  ])
) as Record<ThemeName, ReturnType<typeof css>>;

/** A link of a few words is hardly 22px high. This lets a finger land a little above or below it; nothing moves. */
export const easyToHit = css`
  padding-block: ${space[2]};
  margin-block: calc(-1 * ${space[2]});
`;

/**
 * How a thing answers the visitor: a pointer that comes over it, and a finger on it. Under a finger
 * the look is there almost at once and leaves in its own time, so a short tap is seen as well and
 * the page doesn't stand still until the next one opens. Never `:hover` by itself: a tap on a phone
 * would leave a control stuck in it.
 *
 *   ${hover`background: ${color.action.ghostHover};`}
 */
export const hover = (...args: CssArgs) => css`
  @media (hover: hover) {
    &:hover:not(:disabled) {
      ${css(...args)}
    }
  }

  &:active:not(:disabled) {
    &,
    &::before,
    &::after {
      transition-duration: ${motion.duration.fast};
    }

    ${css(...args)}
  }
`;

/** Shorthand for a transition on the given properties using motion tokens. */
export const transition = (
  properties: string | string[],
  duration: keyof typeof tokens.motion.duration = 'base',
  easing: keyof typeof tokens.motion.easing = 'standard'
) => css`
  transition: ${[properties]
    .flat()
    .map((property) => `${property} ${motion.duration[duration]} ${motion.easing[easing]}`)
    .join(', ')};
`;

/** Frosted glass: what passes behind is softened but keeps its colour. Use with `color.bg.glass`. `--over` (0 to 1) says how much of it is there. */
export const frosted = css`
  backdrop-filter: blur(calc(var(--over, 1) * 20px)) saturate(calc(1 + var(--over, 1) * 0.3));
`;

/** Only where an animation can follow the scroll, and where motion is wanted. */
const whereScrollMoves = (...styles: Parameters<typeof css>) => css`
  @supports (animation-timeline: view()) {
    ${media.wantsMotion(...styles)}
  }
`;

/**
 * Ties an animation to the scroll instead of to time. `timeline`: `scroll(root)` for the whole page,
 * `view()` for the way of the element itself across the screen, or a named one. CSS only: in browsers
 * without it and with reduced motion the finished state is simply there.
 */
export const followScroll = (animation: ReturnType<typeof keyframes>, timeline: string, range = 'normal') =>
  whereScrollMoves`
    animation: ${animation} linear both;
    animation-timeline: ${timeline};
    animation-range: ${range};
  `;

/**
 * Ties an animation to the way of an element up the screen (`motion.reach`). Forwards on the way
 * down, back on the way up. What it hides has to come up that far on every screen, also at the end of
 * a page.
 */
export const comingUp = (
  animation: ReturnType<typeof keyframes>,
  reach: keyof typeof tokens.motion.reach
) => followScroll(animation, 'view()', `entry ${motion.reach[reach].from} entry ${motion.reach[reach].to}`);

const passBy = keyframes`
  from { translate: 0 -3.5%; }
  to { translate: 0 3.5%; }
`;

/**
 * Gives a photo depth: it drifts a little inside its frame while it crosses the screen, as if
 * seen through a window. For an image inside `MediaFrame`. CSS only; leaves `transform` free.
 */
export const throughWindow = css`
  ${whereScrollMoves`scale: 1.075;`}
  ${followScroll(passBy, 'view()')}
`;

/** For whatever else brings the visitor closer to a photo than a link around it. */
export const mistCleared = css`
  opacity: 0;
`;

const uncover = keyframes`
  from { clip-path: inset(9% 7% round ${radius.lg}); }
  to { clip-path: inset(0 round ${radius.lg}); }
`;

/** Opens a large photo like a shutter while it comes up the screen. For a `MediaFrame`. CSS only. */
export const unveil = comingUp(uncover, 'photo');

/**
 * The air between the visitor and a photo. Photos are sharp and dark beside our drawings, so on
 * the way through the site they lie in a thin mist: a little of the photo's own light, blurred
 * (`--glow`, its tiny preview), under morning cream that is thickest at the top, where the light
 * comes from. Dark corners get milder and fine detail quieter, and it still looks like a photo.
 * It clears when somebody comes closer: under the pointer, under the finger, and on the way into
 * the page behind it (`PhotoMorph`). For a sheet over the image inside a `MediaFrame`. Free: no
 * filter, only something half see-through on top.
 */
export const mist = css`
  position: absolute;
  inset: 0;
  background:
    linear-gradient(
      color-mix(in srgb, ${color.overlay.mist} 42%, transparent),
      color-mix(in srgb, ${color.overlay.mist} 18%, transparent)
    ),
    var(--glow, none) center / cover;
  opacity: 0.27;
  pointer-events: none;
  ${transition('opacity', 'slower', 'out')}

  a:active &,
  a:focus-visible & {
    ${mistCleared}
  }

  ${media.canHover`
    a:hover & {
      ${mistCleared}
    }
  `}
`;

const appear = keyframes`
  from { opacity: 0.2; translate: 0 0.75rem; }
`;

/**
 * Plays once when a page opens: starts faint, not invisible, so words are readable (and counted
 * as painted) from the first frame. Leave it out on a page put back by the Back button
 * (`isReturningVisit`); `Arrival` does that for you.
 *
 * Several that arrive in turn should overlap: each sets off while the one before is still under way,
 * so one soft wave goes through them. Further apart, or with a sudden start, it looks like a stutter.
 */
export const arrive = css`
  @media (prefers-reduced-motion: no-preference) {
    animation: ${appear} ${motion.duration.arrival} ${motion.easing.settle} backwards;
  }
`;

/**
 * A thin clay line under a word that draws itself from the left and leaves to the right.
 * `drawnLine` goes on the element, `drawnLineShown` on its hovered or current state.
 */
export const drawnLine = css`
  background: linear-gradient(${color.accent.default}, ${color.accent.default}) 100% 100% / 0 1px
    no-repeat content-box;
  ${transition(['color', 'background-size'], 'slower', 'out')}
`;

export const drawnLineShown = css`
  background-position: 0 100%;
  background-size: 100% 1px;
`;

const UNDER_WORDS = 'text-decoration-inset: 0 100%';

/**
 * The same line under a title, which may take two lines: close to the words it belongs to, never
 * halfway to the next ones, and open where a letter reaches below it (j, p, ķ). `--drawn` is how much
 * of it is there. Where the browser can't draw its own underline by parts, ours runs behind the letters.
 *
 * A pointer finds it by passing over (`titleLineShown`). A finger can't, so on a phone the line is
 * there by itself: a title with a line opens. Inside `Unfolding` (`components/page`) it draws itself
 * once, when the visitor has come to the title, and stays.
 */
export const titleLine = css`
  ${drawnLine}
  background-position: 100% calc(100% - 0.175em);

  @supports (${UNDER_WORDS}) {
    background: none;
    text-decoration: underline 1px ${color.accent.default};
    text-decoration-inset: calc(100% - var(--drawn)) 0;
    text-underline-offset: 0.14em;
    ${transition(['color', '--drawn'], 'slower', 'out')}
  }

  ${media.noHover`
    --drawn: calc(var(--unfolded, 1) * 100%);
    background-position: 0 calc(100% - 0.175em);
    background-size: var(--drawn) 1px;
    text-decoration-inset: 0 calc(100% - var(--drawn));
    transition-duration: ${motion.duration.growth};
    transition-timing-function: ${motion.easing.settle};
    transition-delay: var(--unfold-after, 0ms);
  `}
`;

export const titleLineShown = css`
  --drawn: 100%;
  background-position: 0 calc(100% - 0.175em);
  background-size: 100% 1px;
  text-decoration-inset: 0 calc(100% - var(--drawn));
`;

/** The current word of a row with a `TravellingLine`: the line rests under it. */
export const lineStop = css`
  ${drawnLineShown}

  @supports (anchor-scope: --line-stop) {
    anchor-name: --line-stop;
    background-size: 0 1px;
  }
`;

/** A photo that opens something gives a little under the finger. For a frame that is, or is in, a link or button. */
export const yielding = css`
  ${transition('scale', 'slow', 'out')}

  a:active &,
  button&:active {
    scale: 0.985;
  }
`;

/**
 * Draws an icon from the set as a CSS mask in the current text colour. For
 * pseudo-elements; in JSX use `<Icon name>`.
 *
 *   &::after { ${icon('arrowRight')} }
 */
export const icon = (name: IconName) => css`
  content: '';
  display: inline-block;
  flex-shrink: 0;
  width: 1.1em;
  height: 1.1em;
  background: currentColor;
  mask: url('data:image/svg+xml,${encodeURIComponent(iconSvg(name, 'black'))}') center / contain
    no-repeat;
`;

const iconImage = (name: IconName, colour: string) =>
  `url('data:image/svg+xml,${encodeURIComponent(iconSvg(name, colour))}')`;

/** A link among other words, as firm as they are: underlined, and it answers like every other link. */
export const wordLink = css`
  /* Between the lines of a sentence there is room for a finger; nothing moves. */
  padding-block: ${space[2]};
  text-decoration: underline;
  text-underline-offset: 0.2em;
  ${transition(['color', 'text-decoration-color'])}

  ${hover`
    color: ${color.text.link};
    text-decoration-color: ${color.accent.default};
  `}
`;

/**
 * Goes with `wordLink` on a link that opens another site: the small arrow that points out. It is a
 * part of the last word, so it can't fall to a line of its own.
 */
export const wordLinkOut = css`
  padding-right: 0.8em;
  /* The empty edge of the icon hangs over, so a full stop stands close to it. */
  background: ${iconImage('arrowOut', tokens.color.text.subtle)} calc(100% + 0.2em) 50% / 0.95em no-repeat;
`;

const ONWARD_SIZE = '2.5rem';

/**
 * The handle: a round plate with an arrow after everything that opens a page (cards, rows, service
 * titles), for its `::after`. A door shows by its handle that it opens and which way; so whatever
 * has this one opens, and nothing else has it. `onwardShown` goes on the same pseudo-element while
 * the link is hovered or pressed: the plate warms up and the arrow takes a small step ahead.
 */
export const onward = css`
  content: '';
  display: inline-block;
  flex-shrink: 0;
  width: ${ONWARD_SIZE};
  height: ${ONWARD_SIZE};
  border-radius: ${radius.pill};
  background: ${iconImage('arrowRight', tokens.color.text.link)} 50% 50% / 1.15rem no-repeat ${color.action.handle};
  ${transition(['background-color', 'background-position'], 'slow', 'out')}
`;

export const onwardShown = css`
  background-color: ${color.action.handleHover};
  background-position: calc(50% + 0.15rem) 50%;
`;

/** What the handle takes at the end of a line of text: itself and the room before it. For `calc()`. */
export const ONWARD_ROOM = `(${ONWARD_SIZE} + ${space[3]})`;

/**
 * The handle right after the last word of a title, for its `::after`. It always stays on the line
 * of that word: to the line it has no width, and the block keeps the room for it with `onwardRoom`.
 */
export const onwardAfterText = css`
  ${onward}
  /* Above and below it gives way too, or it would push the lines of small type apart. */
  margin: -0.5rem calc(-1 * ${ONWARD_ROOM}) -0.5rem ${space[3]};
  /* Its middle at the middle of the small letters, at every size of type. */
  vertical-align: calc(0.28em - ${ONWARD_SIZE} / 2 + 0.5rem);
`;

/** Goes on the block of text that ends with `onwardAfterText`. */
export const onwardRoom = css`
  padding-right: calc(${ONWARD_ROOM});
`;

/** The smallest a title gets for the sake of a long word: a card title no smaller than reading size. */
const smallest = (role: TextRole) =>
  role === 'subheading' ? vars.text.body.size : vars.text.subheading.size;

/**
 * Type of a role that gets smaller where there is too little room for its widest word, so words
 * stay whole. `room` is the width left for the words, in `cqi` of a size container; `--widest-word`
 * comes from `widestWord` (`src/lib/wordWidth.ts`). Only a word too long even for the smallest size
 * breaks.
 */
export const fitWords = (role: TextRole, room: string) => css`
  font-size: clamp(${smallest(role)}, (${room}) / var(--widest-word), ${vars.text[role].size});
  overflow-wrap: anywhere;
`;

/** Truncates text to the given number of lines with an ellipsis. */
export const lineClamp = (lines: number) => css`
  display: -webkit-box;
  overflow: hidden;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: ${lines};
  line-clamp: ${lines};
`;

const unfold = keyframes`
  from { scale: 0; }
`;

/**
 * The Brasika leaf in clay, for a pseudo-element or an empty element. It scales from its stem, the
 * lower right corner. Give it a place.
 */
export const leaf = css`
  content: '';
  width: 1rem;
  height: 1rem;
  background: ${color.accent.default};
  mask: url('data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${LEAF_PATH}"/></svg>`
  )}') center / contain no-repeat;
  transform-origin: 85% 85%;
`;

/**
 * Lets something grow once, when `Unfolding` (`components/page`) says that the visitor has come to
 * it, and stay. `along` is the scale it has before that: a `leaf` grows in both directions.
 */
export const unfoldOnce = (along: 'both' | 'across' = 'both') => css`
  scale: var(--unfolded, 1) ${along === 'across' && '1'};
  ${transition('scale', 'slower', 'out')}
  transition-delay: var(--unfold-after, 0ms);
`;

/** Lets a `leaf` unfold as soon as it appears. */
export const unfoldNow = css`
  animation: ${unfold} ${motion.duration.slower} ${motion.easing.out} backwards;
`;

/** Hides content visually while keeping it available to screen readers. */
export const visuallyHidden = css`
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
  border: 0;
`;

/** Clips a full-width element to the width of `Container`, with rounded corners. */
export const clipToContainer = `inset(0 max(${layout.gutter}, (100% - ${layout.containerWide}) / 2) round ${radius.lg})`;

/**
 * For what stays in place on the screen while the page scrolls (`position: sticky`). Safari on
 * iPhones takes such an element for a bar of the page when it is nearly as wide or as high as the
 * screen, and puts a solid strip behind its address bar where the page should show through
 * (WebKit: `LocalFrameView::fixedContainerEdges`). So the holder is smaller than the screen and
 * hidden itself, and its children reach over its sides (`HELD_OVERHANG`) and are visible. They
 * need a `position` of their own, or they count as part of it. What it is held in needs `aroundHeld`.
 */
export const heldInPlace = css`
  width: 80%;
  margin-inline: auto;
  visibility: hidden;

  > *,
  &::before,
  &::after {
    visibility: visible;
  }
`;

/** The inset at the sides that fills the width again, for an absolute child of what is `heldInPlace`. */
export const HELD_OVERHANG = '-12.5%';

/**
 * Goes on what something is `heldInPlace` in. Safari on iPhones cuts off held things at the upper edge
 * of its address bar, also while they are only on their way to their place: a drawing that comes up
 * the screen ends there, as if behind a solid strip. Inside a layer of its own it leaves them whole,
 * and this makes one (WebKit: `RenderLayerCompositor::viewportConstrainedSublayers`).
 */
export const aroundHeld = css`
  will-change: opacity;
`;
