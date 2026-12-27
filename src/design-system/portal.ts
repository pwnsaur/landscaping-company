import { css } from 'styled-components';

import { color, motion } from './vars';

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

/**
 * The portal: into the page of a project through its photo (`PhotoMorph`; the values come from
 * `utils/pageChange/photoTravel`). The photo has a picture on each page, with a crop of its own. They lie
 * exactly on top of each other all the way, inside a frame that changes from one shape to the other, so
 * the photo never doubles: it only comes out of the mist and into focus. Part of `GlobalStyles`: flat CSS.
 */
export const portal = css`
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
   * utils/pageChange/pageSheet).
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
`;
