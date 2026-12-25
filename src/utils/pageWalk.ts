/**
 * The page walks somewhere by itself, because the visitor pressed a step beside the garden. What answers
 * scrolling can ask here, because a page that walks up is no visitor who turned round.
 */
let goal: number | undefined;
const listeners = new Set<() => void>();

/** How far down the page the walk goes (px). `undefined`: nobody but the visitor moves it. */
export const walkingTo = () => goal;

/** The page sets off. Listeners hear of it before it has moved. */
export const beginWalk = (to: number) => {
  goal = to;
  for (const listener of listeners) listener();
};

export const endWalk = () => {
  goal = undefined;
};

/** Tells about every walk that begins. Returns what stops it. */
export const onWalk = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
