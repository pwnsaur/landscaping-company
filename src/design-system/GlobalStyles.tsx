import { css } from 'styled-components';

import { fontFaces } from './fonts';
import { text } from './mixins';
import { tokens } from './tokens';
import { color, cssVariables, layout, motion } from './vars';

/** The page that is left, on its way out through the portal. */
const spreadingLight = `
    mask-image: radial-gradient(
      circle var(--portal-reach, farthest-corner) at var(--portal-from),
      transparent calc(var(--light) - 55%),
      black var(--light)
    );`;
const leaving = {
  light: `portal-light calc(${motion.duration.portal} * 0.66) ${motion.easing.sway} both`,
  away: `portal-away ${motion.duration.portal} ${motion.easing.glide} both`,
};

const styles = css`
  ${fontFaces}

  @property --beside-bar {
    syntax: '<color>';
    inherits: false;
    initial-value: transparent;
  }

  /* How much of a title's underline is drawn (titleLine). */
  @property --drawn {
    syntax: '<percentage>';
    inherits: false;
    initial-value: 0%;
  }

  /* How far the light has spread over the page that is left (portal-light). */
  @property --light {
    syntax: '<percentage>';
    inherits: false;
    initial-value: 0%;
  }

  :root {
    ${cssVariables}
    color-scheme: light;
    accent-color: ${color.action.primary};
    /* How far something over the whole screen goes on past its edges (wholeScreen.ts). */
    --beyond-screen: 0px;
  }

  /* iPhones: under the clock and behind the address bar. More than either takes. */
  @supports (-webkit-touch-callout: none) {
    :root {
      --beyond-screen: 8rem;
    }
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  html {
    /* No smooth scrolling here: it would animate the way back to an old scroll position (see scrollToTop). */
    /* Anchor targets (and the skip link) land below the sticky nav. */
    scroll-padding-top: ${layout.navHeight};
    background: ${color.bg.canvas};
    -webkit-text-size-adjust: 100%;
    -webkit-tap-highlight-color: transparent;
    /* The track takes the colour of what stands beside it (components/BesideBar). */
    scrollbar-color: ${color.border.strong} var(--beside-bar, transparent);
  }

  /*
   * While the footer is at the lower edge of the screen (components/Ground): past its end a page
   * shows more of it, not a strip of paper. Chrome takes that colour
   * from html, Safari from body.
   */
  :root[data-ground],
  :root[data-ground] body {
    background: ${tokens.color.scene.ground};
  }

  body {
    /* Its own, so that a new colour beside the page's scrollbar doesn't restyle everything inside. */
    scrollbar-color: ${color.border.strong} transparent;
    /* What lies over the whole screen is as long as the page (wholeScreen.ts). */
    position: relative;
    min-height: 100vh;
    ${text.body}
    color: ${color.text.primary};
    background: ${color.bg.canvas};
    text-rendering: optimizeLegibility;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  img,
  picture,
  video,
  canvas,
  svg {
    display: block;
    max-width: 100%;
  }

  img {
    height: auto;
  }

  input,
  button,
  textarea,
  select {
    font: inherit;
    color: inherit;
  }

  button {
    background: none;
    border: none;
    cursor: pointer;
  }

  a {
    color: inherit;
    text-decoration: none;
  }

  ul,
  ol {
    list-style: none;
  }

  /*
   * :where() keeps these weaker than any component. In server components styled(Text) puts the
   * Text styles in :where() too, and a plain h2 rule would win over them.
   */
  :where(h1, h2, h3, h4, h5, h6) {
    ${text.heading}
    color: ${color.text.strong};
    text-wrap: balance;
  }

  /* Inherited: no text ends with one short word on a line of its own where the browser can help it. */
  body {
    text-wrap: pretty;
  }

  /*
   * One focus indicator for everything. It follows the theme, so it stays
   * visible on dark sections. Form fields replace it with a thicker line (see Field).
   */
  :focus-visible {
    outline: 2px solid ${color.focus.ring};
    outline-offset: 3px;
  }

  ::selection {
    background: ${color.accent.soft};
    color: ${color.text.strong};
  }

  /*
   * Page changes. A photo that is on both pages stays on the screen and the page changes around it
   * (portal-*, below). The project filter glides cards to their new places (glide).
   */
  ::view-transition {
    pointer-events: none;
  }

  ::view-transition-group(*) {
    animation-duration: ${motion.duration.morph};
    animation-timing-function: ${motion.easing.emphasized};
  }

  ::view-transition-old(root),
  ::view-transition-new(root) {
    animation-duration: ${motion.duration.slow};
  }

  /*
   * The header and the phone menu stay while the page behind them changes: no picture of the old one,
   * and the new one is live, so the line under the menu travels and the menu slides away meanwhile.
   * The same for the options of the project filter (filter) while the cards change below them.
   */
  ::view-transition-group(header),
  ::view-transition-group(menu),
  ::view-transition-group(filter),
  ::view-transition-new(header),
  ::view-transition-new(menu),
  ::view-transition-new(filter) {
    animation: none;
  }

  ::view-transition-old(header),
  ::view-transition-old(menu),
  ::view-transition-old(filter) {
    display: none;
  }

  /*
   * The portal: into the page of a project through its photo (PhotoMorph; the values come from
   * utils/photoTravel). The photo has a picture on each page, with a crop of its own. They lie exactly
   * on top of each other all the way, inside a frame that changes from one shape to the other, so
   * the photo never doubles: it only comes out of the mist and into focus.
   */
  ::view-transition-group(.photo),
  ::view-transition-old(.photo),
  ::view-transition-new(.photo) {
    animation: none;
  }

  /* No portal was opened (the same page in another language): the photo is simply there. */
  :root:not([data-portal])::view-transition-old(.photo) {
    display: none;
  }

  :root[data-portal]::view-transition-image-pair(.photo) {
    animation: portal-frame ${motion.duration.portal} ${motion.easing.glide} both;
  }

  ::view-transition-old(.photo),
  ::view-transition-new(.photo) {
    transform-origin: 0 0;
    mix-blend-mode: normal;
  }

  :root[data-portal]::view-transition-old(.photo) {
    z-index: 1;
    width: var(--photo-width);
    height: var(--photo-height);
    animation:
      portal-old-photo ${motion.duration.portal} ${motion.easing.glide} both,
      portal-clear ${motion.duration.portal} ${motion.easing.sway} both;
  }

  [data-portal-part='photo'] {
    animation: portal-clear ${motion.duration.portal} ${motion.easing.sway} both;
  }

  :root[data-portal]::view-transition-new(.photo) {
    height: 100%;
    animation: portal-new-photo ${motion.duration.portal} ${motion.easing.glide} both;
  }

  @keyframes portal-frame {
    from {
      clip-path: var(--photo-frame-from);
    }

    to {
      clip-path: var(--photo-frame-to);
    }
  }

  @keyframes portal-old-photo {
    from {
      transform: var(--photo-old-from);
    }

    to {
      transform: var(--photo-old-to);
    }
  }

  @keyframes portal-new-photo {
    from {
      transform: var(--photo-new-from);
    }
  }

  @keyframes portal-clear {
    0%,
    20% {
      opacity: 1;
    }

    80%,
    100% {
      opacity: 0;
    }
  }

  /*
   * And around the photo: the page that is left dissolves from the photo outwards, as if light spread
   * from it, and the words of the next one come up out of that light. Both give a little in the
   * direction the photo takes. First one, then the other: two texts never lie on top of each other.
   *
   * On an iPhone the pages themselves move instead of pictures of them (data-portal-part, set by
   * utils/photoSheet).
   */
  :root[data-portal]::view-transition {
    background: ${color.bg.canvas};
  }

  :root[data-portal]::view-transition-group(root) {
    animation: none;
  }

  :root[data-portal]::view-transition-old(root),
  :root[data-portal]::view-transition-new(root) {
    mix-blend-mode: normal;
  }

  :root[data-portal]::view-transition-old(root) {
    z-index: 1;
    transform-origin: var(--portal-from);
    ${spreadingLight}
    animation:
      ${leaving.light},
      ${leaving.away};
  }

  [data-portal-part='light'] {
    ${spreadingLight}
    animation: ${leaving.light};
  }

  [data-portal-part='last'] {
    transform-origin: var(--portal-from);
    animation: ${leaving.away};
  }

  :root[data-portal]::view-transition-new(root),
  [data-portal-part='next'] {
    transform-origin: var(--portal-to);
    animation:
      portal-words calc(${motion.duration.portal} * 0.54) calc(${motion.duration.portal} * 0.36)
        ${motion.easing.sway} both,
      portal-near ${motion.duration.portal} ${motion.easing.glide} both;
  }

  @keyframes portal-light {
    from {
      --light: 0%;
    }

    to {
      --light: 155%;
    }
  }

  @keyframes portal-away {
    to {
      transform: scale(1.05);
    }
  }

  @keyframes portal-words {
    from {
      opacity: 0;
    }
  }

  @keyframes portal-near {
    from {
      transform: translate(calc(var(--portal-x) * -0.2), calc(var(--portal-y) * -0.2)) scale(0.97);
    }
  }

  /* The travelling photo is there as a whole, wider than a phone. A page that got wider would not animate. */
  :root[data-portal] main {
    overflow-x: clip;
  }

  /* Back was pressed while the page was still gliding: the one put back must not glide on (utils/pageReturn). */
  :root[data-held] {
    overflow: hidden;
    scrollbar-gutter: stable;
  }

  /* A page put back by the Back button simply stands there (utils/pageReturn). */
  :root[data-restoring] *,
  :root[data-restoring] *::before,
  :root[data-restoring] *::after {
    transition: none !important;
  }

  /* Hidden per Google's guidance; the contact form shows the required notice. */
  .grecaptcha-badge {
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after,
    ::view-transition-group(*),
    ::view-transition-image-pair(*),
    ::view-transition-old(*),
    ::view-transition-new(*) {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
`;

/** Plain CSS: no nesting and no functions of props, since styled-components doesn't process it. */
export const globalCss = [styles].flat(3).join('');

/**
 * React moves a style with `href` and `precedence` to the head and keeps it there. With
 * `createGlobalStyle` it would be gone for a moment whenever the language changes (the root
 * layout is replaced): no colours, and every colour transition starting from nothing.
 */
const GlobalStyles = () => (
  <style href='brasika' precedence='base'>
    {globalCss}
  </style>
);

export default GlobalStyles;
