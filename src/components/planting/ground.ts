/** How high the ground stands at `share` of the width, in parts of the scene's height from the top. */
export const groundAt = (share: number) => 0.735 - 0.035 * Math.sin(share * 2.9 + 0.2) + 0.008 * Math.sin(share * 9);

const STEPS = 40;

/** The same line as the top of an SVG path, for a 100 by 100 view box. */
export const groundPath = () => {
  const points = Array.from({ length: STEPS + 1 }, (_, step) => {
    const share = step / STEPS;
    return `${(share * 100).toFixed(1)} ${(groundAt(share) * 100).toFixed(2)}`;
  });
  return `M${points.join('L')}V100H0Z`;
};
