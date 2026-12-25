/**
 * Design tokens — the single source of truth for every visual value.
 *
 * Layers:
 *   1. `palette`  raw tonal scales. Never used directly by components.
 *   2. `tokens`   semantic roles built from the palette (what a value is FOR).
 *   3. `themes`   re-points colour roles for a region of the page (dark sections).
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
    50: '#fdf9f0',
    100: '#f9f4e9',
    200: '#f3ebdb',
    300: '#e9dfcc',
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
  },
  /** The drawn landscape only (see `color.scene`). */
  meadow: {
    dawn: '#f3dcc3',
    shade: '#c6d5c1',
    afternoon: '#f5e4bd',
    sun: '#fffaf0',
    hillFar: '#d5dfd2',
    hillMid: '#b3c7b3',
    hillNear: '#8dab90',
    grassFar: '#7c9e7f',
    grassMid: '#4a7552',
    grassMidLight: '#628a63',
    grassMidDark: '#335c3e',
    cream: '#fbf6ea',
    creamShade: '#e6dcc6',
    ochre: '#c98f4a',
    terracotta: '#c4785a',
    lupin: '#9d9fb9',
    duskSky: '#efcfb4',
    duskSun: '#f3b68c',
    duskHillFar: '#cfc8bb',
    duskHillMid: '#a3ae9c',
    duskHillNear: '#64846b',
    lateSky: '#e9c3aa',
    lateHillFar: '#a3a198',
    lateHillMid: '#6c8170',
    lateHillNear: '#365641',
    lawn: '#456f4d',
    lawnLight: '#50805a',
    leafDeep: '#2f5a3b',
    soil: '#4a3a2c',
    soilDeep: '#33281f',
    water: '#2c4f4a',
    waterLight: '#7fa39a',
    roof: '#7c5138',
    roofShade: '#5f3d2a',
    lamp: '#ffd9a0',
    blossom: '#e8b7a6',
    blossomLight: '#f7dfd3',
    gold: '#dcae5f',
    frost: '#dde3e2',
    frostShade: '#c3cfce',
    bark: '#5b4a3a',
    wood: '#8a7763',
    rowan: '#c4573a',
    rowanDeep: '#96402a',
  },
  white: '#ffffff',
} as const;

/** A palette colour at the given opacity (0–1). Keeps translucent colours tied to the palette. */
const alpha = (colour: string, opacity: number) =>
  `color-mix(in srgb, ${colour} ${Math.round(opacity * 100)}%, transparent)`;

/** Everything casts shadow in the same deep green, so elevation feels like one light source. */
const shade = (opacity: number) => alpha(palette.pine[950], opacity);

/**
 * Fluid values interpolate linearly between a phone (360px) and a desktop (1280px)
 * viewport and stay fixed outside that range. The `rem` term keeps them
 * responsive to browser zoom, which a pure `vw` value is not.
 *
 *   fluid(1, 2)  →  1rem at 360px … 2rem at 1280px
 */
const FLUID_FROM = 360 / 16;
const FLUID_TO = 1280 / 16;

const round = (value: number) => Number(value.toFixed(4));

export const fluid = (min: number, max: number) => {
  const slope = (max - min) / (FLUID_TO - FLUID_FROM);
  const intercept = min - slope * FLUID_FROM;
  return `clamp(${min}rem, ${round(intercept)}rem + ${round(slope * 100)}vw, ${max}rem)`;
};

/** A complete typographic style. `measure` is the comfortable line length for the role. */
export type TextStyle = {
  family: 'sans' | 'display';
  size: string;
  lineHeight: string;
  weight: 'regular' | 'semibold';
  tracking: string;
  measure: string;
  uppercase?: boolean;
  /** Lines of even length, for a few lines that stand alone. */
  balanced?: boolean;
};

