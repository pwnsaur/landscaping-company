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
 * Fixed widths end just below a size the server makes (`deviceSizes` in next.config.mjs),
 * on ordinary and on sharp screens: 33.75rem is 540 px, or 1080.
 */
export const IMAGE_PRESETS = {
  // Three pictures per row. Some are cropped square, so ask for more than the shown width.
  card: {
    sizes: `${sharpPhone(94)}(max-width: 640px) 94vw, (max-width: 1280px) 48vw, 33.75rem`,
    quality: 65,
  },
  // Up to 7 of 12 columns: wide mosaic pictures, services, two cards per row.
  cardLarge: {
    sizes: `${sharpPhone(94)}(max-width: 768px) 94vw, (max-width: 1280px) 57vw, 43rem`,
    quality: 70,
  },
  // Gallery photos: as above, but two per row up to 1024px.
  galleryTile: {
    sizes: `${sharpPhone(48)}(max-width: 1024px) 48vw, 33.75rem`,
    quality: 65,
  },
  galleryTileLarge: {
    sizes: `${sharpPhone(48)}(max-width: 1024px) 48vw, (max-width: 1280px) 57vw, 43rem`,
    quality: 70,
  },
  // The width of the page's content (panoramic card on the home page).
  panorama: {
    sizes: `${sharpPhone(96)}(max-width: 1280px) 96vw, 75rem`,
    quality: 75,
  },
  // Edge to edge: project covers, the About photo.
  cover: {
    sizes: '(max-width: 640px) and (min-resolution: 2.5dppx) 80vw, 100vw',
    quality: 70,
  },
  // Portrait crop beside a service's title: a landscape photo is about twice as wide as shown.
  portrait: {
    sizes: `${sharpPhone(94)}(max-width: 1024px) 94vw, 60rem`,
    quality: 70,
  },
  // Home page: portrait crop beside the services list. Landscape photos are cropped to it,
  // so ask for about twice the width it is shown at.
  serviceIndex: {
    sizes: '(max-width: 1240px) 68vw, 51.75rem',
    quality: 65,
  },
  // Small square beside a service in the home page's list on phones, cropped from a landscape photo.
  thumbnail: {
    sizes: '7.9rem',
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
