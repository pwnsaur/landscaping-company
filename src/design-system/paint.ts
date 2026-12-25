import { palette } from './tokens';

/**
 * What the drawings are painted with, one set for each. A canvas can't read CSS variables, so these
 * are plain hex values, and unlike `tokens` they are not sent with the styles of every page.
 * Colours the stylesheets need too, like the hills and the grass, are in `tokens.color.scene`.
 */
export const paint = {
  /** The day that passes behind the walk on the projects page. It ends in `scene.dawn`, the sky of `Horizon`. */
  day: {
    /** Late morning under the trees. */
    shade: palette.meadow.shade,
    /** Afternoon sun. */
    sun: palette.meadow.afternoon,
  },
  /**
   * The garden that grows out of a plan on the home page (`components/garden`). It stands
   * on `themes.inverse.bg.canvas`.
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
  /** The garden in the making on the About page (`components/planting`). */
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
  /** What is beautiful in each of our jobs, in ink and watercolour on the service pages (`components/craft`). */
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
   * One tree through the year on the About page (`components/seasons`). Leaves go from the shaded to the lit side of the crown.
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
} as const;
