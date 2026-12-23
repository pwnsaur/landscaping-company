/**
 * Where the robin is. It comes when the work has been quiet for a while, sits on the spade, looks
 * around, and leaves when somebody comes too near. After some time it is back.
 */
export type Robin = {
  /** 0 = out of sight, 1 = on the spade. */
  near: number;
  isFlying: boolean;
  /** 1 looks to the right, -1 to the left. */
  facing: 1 | -1;
};

const FLIGHT_MS = 1500;
const FIRST_VISIT_MS = 3400;
const AWAY_MS = 9000;

const easeInOut = (value: number) => value * value * (3 - 2 * value);

export const createRobin = ({ isThere = false }: { isThere?: boolean } = {}) => {
  /** When it sets off for the spade, and when it leaves again. */
  let comesAt = isThere ? -FLIGHT_MS : FIRST_VISIT_MS;
  let leavesAt = Infinity;

  return {
    /** Somebody is close. Only a bird that sits can be startled. */
    startle: (now: number) => {
      if (leavesAt !== Infinity || now < comesAt + FLIGHT_MS) return;
      leavesAt = now;
    },
    at: (now: number): Robin => {
      if (now > leavesAt + FLIGHT_MS + AWAY_MS) {
        comesAt = now;
        leavesAt = Infinity;
      }
      const coming = Math.min(1, Math.max(0, (now - comesAt) / FLIGHT_MS));
      const leaving = Math.min(1, Math.max(0, (now - leavesAt) / FLIGHT_MS));
      const isFlying = (coming > 0 && coming < 1) || (leaving > 0 && leaving < 1);
      // Sitting, it turns its head at uneven intervals.
      const looksBack = Math.sin(now * 0.00061) + Math.sin(now * 0.00107 + 2) > 0.55;

      return {
        near: leaving > 0 ? 1 - easeInOut(leaving) : easeInOut(coming),
        isFlying,
        facing: leaving > 0 ? -1 : isFlying || !looksBack ? 1 : -1,
      };
    },
  };
};
