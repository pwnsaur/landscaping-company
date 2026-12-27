import { clamp, releaseVelocity, type Sample, settlePath, staysStill } from '@/utils/movement';
import { isRestoringPage, shownVisit } from '@/utils/pageChange/pageReturn';
import { onWalk, walkingTo } from '@/utils/pageWalk';

/** So far up the page goes before the bar follows: reading a line again is no wish to go elsewhere. */
const SLACK = 24;
/** Share of the bar that has to have come, or gone, for it to go the rest of the way by itself. One press of an arrow key (40 px) is enough. */
const ENOUGH = 0.2;
/** Without a scroll event for so long (ms) the page has come to rest, in browsers that don't say so themselves. */
const REST_MS = 90;
/** In those that do, should they ever forget: a finger may lie still on the page, and nothing moves under it. */
const LONG_REST_MS = 1000;
/** How firmly it is drawn to its place without a finger (per second): most of the way in a quarter of a second. */
const SOFT_PULL = 16;
/** Let go at 1 px per ms a page glides on by about so many px. */
const GLIDE = 400;
/** Let go any slower (px per ms), an iPhone page simply stops. */
const SLOWEST_GLIDE = 0.3;

/** How many px of the bar were gone, by visit to a page (`pageReturn`), for Back and Forward. */
const goneBy = new Map<string, number>();

/**
 * Moves the bar at the top. While the page scrolls that is the browser's work, not ours: the bar is
 * a part of the page, scrolls away with it and comes back with it, exactly under the finger. It is
 * `sticky` in a track that reaches from the top of the page to the foot of the bar at `place`.
 * Further down the end of the track takes the bar along, further up it stays at the top of the screen.
 *
 * Left for us: to move `place` along while the bar can't be seen, or is all there, so that it sets off
 * the moment the visitor turns round; and to finish a move that was left halfway.
 *
 * All that is for a finger, which moves the page evenly. A wheel or a key moves it in leaps: a bar that
 * keeps to the page would be there, or gone, within a frame, or be left halfway after every small turn of
 * the wheel. So there it keeps to the screen and slides all the way by itself, once it is clear where the
 * visitor is going. At the top of the page it is a part of the page for everybody.
 */
