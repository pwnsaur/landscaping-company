import { createGlobalStyle } from 'styled-components';

import { text } from './mixins';
import { color, cssVariables, fontWeight, layout } from './vars';

const GlobalStyles = createGlobalStyle`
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
    scroll-behavior: smooth;
    /* Anchor targets (and the skip link) land below the sticky nav. */
    scroll-padding-top: ${layout.navHeight};
    background: ${color.bg.canvas};
    -webkit-text-size-adjust: 100%;
  }

  body {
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

  h1,
  h2,
  h3,
  h4,
  h5,
  h6 {
    ${text.heading}
    font-weight: ${fontWeight.medium};
    font-optical-sizing: auto;
    color: ${color.text.strong};
    text-wrap: balance;
  }

  p {
    text-wrap: pretty;
  }

  /*
   * One focus indicator for everything. It follows the theme, so it stays
   * visible on dark sections. Form fields replace it with a halo (see Field).
   */
  :focus-visible {
    outline: 2px solid ${color.focus.ring};
    outline-offset: 3px;
  }

  ::selection {
    background: ${color.accent.soft};
    color: ${color.text.strong};
  }

  /* Hidden per Google's guidance; the contact form shows the required notice. */
  .grecaptcha-badge {
    visibility: hidden;
  }

  @media (prefers-reduced-motion: reduce) {
    *,
    *::before,
    *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
      scroll-behavior: auto !important;
    }
  }
`;

export default GlobalStyles;
