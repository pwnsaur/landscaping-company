import { clamp, during, mix, smooth } from '@/drawing/ease';

/**
 * The story of the section, told by one number: `progress` is 0 when the section takes over the
 * screen and 1 when it lets go. Below 0 it is still on its way in. Every drawing step reads its
 * own share of it with `during`.
 */
export const STEP_STARTS = [0, 0.19, 0.46, 0.8] as const;

/** Where the story comes to rest when a step is pressed: what the step tells about can be seen. */
export const STEP_RESTS = [0.12, 0.43, 0.77, 0.97] as const;

/** The step on show and how far it is, as one number: 1.5 is halfway through the second of four. */
export const storyAt = (progress: number) =>
  STEP_STARTS.reduce<number>((story, start, index) => story + during(progress, start, STEP_STARTS[index + 1] ?? 1), 0);

/** The share of item `index` out of `count` when they start one after another and overlap. */
export const inTurn = (share: number, index: number, count: number, overlap = 0.35) => {
  const length = overlap + (1 - overlap) / count;
  const start = (index / count) * (1 - overlap);
  return clamp((share - start) / length);
};

type Shot = { at: number; turn: number; tilt: number; zoom: number };

const degrees = (value: number) => (value * Math.PI) / 180;

/** Where the camera is at each moment: over the plot, straight above the plan, down into the garden. */
const SHOTS: readonly Shot[] = [
  { at: -0.35, turn: degrees(-34), tilt: degrees(30), zoom: 0.9 },
  { at: 0.1, turn: degrees(-22), tilt: degrees(41), zoom: 0.98 },
  { at: 0.27, turn: 0, tilt: degrees(90), zoom: 1 },
  { at: 0.45, turn: 0, tilt: degrees(90), zoom: 1 },
  { at: 0.7, turn: degrees(20), tilt: degrees(42), zoom: 0.98 },
  { at: 1, turn: degrees(33), tilt: degrees(29), zoom: 0.96 },
];

export const shotAt = (progress: number): Omit<Shot, 'at'> => {
  const upcoming = SHOTS.findIndex(({ at }) => at >= progress);
  const next = upcoming < 0 ? SHOTS.length - 1 : Math.max(1, upcoming);
  const [from, to] = [SHOTS[next - 1]!, SHOTS[next]!];
  const share = smooth(during(progress, from.at, to.at));
  return { turn: mix(from.turn, to.turn, share), tilt: mix(from.tilt, to.tilt, share), zoom: mix(from.zoom, to.zoom, share) };
};

type Span = readonly [from: number, to: number];

/** When each thing on the plot begins and is done, in `progress`. What goes again has a line of its own. */
export const WHEN = {
  // On the way in: an empty plot, a model of the house, the ground as a surveyor sees it
  plotArrives: [-0.34, -0.1],
  outlineDrawn: [-0.3, 0],
  houseArrives: [-0.3, -0.05],
  houseOutlineDrawn: [-0.3, -0.02],
  oldTreesArrive: [-0.24, -0.02],
  contoursDrawn: [-0.22, 0.02],
  ridgeDrawn: [-0.1, 0.02],

  // The first visit
  walk: [-0.08, 0.17],
  surveyLeaves: [0.17, 0.25],

  // The plan
  planDrawn: [0.23, 0.43],
  measuresDrawn: [0.28, 0.4],
  planDetails: [0.32, 0.45],
  measuresLeave: [0.45, 0.52],
  houseLinesLeave: [0.5, 0.58],
  outlineLeaves: [0.52, 0.66],
  houseStrokesLeave: [0.52, 0.66],
  planLeaves: [0.52, 0.68],

  // The works
  lawn: [0.47, 0.64],
  houseBuilt: [0.47, 0.62],
  houseShadow: [0.5, 0.64],
  paving: [0.5, 0.76],
  pond: [0.54, 0.66],
  beds: [0.55, 0.7],
  shrubs: [0.56, 0.76],
  trees: [0.57, 0.82],
  flowers: [0.62, 0.86],
  fire: [0.7, 0.78],
  lamps: [0.7, 0.8],
  benches: [0.72, 0.8],

  // The years after, and the evening
  years: [0.78, 1],
  evening: [0.85, 0.97],
} as const satisfies Record<string, Span>;

/** How far something is: 0 before its time, 1 after it. `later` puts it off. */
export const shareOf = (progress: number, [from, to]: Span, later = 0) => during(progress, from + later, to + later);

/** What a picture of the garden depends on, beside the camera. */
export type Moment = {
  progress: number;
  /** Since the page was opened, for what sways and flickers. */
  seconds: number;
  /** No wind and no flicker. */
  isStill: boolean;
  /** 0 by day, 1 when the lights are on. */
  evening: number;
  /** 0 when it has just been planted, 1 some years later. */
  years: number;
};