const textStyles = {
  display: {
    family: 'display',
    // Also follows the screen height, so four lines and the buttons fit on short laptop screens.
    size: `min(${fluid(3.1, 6.25)}, max(2.6rem, 11svh), 12.6vw)`,
    lineHeight: '1.02',
    weight: 'regular',
    tracking: '-0.02em',
    measure: '17ch',
  },
  headline: {
    family: 'display',
    // Smaller on phones, so the longest Russian word (Благоустройство) keeps the page's margin.
    size: `min(${fluid(2.85, 4.75)}, 10.9vw)`,
    lineHeight: '1.04',
    weight: 'regular',
    tracking: '-0.02em',
    measure: '18ch',
  },
  title: {
    family: 'display',
    size: fluid(2.15, 3.35),
    lineHeight: '1.12',
    weight: 'regular',
    tracking: '-0.015em',
    measure: '22ch',
  },
  heading: {
    family: 'display',
    size: fluid(1.5, 2.1),
    lineHeight: '1.18',
    weight: 'regular',
    tracking: '-0.01em',
    measure: '26ch',
  },
  subheading: {
    family: 'display',
    size: fluid(1.25, 1.5),
    lineHeight: '1.25',
    weight: 'regular',
    tracking: '-0.005em',
    measure: '34ch',
  },
  /** What we say in our own voice: the sentence a story opens with, a client's words. Read slowly, so with air between the lines. */
  voice: {
    family: 'display',
    size: fluid(1.35, 1.75),
    lineHeight: '1.42',
    weight: 'regular',
    tracking: '-0.005em',
    measure: '38ch',
  },
  /** The first words after the title of a page. */
  lead: {
    family: 'sans',
    size: fluid(1.125, 1.3),
    lineHeight: '1.6',
    weight: 'regular',
    tracking: '0',
    measure: '48ch',
    balanced: true,
  },
  /** Everything else that is read, and what is written into the form. */
  body: {
    family: 'sans',
    size: '1.0625rem',
    lineHeight: '1.65',
    weight: 'regular',
    tracking: '0',
    measure: '62ch',
  },
  /** On the side: dates, hours, hints. */
  small: {
    family: 'sans',
    size: '0.875rem',
    lineHeight: '1.5',
    weight: 'regular',
    tracking: '0',
    measure: '64ch',
  },
  /** What can be pressed or filled in. As large as the text around it, never the smaller print. */
  label: {
    family: 'sans',
    size: '1rem',
    lineHeight: '1.3',
    weight: 'semibold',
    tracking: '0.005em',
    measure: 'none',
  },
  /** Says what the thing below it is, before it speaks. */
  eyebrow: {
    family: 'sans',
    size: '0.8125rem',
    lineHeight: '1.4',
    weight: 'semibold',
    tracking: '0.1em',
    measure: 'none',
    uppercase: true,
  },
} as const satisfies Record<string, TextStyle>;

