/**
 * Design tokens — the single source of truth for every visual value.
 *
 * Layers:
 *   1. `palette`  raw tonal scales. Never used directly by components.
 *   2. `tokens`   semantic roles built from the palette (what a value is FOR).
 *
 * Components consume tokens as CSS custom properties through `./vars`
 * (e.g. `color.text.muted` → `var(--color-text-muted)`), never raw values.
 * To change the look of the site, change values here.
 */

export const palette = {
  pine: {
    50: '#eef3ee',
    100: '#d9e5da',
    200: '#b4cbb6',
    300: '#88aa8c',
    400: '#5d8763',
    500: '#2b5437',
    600: '#24492f',
    700: '#1d3c27',
    800: '#153021',
    900: '#12261b',
    950: '#0c1a12',
  },
  sand: {
    50: '#fcfbf7',
    100: '#f8f5ee',
    200: '#f2eee5',
    300: '#e7e1d4',
    400: '#d6cfbf',
    500: '#b0a99a',
    600: '#857f71',
  },
  clay: {
    100: '#f3e9de',
    200: '#e8d6c3',
    500: '#a86f45',
    600: '#8a5a34',
  },
  ink: {
    600: '#4f5848',
    700: '#2f362a',
    800: '#1e2a21',
    900: '#1b241d',
  },
  red: {
    50: '#fbeeeb',
    600: '#b3412e',
    700: '#8e2a1d',
  },
  white: '#ffffff',
} as const;

const alpha = {
  ink: (a: number) => `rgba(47, 54, 42, ${a})`,
  earth: (a: number) => `rgba(57, 55, 40, ${a})`,
  pine: (a: number) => `rgba(43, 84, 55, ${a})`,
  white: (a: number) => `rgba(255, 255, 255, ${a})`,
  shade: (a: number) => `rgba(6, 14, 9, ${a})`,
  red: (a: number) => `rgba(179, 65, 46, ${a})`,
};

