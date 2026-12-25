/**
 * The story of the section, told by one number: `progress` is 0 when the section takes over the
 * screen and 1 when it lets go. Below 0 it is still on its way in. Every drawing step reads its
 * own share of it with `during`.
 */
export const STEP_STARTS = [0, 0.19, 0.46, 0.8] as const;

/** Where the story comes to rest when a step is pressed: what the step tells about can be seen. */
export const STEP_RESTS = [0.12, 0.43, 0.77, 0.97] as const;

export const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Starts and ends gently. */
export const smooth = (share: number) => share * share * (3 - 2 * share);

/** Arrives quickly and settles. */
export const settle = (share: number) => 1 - (1 - share) ** 3;

/** How far `progress` is through the part between `from` and `to`: 0 before it, 1 after. */
export const during = (progress: number, from: number, to: number) => clamp01((progress - from) / (to - from));

/** The step on show and how far it is, as one number: 1.5 is halfway through the second of four. */
export const storyAt = (progress: number) =>
  STEP_STARTS.reduce<number>((story, start, index) => story + during(progress, start, STEP_STARTS[index + 1] ?? 1), 0);

/** The share of item `index` out of `count` when they start one after another and overlap. */
export const inTurn = (share: number, index: number, count: number, overlap = 0.35) => {
  const length = overlap + (1 - overlap) / count;
  const start = (index / count) * (1 - overlap);
  return clamp01((share - start) / length);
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
  const mix = (key: 'turn' | 'tilt' | 'zoom') => from[key] + (to[key] - from[key]) * share;
  return { turn: mix('turn'), tilt: mix('tilt'), zoom: mix('zoom') };
};
