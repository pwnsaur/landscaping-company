/** A colour at a place down a section: a share of its height, moved by some rem. */
export type Stop = { at: number; rem?: number; colour: string };

/** What a section with a background of its own tells the scrollbar beside it (`components/BesideBar`). */
export const besideBar = (stops: Stop[]) => ({ 'data-beside-bar': JSON.stringify(stops) });

/** The same stops as the section's background. */
export const gradientOf = (stops: Stop[]) =>
  `linear-gradient(${stops
    .map(({ at, rem = 0, colour }) => `${colour} calc(${at * 100}% + ${rem}rem)`)
    .join(', ')})`;

/**
 * The colour `y` pixels down a section of this height. `transparent` shows what is `under` the
 * section.
 */
export const colourAt = (stops: Stop[], y: number, height: number, rem: number, under: string): string => {
  const solid = (colour: string) => (colour === 'transparent' ? under : colour);
  const places = stops.map((stop) => ({ y: stop.at * height + (stop.rem ?? 0) * rem, colour: solid(stop.colour) }));
  const next = places.findIndex((place) => place.y > y);
  if (next === -1) return places.at(-1)?.colour ?? under;
  const to = places[next]!;
  const from = places[next - 1];
  if (!from || from.colour === to.colour) return to.colour;
  const share = Math.round(((y - from.y) / (to.y - from.y)) * 100);

  return `color-mix(in srgb, ${to.colour} ${share}%, ${from.colour})`;
};