export const tokens = {
  color: {
    bg: {
      /** Page background. */
      canvas: palette.sand[100],
      /** Where the visitor writes: a deeper cream than the page, never white. */
      field: palette.sand[200],
      /** Raised surfaces: panels, menus. */
      surface: palette.sand[50],
      /** Placeholder behind media while it loads. */
      sunken: palette.sand[300],
      /** Header bar, over the `frosted` mixin. Solid enough to read on over any photo. */
      glass: alpha(palette.sand[50], 0.86),
    },
    text: {
      /** Body copy. */
      primary: palette.ink[700],
      /** Headings and emphasis. */
      strong: palette.ink[800],
      /** Secondary copy, leads, descriptions. */
      muted: palette.ink[600],
      /** Captions, meta, placeholders. The lightest tone that still reads (4.8:1 or more). */
      subtle: alpha(palette.ink[700], 0.72),
      /** Eyebrows and small highlights. */
      accent: palette.clay[600],
      /** Links and interactive text. */
      link: palette.pine[500],
    },
    border: {
      /** Hairlines and dividers. */
      subtle: alpha(palette.ink[700], 0.12),
      /** Control outlines. */
      default: alpha(palette.pine[500], 0.24),
      /** Hovered controls, underlines. */
      strong: alpha(palette.pine[500], 0.42),
      /** Line under a form field; dark enough to find the field (3:1). */
      control: alpha(palette.ink[700], 0.58),
    },
    action: {
      /** Primary button fill. */
      primary: palette.pine[500],
      primaryHover: palette.pine[700],
      /** Text and icons on a primary fill. */
      onPrimary: palette.white,
      /** The round plate on whatever opens a page (`onward`), and the chosen filter. Sunlit cream. */
      handle: alpha(palette.clay[200], 0.55),
      handleHover: palette.clay[200],
      /** Hover wash for ghost and outline controls. */
      ghostHover: alpha(palette.pine[500], 0.07),
      /** Current / pressed state. */
      selected: alpha(palette.pine[500], 0.1),
    },
    accent: {
      /** Clay highlight: rules, active dots, step numbers. */
      default: palette.clay[500],
      /** Text selection and soft tints. */
      soft: palette.clay[200],
    },
    focus: {
      ring: palette.pine[500],
    },
    feedback: {
      /** Something is missing or went wrong: earth, not alarm. The words say what it is. */
      error: palette.clay[500],
      errorText: palette.clay[600],
      errorSurface: alpha(palette.clay[500], 0.07),
      errorBorder: alpha(palette.clay[500], 0.32),
    },
    overlay: {
      /** Behind drawers and dialogs. */
      scrim: shade(0.5),
      /** Photo viewer stage: near-black pine, so photos read true and still feel on-brand. */
      stage: palette.pine[950],
      /** Morning light in the thin mist over photos on the way to something else (`mist` mixin). */
      mist: palette.meadow.cream,
    },
    /**
     * The drawn landscape: the home hero in the morning, the end of every page at dusk and
     * the meadow above the footer. Plain hex values
     * only, because the canvas reads them straight from `tokens` (a canvas can't use CSS
     * variables). `ground` and `footer` must match the section the plants grow out of.
     */
    scene: {
      dawn: palette.meadow.dawn,
      sun: palette.meadow.sun,
      hillFar: palette.meadow.hillFar,
      hillMid: palette.meadow.hillMid,
      hillNear: palette.meadow.hillNear,
      grassFar: palette.meadow.grassFar,
      grassMid: palette.meadow.grassMid,
      grassMidLight: palette.meadow.grassMidLight,
      grassMidDark: palette.meadow.grassMidDark,
      /** Foreground plants; same as the dark section below the hero (`themes.inverse.bg.canvas`). */
      ground: palette.pine[800],
      /** Plants above the footer; same as the top of `gradient.deep`. */
      footer: palette.pine[700],
      petal: palette.meadow.cream,
      petalShade: palette.meadow.creamShade,
      heart: palette.meadow.ochre,
      poppy: palette.meadow.terracotta,
      lupin: palette.meadow.lupin,
      /** Stepping stones on the light page. */
      stone: palette.sand[300],
      stoneShade: palette.sand[400],
      duskSky: palette.meadow.duskSky,
      duskSun: palette.meadow.duskSun,
      duskHillFar: palette.meadow.duskHillFar,
      duskHillMid: palette.meadow.duskHillMid,
      duskHillNear: palette.meadow.duskHillNear,
      /** The same evening when the sun has set (`utils/evening`), and the light in the windows. */
      lateSky: palette.meadow.lateSky,
      lateHillFar: palette.meadow.lateHillFar,
      lateHillMid: palette.meadow.lateHillMid,
      lateHillNear: palette.meadow.lateHillNear,
      window: palette.meadow.lamp,
    },
    /** The day that passes behind the walk on the projects page. It ends in `scene.dawn`, the sky of `Horizon`. */
    day: {
      /** Late morning under the trees. */
      shade: palette.meadow.shade,
      /** Afternoon sun. */
      sun: palette.meadow.afternoon,
    },
    /**
     * The garden that grows out of a plan on the home page (`components/garden`). Read by a
     * canvas like `scene`, so plain hex values only. It stands on `themes.inverse.bg.canvas`.
     */
    garden: {
      /** Pencil lines of the plan, and its measurements. */
      line: palette.sand[100],
      measure: palette.clay[200],
      /** The plot before anything grows on it, and the cut through the soil below. */
      plot: palette.pine[700],
      soil: palette.meadow.soil,
      soilDeep: palette.meadow.soilDeep,
      shadow: palette.pine[950],
      lawn: palette.meadow.lawn,
      lawnLight: palette.meadow.lawnLight,
      stone: palette.sand[400],
      stoneShade: palette.sand[500],
      water: palette.meadow.water,
      waterLight: palette.meadow.waterLight,
      wall: palette.sand[200],
      wallShade: palette.sand[400],
      roof: palette.meadow.roof,
      roofShade: palette.meadow.roofShade,
      wood: palette.clay[500],
      glass: palette.pine[900],
      /** Windows, path lights and the fire in the evening. */
      lamp: palette.meadow.lamp,
      ember: palette.meadow.duskSun,
      leafDeep: palette.meadow.leafDeep,
      leaf: palette.meadow.grassMid,
      leafLight: palette.meadow.grassFar,
      leafPale: palette.meadow.hillMid,
      petal: palette.meadow.cream,
      heart: palette.meadow.ochre,
      poppy: palette.meadow.terracotta,
      lupin: palette.meadow.lupin,
    },
    /** The garden in the making on the About page (`components/planting`). Read by a canvas: plain hex. */
    planting: {
      bark: palette.meadow.bark,
      leafDeep: palette.meadow.leafDeep,
      leaf: palette.meadow.grassMid,
      leafLight: palette.meadow.grassMidLight,
      leafPale: palette.meadow.grassFar,
      petal: palette.meadow.cream,
      lupin: palette.meadow.lupin,
      heart: palette.meadow.ochre,
      soil: palette.meadow.soil,
      soilLight: palette.meadow.bark,
      soilDeep: palette.meadow.soilDeep,
      /** Under things that stand on the grass. */
      shade: palette.meadow.grassMidDark,
      stake: palette.meadow.wood,
      stakeLight: palette.sand[500],
      tie: palette.meadow.creamShade,
      handle: palette.meadow.roof,
      handleLight: palette.meadow.ochre,
      metal: palette.sand[500],
      metalLight: palette.sand[400],
      tray: palette.pine[700],
      trayLight: palette.meadow.grassMid,
      can: palette.meadow.waterLight,
      canShade: palette.meadow.duskHillNear,
      canLight: palette.meadow.hillMid,
      bird: palette.meadow.wood,
      birdDeep: palette.meadow.bark,
      birdBelly: palette.meadow.cream,
      birdBreast: palette.meadow.terracotta,
    },
    /** What is beautiful in each of our jobs, in ink and watercolour on the service pages (`components/craft`). Read by a canvas: plain hex. */
    craft: {
      /** The page itself, under a petal or a stone that must not be seen through. */
      paper: palette.sand[100],
      hill: palette.meadow.hillMid,
      grassFar: palette.meadow.grassFar,
      grassLight: palette.meadow.grassMidLight,
      grass: palette.meadow.grassMid,
      grassDeep: palette.meadow.leafDeep,
      soil: palette.meadow.soil,
      bark: palette.meadow.bark,
      stonePale: palette.sand[300],
      stoneLight: palette.sand[400],
      stone: palette.sand[500],
      stoneShade: palette.meadow.wood,
      petal: palette.meadow.cream,
      gold: palette.meadow.gold,
      lupin: palette.meadow.lupin,
      lupinLight: palette.meadow.frostShade,
      blossom: palette.meadow.blossom,
      terracotta: palette.meadow.terracotta,
      water: palette.meadow.waterLight,
      ink: palette.pine[700],
    },
    /**
     * One tree through the year on the About page (`components/seasons`). Read by a canvas like
     * `scene`, so plain hex values only. Leaves go from the shaded to the lit side of the crown.
     */
    seasons: {
      bark: palette.meadow.bark,
      snow: palette.white,
      sun: palette.meadow.sun,
      spring: {
        sky: palette.meadow.hillFar,
        hill: palette.meadow.hillMid,
        ground: palette.meadow.grassFar,
        shade: palette.meadow.grassFar,
        leaf: palette.meadow.blossom,
        lit: palette.meadow.blossomLight,
        glint: palette.meadow.cream,
        flower: palette.meadow.cream,
        flowerAlt: palette.meadow.gold,
      },
      summer: {
        sky: palette.meadow.dawn,
        hill: palette.meadow.hillNear,
        ground: palette.meadow.grassMid,
        shade: palette.meadow.leafDeep,
        leaf: palette.meadow.grassMid,
        lit: palette.meadow.grassMidLight,
        glint: palette.meadow.grassFar,
        flower: palette.meadow.cream,
        flowerAlt: palette.meadow.terracotta,
      },
      autumn: {
        sky: palette.meadow.duskSky,
        hill: palette.meadow.duskHillMid,
        ground: palette.meadow.grassFar,
        shade: palette.clay[600],
        leaf: palette.meadow.terracotta,
        lit: palette.meadow.ochre,
        glint: palette.meadow.gold,
        flower: palette.meadow.ochre,
        flowerAlt: palette.meadow.terracotta,
      },
      winter: {
        sky: palette.meadow.frost,
        hill: palette.meadow.frostShade,
        ground: palette.white,
      },
    },
    /** The branch over the top of the inner pages (hidden for now), dressed for the season (`landscape/Branch`). */
    branch: {
      /** Warm morning light around it. */
      light: alpha(palette.meadow.dawn, 0.42),
      wood: palette.meadow.wood,
      /** The side of a leaf or berry that faces the sun. */
      lit: alpha(palette.white, 0.24),
      springLeaf: palette.meadow.grassFar,
      springLeafAlt: palette.meadow.hillNear,
      summerLeaf: palette.meadow.grassMid,
      summerLeafAlt: palette.meadow.grassMidLight,
      autumnLeaf: palette.meadow.terracotta,
      autumnLeafAlt: palette.meadow.ochre,
      blossom: palette.meadow.blossomLight,
      blossomPink: palette.meadow.blossom,
      heart: palette.meadow.gold,
      berry: palette.meadow.rowan,
      berryShade: palette.meadow.rowanDeep,
      bud: palette.clay[600],
      snow: palette.white,
      snowShade: palette.meadow.frostShade,
    },
    gradient: {
      /** Dark brand band (footer). Vertical, so its top edge is one colour for the meadow above. */
      deep: `linear-gradient(180deg, ${palette.pine[700]} 0%, ${palette.pine[800]} 100%)`,
      /** Stand-in for a missing image. */
      placeholder: `linear-gradient(160deg, ${palette.pine[600]} 0%, ${palette.pine[900]} 100%)`,
    },
  },

  /** The files behind these names, and their stand-ins until they arrive: `fonts.ts`. */
  font: {
    sans: "'Brasika Sans', 'Brasika Sans Stand-in', system-ui, sans-serif",
    display: "'Brasika Serif', 'Brasika Serif Stand-in', 'Brasika Serif Stand-in Android', Georgia, serif",
  },

  /** The serif has `regular` only: headings speak through size and room, not through weight. */
  fontWeight: {
    regular: '400',
    semibold: '600',
  },

  /**
   * Typography roles. Each is a complete style; use them via `<Text variant>` or
   * the `text.*` mixins. Sizes are fluid, so no breakpoints are needed.
   */
  text: textStyles,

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

  /**
   * How far things stand from each other says how much they have to do with each other. Five steps,
   * each about twice the one before, so nobody has to measure to feel which is which. The room above
   * something is never smaller than the room below its title. `layout.section` is the last step.
   */
  distance: {
    /** Parts of one thing: a name and its date or its sentence, the links of one list. */
    same: '0.5rem',
    /** Belong together: the small line over a title, a photo and its name, paragraphs, points of a list. */
    close: '1rem',
    /** One leads to the other: a title and what it says, words and the button after them. */
    next: fluid(1.75, 2),
    /** Side by side: a section's title and what it shows, neighbours in a row, two thoughts. */
    apart: fluid(2.75, 4),
  },

  /** Page-level rhythm. Fluid, so it scales smoothly between phone and desktop. */
  layout: {
    /** On a phone held sideways also clear of the camera: scenes reach the edge of the screen, words don't. */
    gutter: `max(${fluid(1, 2)}, env(safe-area-inset-left, 0px), env(safe-area-inset-right, 0px))`,
    pageTop: fluid(3.25, 7),
    /** Leaves room for the meadow that grows out of the footer. */
    pageBottom: fluid(9, 13),
    /** A new subject. The last step after `distance`. */
    section: fluid(4.75, 8),
    /** Room below the home hero's text where the low part of the meadow stands. */
    heroMeadow: 'clamp(8rem, 22svh, 15rem)',
    /** The same on phones, where the meadow stands under the text instead of beside it. */
    heroMeadowPhone: '17rem',
    /**
     * Below the closing text of a page: room for the evening hills and the footer's meadow. The hills
     * grow with the width of the screen, so this does too, or the sun would stand behind the words.
     */
    horizon: 'max(15rem, 27vw)',
    navHeight: '4.5rem',
    containerNarrow: '42rem',
    containerContent: '62rem',
    containerWide: '75rem',
    /** Minimum card width in auto-fill grids. */
    cardMin: '17.5rem',
  },

  radius: {
    sm: '0.375rem',
    md: '0.5rem',
    lg: '0.75rem',
    pill: '999px',
  },

  /** Layered shadows: a tight contact shadow plus a soft ambient one. */
  shadow: {
    sm: `0 1px 2px ${shade(0.06)}, 0 2px 8px ${shade(0.05)}`,
    md: `0 2px 4px ${shade(0.04)}, 0 12px 32px ${shade(0.09)}`,
    lg: `0 4px 10px ${shade(0.05)}, 0 24px 56px ${shade(0.15)}`,
    /** Green-tinted lift for primary actions on hover. */
    lift: `0 2px 4px ${alpha(palette.pine[700], 0.12)}, 0 10px 24px ${alpha(palette.pine[700], 0.18)}`,
    /** Edge shadow for the slide-in drawer. */
    drawer: `24px 0 48px ${shade(0.2)}`,
  },

  motion: {
    duration: {
      fast: '150ms',
      base: '200ms',
      slow: '300ms',
      /** Cards gliding to new places when the projects are filtered. */
      morph: '480ms',
      /** One page dissolving into another around a photo that is on both. */
      portal: '680ms',
      /** Image zooms and other large, gentle movements. */
      slower: '700ms',
      /** Each word or part of a page's opening that arrives. */
      arrival: '800ms',
      /** The stem in the phone menu growing up, with the pages on it. */
      growth: '1100ms',
    },
    easing: {
      standard: 'ease',
      emphasized: 'cubic-bezier(0.2, 0, 0, 1)',
      out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      /** Sets off gently and settles for a long time: something large that carries the eye along. */
      glide: 'cubic-bezier(0.4, 0, 0.1, 1)',
      /**
       * Sets off as gently as it settles: words that arrive. The eye takes a change that is at its
       * fastest in the first frame for a flicker or a lag.
       */
      settle: 'cubic-bezier(0.3, 0, 0.2, 1)',
      /** Back and forth without end, like a branch in the wind. */
      sway: 'ease-in-out',
    },
    /**
     * Where on the screen things appear while the page scrolls: how far their upper edge has come
     * up from the lower edge of the screen. The larger a thing, the sooner: an empty place where a
     * photo should be looks broken, while a small stone can wait until it is clear of the thumb.
     * Use with `comingUp`.
     */
    reach: {
      /** Text, cards and photos: there as soon as they come into view, clear before anybody reads them. */
      content: { from: '0svh', to: '18svh' },
      /** Large photos that open. */
      photo: { from: '2svh', to: '30svh' },
      /** The stones of the path, with the grass beside them. */
      stone: { from: '26svh', to: '44svh' },
    },
  },

  z: {
    /** Behind the page's content, in front of its background (`landscape/Branch`). */
    behind: '-1',
    /** Above siblings inside a local stacking context (e.g. text over a hero image). */
    raised: '1',
    nav: '10',
    overlay: '20',
    /** The skip link, above everything when it has focus. */
    skipLink: '30',
  },
} as const;

