/**
 * Icon set: 24×24 stroke paths, drawn at 1.75px with round caps.
 * Rendered by `<Icon name>` (inline SVG) or the `icon(name)` mixin (CSS mask,
 * for pseudo-elements such as the arrow after a TextLink). Both take the
 * current text colour.
 */
export const iconPaths = {
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  arrowLeft: 'M19 12H5M11 6l-6 6 6 6',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  chevronLeft: 'M15 5l-7 7 7 7',
  chevronRight: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  phone: 'M8.6 4H5.5A1.5 1.5 0 0 0 4 5.6C4.7 13.5 10.5 19.3 18.4 20a1.5 1.5 0 0 0 1.6-1.5v-3.1l-4-1.7-2 2.2c-2.6-1.2-4.7-3.3-5.9-5.9l2.2-2z',
  mail: 'M5 6h14a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4.5 7l7.5 6 7.5-6',
  menu: 'M4 7h16M4 12h16M4 17h16',
} as const;

/**
 * The Brasika leaf: a single leaf rising to the left, drawn in a 24×24 box, its stem end in the
 * lower right corner. The dot of the "i" in the wordmark, the favicon (`src/app/icon.svg`
 * repeats this path, keep them in sync) and the `leaf` mixin.
 */
export const LEAF_PATH = 'M20.5 20.5C21 11 14.5 3.5 3.5 3.5C3 13.5 10.5 21 20.5 20.5Z';

export type IconName = keyof typeof iconPaths;

export const ICON_STROKE = 1.75;

export const iconSvg = (name: IconName, stroke = 'currentColor') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]}"/></svg>`;
