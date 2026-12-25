import { staysStill } from '@/components/navigation/drawerMovement';
import { tokens } from '@/design-system';

const { duration, easing } = tokens.motion;
const TRAVEL_MS = Number.parseFloat(duration.slower);

/** How far an element is from its own place at this moment. */
const awayBy = (element: HTMLElement) => {
  const [x = 0, y = 0] = getComputedStyle(element).translate.split(' ').map((part) => Number.parseFloat(part) || 0);
  return { x, y };
};

const widthOf = (element: HTMLElement) => Number.parseFloat(getComputedStyle(element).width) || 0;

const stop = (element: HTMLElement) => element.getAnimations().forEach((animation) => animation.cancel());

const run = (element: HTMLElement, from: Keyframe, to: Keyframe, curve: string) =>
  element.animate([from, to], { duration: TRAVEL_MS, easing: curve });

type Row = {
  /** What can be swiped sideways on phones. */
  shelf: HTMLElement;
  /** All options side by side, inside it. */
  options: HTMLElement;
  /** The fill behind the chosen option. */
  fill: HTMLElement;
};

/**
 * Another option was chosen. One movement: the fill sets off for it, and on phones the row follows
 * more slowly until the option stands in the middle, so the eye can go along. Both are put in
 * their new places at once and only shown on the way there, so a finger that swipes the row
 * meanwhile has nothing to fight with. Chosen again on the way, they go on from where they are.
 */
export const travel = ({ shelf, options, fill }: Row, to: HTMLElement, from?: HTMLElement | null) => {
  const moves = from && !staysStill(fill);
  const rowAway = moves ? awayBy(options).x : 0;
  const fillAway = moves ? awayBy(fill) : { x: 0, y: 0 };
  const isUnderWay = moves && fill.getAnimations().length > 0;
  const fillWidth = moves ? widthOf(isUnderWay ? fill : from) : 0;

  const before = shelf.scrollLeft;
  if (shelf.scrollWidth > shelf.clientWidth) {
    shelf.scrollLeft = options.offsetLeft + to.offsetLeft - (shelf.clientWidth - to.offsetWidth) / 2;
  }
  if (!moves) return;

  stop(fill);
  stop(options);
  const x = from.offsetLeft - to.offsetLeft + fillAway.x;
  const y = from.offsetTop - to.offsetTop + fillAway.y;
  run(
    fill,
    { translate: `${x}px ${y}px`, width: `${fillWidth}px` },
    { translate: '0px 0px', width: `${widthOf(to)}px` },
    easing.emphasized
  );

  const rowBy = shelf.scrollLeft - before + rowAway;
  if (Math.abs(rowBy) >= 1) run(options, { translate: `${rowBy}px 0px` }, { translate: '0px 0px' }, easing.settle);
};
