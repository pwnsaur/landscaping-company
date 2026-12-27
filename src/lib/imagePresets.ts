/**
 * The newest phones have three pixels per point, more than anyone can tell from two in a photo.
 * Asking for two makes the file less than half as large. `vw` is the width it is shown at.
 */
const sharpPhone = (vw: number) =>
  `(max-width: 640px) and (min-resolution: 2.5dppx) ${Math.round((vw * 2) / 3)}vw, `;

/**
 * Shared `sizes` / `quality` for each image slot. Components and the image
 * warm-up use the same preset, so warmed images are byte-identical requests
 * and come straight from the browser cache on navigation.
 *
 * A photo that is cropped is larger than its frame: ask for its own width, not the frame's
 * (`npm run layout` finds the ones that come out soft).
 *
 * Fixed widths end just below a size the server makes (`deviceSizes` in next.config.mjs),
 * on ordinary and on sharp screens: 33.75rem is 540 px, or 1080.
 */
export const IMAGE_PRESETS = {
  // Three pictures per row. Some are cropped square, so ask for more than the shown width.
  card: {
    sizes: `${sharpPhone(94)}(max-width: 640px) 94vw, (max-width: 1280px) 48vw, 33.75rem`,
    quality: 65,
  },
  // Up to 8 of 12 columns: wide mosaic pictures, two cards per row. Phones crop them higher.
  cardLarge: {
    sizes: `${sharpPhone(132)}(max-width: 767px) 132vw, (max-width: 1280px) 63vw, 51.5rem`,
    quality: 70,
  },
  // The services page: the width of the page up to 1024px, then 7 of 12 columns, cropped at the sides.
  chapter: {
    sizes: `${sharpPhone(94)}(max-width: 640px) 94vw, (max-width: 1023px) 90vw, (max-width: 1280px) 65vw, 51.5rem`,
    quality: 70,
  },
  // Gallery photos: as the cards, but two per row from phones up to 1024px.
  galleryTile: {
    sizes: `${sharpPhone(104)}(max-width: 639px) 104vw, (max-width: 1023px) 54vw, (max-width: 1280px) 52vw, 42rem`,
    quality: 65,
  },
  // The first of an odd number has the whole row until the grid has 12 columns.
  galleryFirst: {
    sizes: `${sharpPhone(104)}(max-width: 1023px) 104vw, (max-width: 1280px) 64vw, 51.5rem`,
    quality: 70,
  },
  // A photo on its own always has the whole row.
  galleryOnly: {
    sizes: `${sharpPhone(104)}(max-width: 1023px) 104vw, (max-width: 1280px) 96vw, 75rem`,
    quality: 70,
  },
  galleryTileLarge: {
    sizes: `${sharpPhone(104)}(max-width: 639px) 104vw, (max-width: 1023px) 54vw, (max-width: 1280px) 64vw, 51.5rem`,
    quality: 70,
  },
  // The width of the page's content (first project on the home page). Phones crop it to a square.
  panorama: {
    sizes: `${sharpPhone(140)}(max-width: 768px) 140vw, (max-width: 1280px) 96vw, 75rem`,
    quality: 75,
  },
  // Edge to edge: project covers. Upright on phones, so a wide photo is cropped at the sides.
  cover: {
    sizes: `${sharpPhone(167)}(max-width: 767px) 167vw, 100vw`,
    quality: 70,
  },
  // Home page: beside the path on phones, one of two columns on larger screens.
  path: {
    sizes: `${sharpPhone(75)}(max-width: 1023px) 75vw, 33.75rem`,
    quality: 65,
  },
  // Other services at the end of a service page: beside the name on phones, four in a row on desktop.
  small: {
    sizes: '(max-width: 639px) 8rem, (max-width: 1023px) 51vw, 18rem',
    quality: 65,
  },
  // Photo viewer: the whole screen. Thumbnails warm it on hover/press, so it opens sharp.
  lightbox: {
    sizes: '100vw',
    quality: 75,
    // Zoomed in: ask for the largest file (matters on phones, where 100vw is small).
    zoomedSizes: '400vw',
  },
} as const;

export type ImagePreset = keyof typeof IMAGE_PRESETS;