type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : DeepPartial<T[K]> };

/**
 * Themes re-point colour roles for a region of the page. Apply one with the
 * `theme.inverse` mixin; every token and component inside picks up the new
 * values, so nothing needs an "on dark" variant.
 */
export const themes = {
  /** Dark brand surfaces: the home page's process section, the footer, toasts. */
  inverse: {
    bg: {
      canvas: palette.pine[800],
      surface: palette.pine[700],
      sunken: palette.pine[950],
      glass: alpha(palette.pine[900], 0.85),
    },
    text: {
      primary: alpha(palette.white, 0.92),
      strong: palette.white,
      muted: alpha(palette.white, 0.76),
      subtle: alpha(palette.white, 0.6),
      accent: palette.clay[200],
      link: palette.white,
    },
    border: {
      subtle: alpha(palette.white, 0.18),
      default: alpha(palette.white, 0.34),
      strong: alpha(palette.white, 0.62),
      control: alpha(palette.white, 0.6),
    },
    action: {
      primary: palette.sand[50],
      primaryHover: palette.white,
      onPrimary: palette.pine[700],
      ghostHover: alpha(palette.white, 0.1),
      selected: alpha(palette.white, 0.14),
    },
    accent: {
      default: palette.clay[200],
    },
    focus: {
      ring: palette.sand[50],
    },
  },
} as const satisfies Record<string, DeepPartial<typeof tokens.color>>;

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
export type Distance = keyof typeof tokens.distance;
export type ThemeName = keyof typeof themes;