export const createBarMovement = () => {
  let parts: { track: HTMLElement; bar: HTMLElement } | null = null;
  let height = 0;
  /** Where on the page the bar is. `Infinity`: at the top of the screen, whatever the page does. */
  let place = 0;
  /** What the browser was told last. Without a finger the bar keeps to the screen, or waits at the top of the page. */
  let kept = 0;
  /** Without a finger: where the visitor turned round, the furthest the page has been since the bar came or went. */
  let turn = 0;
  /** How far the page is scrolled. */
  let top = 0;
  let page = '';
  let isGoingUp = false;
  let isTouched = false;
  /** A finger moves the page, not a wheel, a trackpad or a key. */
  let isByFinger = false;
  let isPinned = false;
  let samples: Sample[] = [];
  let resting = 0;
  /** What is left of a move it makes by itself, on top of what the page does. */
  let flight: { from: number; to: number; at: (ms: number) => number; animation: Animation } | null = null;
  /** On its way out of sight while it keeps to the screen. */
  let isLeaving = false;

  /** An iPhone swings back from beyond the ends of a page: that is nobody turning round. */
  const readTop = () => {
    const { scrollHeight } = document.documentElement;
    return clamp(window.scrollY, 0, Math.max(0, scrollHeight - window.innerHeight));
  };
  /** The place just out of reach. While the page walks up by itself: out of reach all the way. */
  const tucked = () => Math.max(0, Math.min(top, walkingTo() ?? top) - height - SLACK);
  /** How many px it has gone up from the top of the screen. */
  const gone = () => clamp(top - place, 0, height + SLACK);
  /** The share of it that can be seen. */
  const shown = () => (height ? Math.max(0, 1 - gone() / height) : 1);

  const write = () => {
    if (!parts) return;
    kept = place;
    if (!isByFinger && place > 0) kept = isLeaving || shown() > 0 ? Infinity : 0;
    parts.track.style.height = kept === Infinity ? '100%' : `${kept + height}px`;
    // At the top of the page it is a part of it. From there on it lies over it, more and more.
    const over = height ? clamp(Math.min(kept, top) / height, 0, 1) : 0;
    parts.bar.style.setProperty('--over', String(Math.round(over * 100) / 100));
  };

  const note = () => {
    const visit = shownVisit();
    if (visit) goneBy.set(visit, gone());
  };

  const land = () => {
    flight?.animation.cancel();
    flight = null;
    isLeaving = false;
  };

  /** How far from the top of the screen it is seen now (px): above it, so 0 or less. */
  const seen = () => {
    if (!flight) return -clamp(top - kept, 0, height);
    const { from, to, at, animation } = flight;
    const flown = to + (from - to) * at(Number(animation.currentTime ?? 0));
    return flown - clamp(top - kept, 0, height + SLACK);
  };

  /** To another place, softly from where it is seen now. `speed`: how fast it is coming down (px per ms). */
  const goTo = (next: number, speed = 0) => {
    turn = top;
    // There, or on the way there already. While nobody could see it, it wasn't written down.
    if (next === place && !isLeaving) return write();
    const before = seen();
    const isStill = !parts || staysStill(parts.bar);
    land();
    place = next;
    // Away from the screen it can only go by itself, and until it is gone it has to be kept there.
    isLeaving = !isByFinger && !isStill && place > 0 && shown() === 0;
    write();
    note();
    const to = isLeaving ? -height : 0;
    const from = before + (isLeaving ? 0 : gone());
    if (!parts || isStill || Math.abs(from - to) < 1) {
      isLeaving = false;
      return write();
    }

    const velocity = (speed * 1000) / (from - to);
    const { at, places, duration } = settlePath(1, 0, velocity, isByFinger ? undefined : SOFT_PULL);
    const transform = places.map((share) => `translateY(${to + (from - to) * share}px)`);
    // It may begin a frame late, and we may hear a frame late that it is over: held at both ends, or the bar would flash.
    const animation = parts.bar.animate({ transform }, { duration, fill: 'both' });
    flight = { from, to, at, animation };
    animation.onfinish = () => {
      if (flight?.animation !== animation) return;
      land();
      write();
    };
  };

  /** Doesn't stay halfway, except at the top of the page, where it scrolls like everything else. */
  const settle = (speed = 0) => {
    if (isPinned || !isByFinger || place === 0) return;
    const share = shown();
    if (share > (isGoingUp ? ENOUGH : 1 - ENOUGH)) goTo(top, isGoingUp ? speed : 0);
    else goTo(tucked());
  };

  const rest = () => {
    window.clearTimeout(resting);
    if (!isTouched) settle();
  };

  const restSoon = () => {
    window.clearTimeout(resting);
    resting = window.setTimeout(rest, 'onscrollend' in window ? LONG_REST_MS : REST_MS);
  };

  /** Back and Forward: it is there, or not, the way it was when the visitor left that page. */
  const putBack = () => {
    land();
    samples = [];
    turn = top;
    const was = goneBy.get(shownVisit() ?? '') ?? 0;
    place = was ? Math.max(0, top - was) : Infinity;
    write();
  };

  /** The page has moved, and no finger did it. `last`: where it was before. */
  const slide = (last: number) => {
    // At the top of the page nothing keeps to the screen.
    const isThere = last > 0 && kept === Infinity && !isLeaving;
    const walk = walkingTo();
    if (isThere) turn = Math.min(turn, top);
    else turn = walk === undefined ? Math.max(turn, top) : Math.min(top, walk);

    place = isThere ? top : tucked();
    if (isThere && top - turn > SLACK && tucked() > 0) goTo(tucked());
    // Whoever has never left the top of the page finds it there, where it is a part of it.
    else if (!isThere && turn - top > SLACK && turn > height + SLACK) goTo(top);
    else write();
    note();
  };

  const handleScroll = ({ timeStamp }: Event) => {
    const last = top;
    top = readTop();
    if (isRestoringPage()) return putBack();
    if (isPinned) return write();
    if (!isByFinger) return slide(last);

    const wasSeen = shown() > 0;
    if (top !== last) isGoingUp = top < last;
    samples = [...samples.slice(-9), { x: 0, y: top, t: timeStamp }];
    place = clamp(Math.min(place, last), tucked(), top);
    // Out of sight nothing has to be right before the visitor turns round: reading on costs nothing.
    if (wasSeen || shown() > 0) write();
    note();
    restSoon();
  };

  /**
   * The page sets off by itself. That is nobody turning round, so a bar that is away stays away. It has to
   * know before the page moves: right after a tap an iPhone says nothing of scrolling for a while.
   */
  const handleWalk = () => {
    if (isPinned || shown() > 0) return;
    place = tucked();
    write();
  };

  /** From now on a finger moves the page, or no finger any more. The bar is all there, or it is away. */
  const handOver = (finger: boolean) => {
    if (finger === isByFinger) return;
    isByFinger = finger;
    if (!isPinned) goTo(place > 0 && shown() > 0 ? top : tucked());
  };
  const handleWheel = () => handOver(false);

  const handleTouch = ({ type, touches, timeStamp }: TouchEvent) => {
    isTouched = touches.length > 0;
    handOver(true);
    if (type === 'touchstart' || isTouched) return;
    // Let go. A page that glides on takes the bar with it, otherwise it goes by itself, at that speed.
    const speed = Math.abs(releaseVelocity(samples, timeStamp).y);
    const left = height * (isGoingUp ? 1 - shown() : shown());
    if (speed < SLOWEST_GLIDE || speed * GLIDE < left) settle(speed);
    else restSoon();
  };

  return {
    /** Takes charge of the bar. Returns a way to let go of it. */
    attach: (track: HTMLElement, bar: HTMLElement) => {
      parts = { track, bar };
      page = window.location.pathname;
      top = readTop();
      turn = top;
      const measure = () => {
        height = bar.getBoundingClientRect().height;
        write();
      };
      measure();
      // A page opened further down (reloaded) has no bar there yet, and nothing moves by itself.
      if (isRestoringPage()) putBack();
      else place = tucked();
      write();

      const touches = ['touchstart', 'touchend', 'touchcancel'] as const;
      window.addEventListener('scroll', handleScroll, { passive: true });
      window.addEventListener('wheel', handleWheel, { passive: true });
      // On an iPhone also the only word of a finger that caught the page while it was gliding.
      window.addEventListener('scrollend', rest);
      window.addEventListener('resize', measure);
      touches.forEach((type) => window.addEventListener(type, handleTouch, { passive: true }));
      const ignoreWalks = onWalk(handleWalk);
      return () => {
        window.clearTimeout(resting);
        window.removeEventListener('scroll', handleScroll);
        window.removeEventListener('wheel', handleWheel);
        window.removeEventListener('scrollend', rest);
        window.removeEventListener('resize', measure);
        touches.forEach((type) => window.removeEventListener(type, handleTouch));
        ignoreWalks();
        land();
        parts = null;
      };
    },
    /** Another page may have appeared: a new one always begins with the bar. */
    arrive: () => {
      if (page === window.location.pathname) return;
      page = window.location.pathname;
      // What was under the finger may be gone, and with it the end of the touch.
      isTouched = false;
      if (isRestoringPage()) putBack();
      else if (!isPinned) goTo(top);
    },
    /**
     * The keyboard is in the bar: it is there until the keyboard has left it. At once, because the browser
     * scrolls the page to whatever has the focus and can't be seen.
     */
    pin: (pinned: boolean) => {
      if (pinned === isPinned) return;
      isPinned = pinned;
      land();
      place = pinned ? Infinity : top;
      turn = top;
      write();
      note();
    },
  };
};
