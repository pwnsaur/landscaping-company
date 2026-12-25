import {
  clampZoom,
  panLimits,
  releaseVelocity,
  rubberBand,
  thumbnailPose,
  zoomAround,
  zoomLevels,
} from '../geometry';

/** Numbers that follow "(", "," or a space: skips the "3" in translate3d. */
const numbers = (value: string) =>
  [...value.matchAll(/(?<=[(,\s])-?[\d.]+(?:e-?\d+)?/g)].map((match) => Number(match[0]));

const parse = (pose: { transform: string; clipPath: string }) => {
  const [x, y, , scale] = numbers(pose.transform) as [number, number, number, number];
  const [top, right, bottom, left, radius] = numbers(pose.clipPath) as [number, number, number, number, number];
  return { x, y, scale, top, right, bottom, left, radius };
};

describe('thumbnailPose', () => {
  const frame = { left: 136, top: 64, width: 1008, height: 672 };

  test('a thumbnail of the same proportions: moved and scaled onto it, nothing cropped', () => {
    const thumbnail = { left: 846, top: 307, width: 387, height: 258 };
    const pose = parse(thumbnailPose(thumbnail, thumbnail, frame, 8));

    expect(pose.scale).toBeCloseTo(387 / 1008);
    // Centre of the frame lands on the centre of the thumbnail.
    expect(pose.x).toBeCloseTo(846 + 387 / 2 - (136 + 1008 / 2));
    expect(pose.y).toBeCloseTo(307 + 258 / 2 - (64 + 672 / 2));
    expect([pose.top, pose.right, pose.bottom, pose.left].map(Math.round)).toEqual([0, 0, 0, 0]);
    // Corners are drawn before scaling, so they are larger by the scale.
    expect(pose.radius).toBeCloseTo(8 / pose.scale);
  });

  test('a 3:2 thumbnail of a wider photo crops its sides', () => {
    const wide = { left: 0, top: 0, width: 1200, height: 600 };
    const thumbnail = { left: 100, top: 100, width: 300, height: 200 };
    const pose = parse(thumbnailPose(thumbnail, thumbnail, wide, 0));

    // Covers the thumbnail: the height decides the scale.
    expect(pose.scale).toBeCloseTo(200 / 600);
    // 300px of the 400px-wide scaled photo show: 50px (150 frame px) hidden on each side.
    expect(pose.left).toBeCloseTo(150);
    expect(pose.right).toBeCloseTo(150);
    expect(pose.top).toBeCloseTo(0);
  });

  test('a hover-enlarged thumbnail image is clipped to the thumbnail box', () => {
    const visible = { left: 100, top: 100, width: 300, height: 200 };
    const enlarged = { left: 94, top: 96, width: 312, height: 208 };
    const pose = parse(thumbnailPose(enlarged, visible, { left: 0, top: 0, width: 900, height: 600 }, 0));

    expect(pose.scale).toBeCloseTo(312 / 900);
    expect(pose.left).toBeCloseTo(6 / pose.scale);
    expect(pose.top).toBeCloseTo(4 / pose.scale);
  });
});

describe('releaseVelocity', () => {
  const drag = [0, 16, 32, 48].map((t) => ({ x: -t, y: 0, t }));

  test('is the speed of the finger as it lets go', () => {
    expect(releaseVelocity(drag, 50)).toEqual({ x: -1, y: 0 });
  });

  test('is zero after the finger rested, so a drag is not mistaken for a flick', () => {
    expect(releaseVelocity(drag, 900)).toEqual({ x: 0, y: 0 });
  });
});

describe('zoom', () => {
  const frame = { width: 1000, height: 600 };
  const stage = { width: 1200, height: 800 };

  test('zoomAround keeps the anchor point still', () => {
    const anchor = { x: 200, y: -100 };
    const start = { scale: 1, x: 0, y: 0 };
    const zoomed = zoomAround(start, 2.5, anchor);
    // The photo point under the anchor before…
    const photoPoint = { x: (anchor.x - start.x) / start.scale, y: (anchor.y - start.y) / start.scale };
    // …is still under it after.
    expect(photoPoint.x * zoomed.scale + zoomed.x).toBeCloseTo(anchor.x);
    expect(photoPoint.y * zoomed.scale + zoomed.y).toBeCloseTo(anchor.y);
  });

  test('pan limits: none until the photo is larger than the stage', () => {
    expect(panLimits(frame, stage, 1)).toEqual({ x: 0, y: 0 });
    expect(panLimits(frame, stage, 2)).toEqual({ x: 400, y: 200 });
  });

  test('clampZoom keeps scale in range and edges off-screen', () => {
    expect(clampZoom({ scale: 0.6, x: 50, y: 50 }, frame, stage, 4)).toEqual({ scale: 1, x: 0, y: 0 });
    expect(clampZoom({ scale: 9, x: 5000, y: -5000 }, frame, stage, 4)).toEqual({
      scale: 4,
      x: 1400,
      y: -800,
    });
  });

  test('rubberBand gives way partly past its limits', () => {
    expect(rubberBand(50, 0, 100)).toBe(50);
    expect(rubberBand(200, 0, 100, 0.3)).toBe(130);
    expect(rubberBand(-100, 0, 100, 0.5)).toBe(-50);
  });

  test('zoomLevels: double-tap goes to natural size, within 2–3×', () => {
    expect(zoomLevels(1920, 1100).toggle).toBe(2);
    expect(zoomLevels(1920, 375).toggle).toBe(3);
    expect(zoomLevels(4000, 1600).toggle).toBe(2.5);
  });
});
