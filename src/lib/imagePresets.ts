/**
 * Shared `sizes` / `quality` for each image slot. Components and the image
 * warm-up use the same preset, so warmed images are byte-identical requests
 * and come straight from the browser cache on navigation.
 */
export const IMAGE_PRESETS = {
  // CardGrid: 1 column < ~640px, 2 columns < ~920px, 3 columns capped by the 75rem container.
  card: {
    sizes: '(max-width: 640px) 94vw, (max-width: 920px) 46vw, (max-width: 1240px) 31vw, 24rem',
    quality: 65,
  },
  // Two cards per row (home page).
  cardLarge: {
    sizes: '(max-width: 768px) 94vw, (max-width: 1280px) 47vw, 36rem',
    quality: 70,
  },
  cover: {
    sizes: '(max-width: 1280px) 96vw, 75rem',
    quality: 75,
  },
  gallery: {
    sizes: '(max-width: 640px) 94vw, (max-width: 920px) 46vw, (max-width: 1240px) 31vw, 24rem',
    quality: 60,
  },
  aboutHero: {
    sizes: '(max-width: 920px) 94vw, 40vw',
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
