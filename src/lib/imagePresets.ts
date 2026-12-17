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
  homeHero: {
    sizes: '100vw',
    quality: 50,
  },
} as const;

export type ImagePreset = keyof typeof IMAGE_PRESETS;
