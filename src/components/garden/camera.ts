/** A point on the ground, in metres. `x` runs to the right, `y` away from the viewer. */
export type Point = readonly [x: number, y: number];

export type View = {
  /** Turn around the garden, in radians. */
  turn: number;
  /** How steeply the camera looks down: 0 is level with the ground, π/2 straight from above. */
  tilt: number;
  /** Pixels per metre at the middle of the garden. */
  scale: number;
  /** Where the middle of the garden lands on the canvas. */
  centerX: number;
  centerY: number;
};

/** Metres to the camera. Far away, so the perspective is as gentle as in an architect's model. */
const DISTANCE = 95;

/**
 * Projects the garden onto the canvas. `at()` writes its answer to `x`, `y` and `scale` instead
 * of returning an object: thousands of points pass through here in every frame.
 */
export const createCamera = () => {
  let turnCos = 1;
  let turnSin = 0;
  let view: View = { turn: 0, tilt: Math.PI / 2, scale: 1, centerX: 0, centerY: 0 };

  const camera = {
    x: 0,
    y: 0,
    /** Pixels per metre at the last point. */
    scale: 1,
    /** How much of an upright height is visible: 0 from above, 1 from the side. */
    upright: 0,
    /** Sine of the tilt: how much of the ground's depth is visible. */
    overhead: 1,

    look(next: View) {
      view = next;
      turnCos = Math.cos(next.turn);
      turnSin = Math.sin(next.turn);
      camera.upright = Math.cos(next.tilt);
      camera.overhead = Math.sin(next.tilt);
    },

    at(x: number, y: number, height = 0) {
      const across = x * turnCos - y * turnSin;
      const away = x * turnSin + y * turnCos;
      const distance = away * camera.upright - height * camera.overhead;
      camera.scale = (view.scale * DISTANCE) / (DISTANCE + distance);
      camera.x = view.centerX + across * camera.scale;
      camera.y = view.centerY - (away * camera.overhead + height * camera.upright) * camera.scale;
    },

    /** Distance behind the middle of the garden. Things further away are drawn first. */
    depth: (x: number, y: number) => x * turnSin + y * turnCos,
  };

  return camera;
};

export type Camera = ReturnType<typeof createCamera>;
