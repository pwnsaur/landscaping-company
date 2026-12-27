import { clamp, smooth } from '@/drawing/ease';

/**
 * Where the robin is. It sets off as the scene appears, sits on the spade, looks around, and leaves
 * when somebody comes too near. After some time it is back.
 */
export type Robin = {
  /** 0 = out of sight, 1 = on the spade. */
  near: number;
  isFlying: boolean;
  /** 1 looks to the right, -1 to the left. */
  facing: 1 | -1;
};

const FLIGHT_MS = 1500;
/** Soon: on a phone people scroll on after two or three seconds, and by then it should sit there. */
const FIRST_VISIT_MS = 400;
const AWAY_MS = 9000;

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
      const coming = clamp((now - comesAt) / FLIGHT_MS);
      const leaving = clamp((now - leavesAt) / FLIGHT_MS);
      const isFlying = (coming > 0 && coming < 1) || (leaving > 0 && leaving < 1);
      // Sitting, it turns its head at uneven intervals.
      const looksBack = Math.sin(now * 0.00061) + Math.sin(now * 0.00107 + 2) > 0.55;

      return {
        near: leaving > 0 ? 1 - smooth(leaving) : smooth(coming),
        isFlying,
        facing: leaving > 0 ? -1 : isFlying || !looksBack ? 1 : -1,
      };
    },
  };
};
