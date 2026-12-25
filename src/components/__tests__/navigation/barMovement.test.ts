import { createBarMovement } from '@/components/navigation/barMovement';
import { beginWalk, endWalk } from '@/utils/pageWalk';

const HEIGHT = 73;
const PAGE = 8000;

/** What the browser makes of it: how far the bar stands above the top of the screen. */
const goneOf = (track: HTMLElement) => {
  const { height } = track.style;
  return height === '100%' ? 0 : Math.max(0, window.scrollY - (Number.parseFloat(height) - HEIGHT));
};

describe('the way the bar at the top moves', () => {
  let track: HTMLElement;
  let bar: HTMLElement;
  let movement: ReturnType<typeof createBarMovement>;
  let letGo: () => void;

  const scrollTo = (y: number) => {
    Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
    window.dispatchEvent(new Event('scroll'));
  };
  /** In steps, as a finger does it. */
  const scrollBy = (distance: number) => {
    const from = window.scrollY;
    for (let step = 1; step <= 8; step++) scrollTo(from + (distance * step) / 8);
  };
  const touch = (type: 'touchstart' | 'touchend') =>
    window.dispatchEvent(Object.assign(new Event(type), { touches: type === 'touchstart' ? [{}] : [] }));
  const rest = () => jest.advanceTimersByTime(1000);
  const gone = () => goneOf(track);

  beforeEach(() => {
    jest.useFakeTimers();
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: PAGE, configurable: true });
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    window.history.replaceState({ visit: 'first' }, '', '/');
    track = document.createElement('div');
    bar = track.appendChild(document.createElement('div'));
    bar.getBoundingClientRect = () => ({ height: HEIGHT }) as DOMRect;
    movement = createBarMovement();
    letGo = movement.attach(track, bar);
  });

  afterEach(() => {
    letGo();
    jest.useRealTimers();
    Reflect.deleteProperty(document.documentElement, 'scrollHeight');
  });

  test('goes away with the page and comes back with it, pixel by pixel', () => {
    scrollBy(40);
    expect(gone()).toBe(40);
    scrollBy(860);
    rest();
    // Nothing of a small step back, then exactly as far as the finger.
    scrollBy(-24);
    expect(gone()).toBe(HEIGHT);
    scrollBy(-30);
    expect(gone()).toBe(HEIGHT - 30);
    scrollBy(10);
    expect(gone()).toBe(HEIGHT - 20);
    scrollBy(-300);
    expect(gone()).toBe(0);
    // And it sets off at once when the visitor turns round.
    scrollBy(16);
    expect(gone()).toBe(16);
  });

  test('is a part of the page at its top, and lies over it further down', () => {
    const over = () => Number(bar.style.getPropertyValue('--over'));
    scrollBy(60);
    rest();
    // It may stay half scrolled away there, like the title below it.
    expect([gone(), over()]).toEqual([60, 0]);
    scrollBy(900);
    scrollBy(-300);
    expect(over()).toBe(1);
    scrollBy(-window.scrollY + HEIGHT / 2);
    expect(over()).toBeCloseTo(0.5);
    scrollTo(0);
    expect(over()).toBe(0);
  });

  test('does not stay halfway, but waits for the finger', () => {
    scrollBy(900);
    rest();
    touch('touchstart');
    scrollBy(-60);
    rest();
    expect(gone()).toBe(HEIGHT - 36);
    touch('touchend');
    rest();
    expect(gone()).toBe(0);

    // A little is no wish to see it go, or come.
    scrollBy(12);
    rest();
    expect(gone()).toBe(0);
    scrollBy(40);
    rest();
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
    scrollBy(-36);
    rest();
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
  });

  test('finishes the moment the browser says that the page has stopped', () => {
    scrollBy(900);
    rest();
    scrollBy(-70);
    window.dispatchEvent(new Event('scrollend'));
    expect(gone()).toBe(0);

    // Not while a finger still holds it.
    touch('touchstart');
    scrollBy(40);
    window.dispatchEvent(new Event('scrollend'));
    expect(gone()).toBe(40);
  });

  test('does not take the swing back at the end of a page for turning round', () => {
    const end = PAGE - window.innerHeight;
    scrollBy(end);
    rest();
    scrollBy(120);
    scrollBy(-120);
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
  });

  test('stays away while the page walks up by itself, also when the browser says so late', () => {
    scrollBy(3000);
    rest();
    beginWalk(1200);
    // The page has moved, and nobody has said so yet.
    Object.defineProperty(window, 'scrollY', { value: 2700, configurable: true });
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
    scrollBy(-300);
    window.dispatchEvent(new Event('scrollend'));
    scrollBy(-1200);
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
    endWalk();
    rest();
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);

    // The visitor turns round: it comes as always.
    scrollBy(-24);
    expect(gone()).toBe(HEIGHT);
    scrollBy(-30);
    expect(gone()).toBe(HEIGHT - 30);
  });

  test('stays away when the visitor stops the walk, and stays there when it was there', () => {
    scrollBy(3000);
    rest();
    beginWalk(1200);
    scrollBy(-600);
    touch('touchstart');
    endWalk();
    Object.defineProperty(window, 'scrollY', { value: 2350, configurable: true });
    scrollTo(2348);
    touch('touchend');
    rest();
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);

    scrollBy(-300);
    rest();
    expect(gone()).toBe(0);
    beginWalk(1200);
    scrollBy(-800);
    expect(gone()).toBe(0);
    endWalk();
  });

  test('a new page begins with it, and the keyboard keeps it', () => {
    scrollBy(900);
    rest();
    window.history.pushState({ visit: 'second' }, '', '/projects');
    movement.arrive();
    expect(gone()).toBe(0);

    scrollBy(400);
    rest();
    movement.pin(true);
    scrollBy(200);
    rest();
    expect(gone()).toBe(0);
    movement.pin(false);
    scrollBy(200);
    expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
  });
});
