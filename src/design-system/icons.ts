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
  menu: 'M4 7h16M4 12h16M4 17h16',
} as const;

export type IconName = keyof typeof iconPaths;

export const ICON_STROKE = 1.75;

export const iconSvg = (name: IconName, stroke = 'currentColor') =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${ICON_STROKE}" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPaths[name]}"/></svg>`;