export const tokens = {
  color: {
    bg: {
      /** Page background. */
      canvas: palette.sand[100],
      /** Raised surfaces: panels, form fields, menus. */
      surface: palette.sand[50],
      /** Placeholder behind media while it loads. */
      sunken: palette.sand[300],
      /** Dark brand surfaces: footer, image heroes. */
      inverse: palette.pine[800],
      inverseDeep: palette.pine[950],
      /** Translucent header bar. */
      glass: 'rgba(252, 251, 247, 0.92)',
    },
    text: {
      /** Body copy. */
      primary: palette.ink[700],
      /** Headings and emphasis. */
      strong: palette.ink[800],
      /** Secondary copy, leads, descriptions. */
      muted: palette.ink[600],
      /** Captions, meta, placeholders. */
      subtle: alpha.ink(0.66),
      /** Eyebrows and small highlights. */
      accent: palette.clay[600],
      /** Links and interactive text. */
      link: palette.pine[500],
      inverse: alpha.white(0.95),
      inverseMuted: alpha.white(0.74),
    },
    border: {
      subtle: alpha.earth(0.12),
      default: alpha.pine(0.24),
      strong: alpha.pine(0.42),
      inverse: alpha.white(0.2),
      inverseStrong: alpha.white(0.6),
    },
    action: {
      primary: palette.pine[500],
      primaryHover: palette.pine[700],
      onPrimary: palette.white,
      /** Hover wash for ghost and outline controls. */
      ghostHover: alpha.pine(0.07),
      selected: alpha.pine(0.1),
    },
    accent: {
      default: palette.clay[500],
      strong: palette.clay[600],
      soft: palette.clay[200],
    },
    focus: {
      ring: palette.pine[500],
      halo: alpha.pine(0.16),
    },
    feedback: {
      error: palette.red[600],
      errorText: palette.red[700],
      errorSurface: alpha.red(0.07),
      errorBorder: alpha.red(0.32),
      errorHalo: alpha.red(0.16),
      success: palette.pine[500],
    },
    overlay: {
      /** Behind drawers and dialogs on light pages. */
      scrim: 'rgba(3, 11, 8, 0.46)',
      /** Light, frosted full-screen backdrop (lightbox). */
      frost: 'rgba(248, 245, 238, 0.94)',
      /** Darkening gradient over hero photography (keeps text legible). */
      heroShade: `linear-gradient(180deg, ${alpha.shade(0.42)} 0%, ${alpha.shade(0.08)} 30%, ${alpha.shade(0.18)} 55%, ${alpha.shade(0.72)} 100%)`,
    },
    gradient: {
      inverse: `linear-gradient(160deg, ${palette.pine[700]} 0%, ${palette.pine[800]} 100%)`,
      placeholder: `linear-gradient(160deg, #364a3c 0%, #213129 100%)`,
    },
  },

  /** `--font-nunito` / `--font-newsreader` are set on <html> by next/font in app/layout.tsx. */
  font: {
    sans: 'var(--font-nunito), system-ui, sans-serif',
    display: 'var(--font-newsreader), Georgia, serif',
  },

  fontWeight: {
    regular: '400',
    medium: '500',
    bold: '700',
  },

  /**
   * Typography roles. Each is a complete style; use them via `<Text variant>` or
   * the `text.*` mixins. Sizes are fluid, so no breakpoints are needed.
   */
  text: {
    display: {
      family: 'display',
      size: 'clamp(2.6rem, 7vw, 6rem)',
      lineHeight: '1.02',
      weight: 'medium',
      tracking: '-0.02em',
    },
    headline: {
      family: 'display',
      size: 'clamp(2.2rem, 4.8vw, 3.9rem)',
      lineHeight: '1.06',
      weight: 'medium',
      tracking: '-0.02em',
    },
    title: {
      family: 'display',
      size: 'clamp(1.8rem, 3.4vw, 2.8rem)',
      lineHeight: '1.12',
      weight: 'medium',
      tracking: '-0.015em',
    },
    heading: {
      family: 'display',
      size: 'clamp(1.4rem, 2.4vw, 2rem)',
      lineHeight: '1.18',
      weight: 'medium',
      tracking: '-0.01em',
    },
    subheading: {
      family: 'display',
      size: 'clamp(1.25rem, 1.8vw, 1.55rem)',
      lineHeight: '1.25',
      weight: 'medium',
      tracking: '-0.005em',
    },
    lead: {
      family: 'sans',
      size: 'clamp(1.05rem, 1.5vw, 1.2rem)',
      lineHeight: '1.7',
      weight: 'regular',
      tracking: '0',
    },
    prose: {
      family: 'sans',
      size: '1.0625rem',
      lineHeight: '1.75',
      weight: 'regular',
      tracking: '0',
    },
    body: {
      family: 'sans',
      size: '1rem',
      lineHeight: '1.65',
      weight: 'regular',
      tracking: '0',
    },
    small: {
      family: 'sans',
      size: '0.875rem',
      lineHeight: '1.55',
      weight: 'regular',
      tracking: '0',
    },
    label: {
      family: 'sans',
      size: '0.9375rem',
      lineHeight: '1.3',
      weight: 'bold',
      tracking: '0.01em',
    },
    eyebrow: {
      family: 'sans',
      size: '0.75rem',
      lineHeight: '1.4',
      weight: 'bold',
      tracking: '0.14em',
    },
    caption: {
      family: 'sans',
      size: '0.78rem',
      lineHeight: '1.45',
      weight: 'regular',
      tracking: '0',
    },
  },

  /** 4px-based spacing scale. Keys are steps: `space[4]` = 1rem. */
  space: {
    0: '0',
    px: '1px',
    1: '0.25rem',
    2: '0.5rem',
    3: '0.75rem',
    4: '1rem',
    5: '1.25rem',
    6: '1.5rem',
    7: '1.75rem',
    8: '2rem',
    10: '2.5rem',
    12: '3rem',
    14: '3.5rem',
    16: '4rem',
    20: '5rem',
    24: '6rem',
    28: '7rem',
    32: '8rem',
  },

  /** Page-level rhythm. Fluid, so they scale smoothly between phone and desktop. */
  layout: {
    gutter: 'clamp(1rem, 3vw, 2rem)',
    pageTop: 'clamp(6rem, 11vw, 8rem)',
    pageBottom: 'clamp(5rem, 10vw, 8rem)',
    /** Between major sections of a page. */
    section: 'clamp(4.5rem, 9vw, 7.5rem)',
    /** Between a section heading and its content. */
    sectionHead: 'clamp(1.75rem, 3vw, 2.5rem)',
    navHeight: '4.5rem',
    containerNarrow: '42rem',
    containerContent: '62rem',
    containerWide: '75rem',
    /** Comfortable reading line length. */
    measure: '64ch',
    cardMin: '17.5rem',
  },

  radius: {
    sm: '0.375rem',
    md: '0.5rem',
    lg: '0.75rem',
    pill: '999px',
  },

  shadow: {
    sm: '0 2px 8px rgba(20, 32, 24, 0.06)',
    md: '0 10px 30px rgba(20, 32, 24, 0.08)',
    lg: '0 18px 48px rgba(20, 32, 24, 0.12)',
    /** Green-tinted lift for primary actions on hover. */
    lift: '0 8px 18px rgba(28, 54, 37, 0.16)',
    /** Edge shadow for the slide-in drawer. */
    drawer: '-18px 0 42px rgba(13, 22, 16, 0.2)',
    /** Soft glow that lifts large text off photography. */
    textOnImage: '0 2px 30px rgba(0, 0, 0, 0.18)',
  },

  motion: {
    duration: {
      fast: '150ms',
      base: '200ms',
      slow: '300ms',
      /** Image zooms and other large, gentle movements. */
      slower: '700ms',
    },
    easing: {
      standard: 'ease',
      emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
      out: 'cubic-bezier(0.16, 1, 0.3, 1)',
    },
  },

  z: {
    /** Above siblings inside a local stacking context (e.g. text over a hero image). */
    raised: '1',
    nav: '10',
    overlay: '20',
    toast: '30',
  },
} as const;

/**
 * Breakpoints are raw values (CSS variables can't be used inside media queries).
 * Use them through `media` from `./media`.
 */
export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
} as const;

export type Breakpoint = keyof typeof breakpoints;
export type TextRole = keyof typeof tokens.text;
export type SpaceStep = keyof typeof tokens.space;
