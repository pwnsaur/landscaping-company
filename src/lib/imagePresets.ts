/**
 * Shared `sizes` / `quality` for each image slot. Components and the image
 * warm-up use the same preset, so warmed images are byte-identical requests
 * and come straight from the browser cache on navigation.
 */
export const IMAGE_PRESETS = {
  // Three pictures per row. Some are cropped square, so ask for more than the shown width.
  card: {
    sizes: '(max-width: 640px) 94vw, (max-width: 1280px) 48vw, 34rem',
    quality: 65,
  },
  // Up to 7 of 12 columns: wide mosaic pictures, services, two cards per row.
  cardLarge: {
    sizes: '(max-width: 768px) 94vw, (max-width: 1280px) 57vw, 43rem',
    quality: 70,
  },
  // Gallery photos: as above, but two per row up to 1024px.
  galleryTile: {
    sizes: '(max-width: 1024px) 48vw, 34rem',
    quality: 65,
  },
  galleryTileLarge: {
    sizes: '(max-width: 1024px) 48vw, (max-width: 1280px) 57vw, 43rem',
    quality: 70,
  },
  // The width of the page's content (panoramic card on the home page).
  panorama: {
    sizes: '(max-width: 1280px) 96vw, 75rem',
    quality: 75,
  },
  // Edge to edge: project covers, the About photo.
  cover: {
    sizes: '100vw',
    quality: 70,
  },
  // Portrait crop beside a service's title: a landscape photo is about twice as wide as shown.
  portrait: {
    sizes: '(max-width: 1024px) 94vw, 60rem',
    quality: 70,
  },
  // Home page: portrait crop beside the services list. Landscape photos are cropped to it,
  // so ask for about twice the width it is shown at.
  serviceIndex: {
    sizes: '(max-width: 1240px) 68vw, 52rem',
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
