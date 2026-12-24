import { css } from 'styled-components';

import { fontFaces } from './fonts';
import { clipToContainer, text } from './mixins';
import { tokens } from './tokens';
import { color, cssVariables, layout, motion, radius } from './vars';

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

  :root {
    ${cssVariables}
    color-scheme: light;
    accent-color: ${color.action.primary};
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
   * Page changes: the pressed photo grows into the cover of its page (PhotoMorph) while the
   * rest cross-fades. The project filter glides cards to their new places (glide).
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
   */
  ::view-transition-group(header),
  ::view-transition-group(menu),
  ::view-transition-new(header),
  ::view-transition-new(menu) {
    animation: none;
  }

  ::view-transition-old(header),
  ::view-transition-old(menu) {
    display: none;
  }

  /* Both pictures fill the moving frame, so a different crop never stretches the photo. */
  ::view-transition-old(.photo),
  ::view-transition-new(.photo) {
    width: 100%;
    height: 100%;
    object-fit: cover;
    overflow: clip;
    border-radius: ${radius.lg};
  }

  /* A cover is full-width but shown at the width of the text (ProjectCover): arrive like that. */
  ::view-transition-image-pair(.cover) {
    animation: clip-cover ${motion.duration.morph} ${motion.easing.emphasized} both;
  }

  @keyframes clip-cover {
    from {
      clip-path: inset(0 0 round ${radius.lg});
    }

    to {
      clip-path: ${clipToContainer};
    }
  }

  /*
   * And back into its card on the listing. The card's photo lies underneath, whole, so the trimmed
   * edges of the cover never show.
   */
  ::view-transition-image-pair(.card) {
    animation: open-card ${motion.duration.morph} ${motion.easing.emphasized} both;
  }

  ::view-transition-new(.card) {
    animation: none;
  }

  /* An animation of its own: the browser's also adds the light of both photos together. */
  ::view-transition-old(.card) {
    z-index: 1;
    animation: fade-away ${motion.duration.morph} ${motion.easing.emphasized} both;
  }

  @keyframes fade-away {
    to {
      opacity: 0;
    }
  }

  @keyframes open-card {
    from {
      clip-path: ${clipToContainer};
    }

    to {
      clip-path: inset(0 0 round ${radius.lg});
    }
  }

  /* The same listing in another language: card to card, nothing to open. */
  :root[data-restoring]::view-transition-image-pair(.card) {
    animation: none;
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
