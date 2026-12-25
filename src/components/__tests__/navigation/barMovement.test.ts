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

  describe('under a finger', () => {
    beforeEach(() => {
      touch('touchstart');
      touch('touchend');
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

  });

  describe('without a finger', () => {
    const PASSED = 1000;
    /** Every slide the browser was asked for: from where to where (px), and a way to let time pass in it. */
    let slides: { from: number; to: number; animation: { currentTime: number; onfinish?: () => void } }[];

    /** A browser that can slide things. */
    const withSlides = () => {
      slides = [];
      const placeOf = (transform?: string) => Number(/-?[\d.]+(?=px)/.exec(transform ?? '')?.[0]);
      bar.animate = jest.fn((frames: { transform: string[] }) => {
        const animation = { currentTime: 0, cancel: jest.fn() };
        slides.push({ from: placeOf(frames.transform[0]), to: placeOf(frames.transform.at(-1)), animation });
        return animation;
      }) as unknown as typeof bar.animate;
    };
    const isHeld = () => track.style.height === '100%';

    test('comes and goes all the way in one slide, however far the page leaps', () => {
      scrollBy(900);
      withSlides();
      scrollTo(800);
      expect(slides).toMatchObject([{ from: -HEIGHT, to: 0 }]);
      // The page goes on: it keeps to the screen, and nothing begins anew.
      scrollTo(700);
      expect(isHeld()).toBe(true);
      expect(slides).toHaveLength(1);
      slides[0]?.animation.onfinish?.();

      scrollTo(PASSED);
      expect(slides[1]).toMatchObject({ from: 0, to: -HEIGHT });
      // Kept on the screen until it has gone, out of reach afterwards.
      expect(isHeld()).toBe(true);
      expect(bar.style.getPropertyValue('--over')).toBe('1');
      slides[1]?.animation.onfinish?.();
      expect(gone()).toBe(PASSED);
      expect(slides).toHaveLength(2);
    });

    test('turns round on the way without a jump', () => {
      scrollBy(900);
      withSlides();
      scrollTo(800);
      slides[0]!.animation.currentTime = 60;
      scrollTo(900);
      expect(slides[1]?.from).toBeGreaterThan(-HEIGHT + 5);
      expect(slides[1]?.from).toBeLessThan(-5);
      expect(slides[1]?.to).toBe(-HEIGHT);
      // The end of a slide that was broken off says nothing.
      slides[0]?.animation.onfinish?.();
      expect(isHeld()).toBe(true);
      slides[1]!.animation.currentTime = 60;
      scrollTo(800);
      expect(slides[2]?.from).toBeLessThan(slides[1]!.from);
      expect(slides[2]?.to).toBe(0);
    });

    test('small turns of the wheel add up, and nothing is left halfway', () => {
      scrollBy(900);
      const notch = (distance: number) => {
        scrollTo(window.scrollY + distance);
        window.dispatchEvent(new Event('scrollend'));
        rest();
      };
      notch(-12);
      notch(-12);
      expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
      notch(-12);
      expect(gone()).toBe(0);
      notch(12);
      notch(12);
      expect(gone()).toBe(0);
      notch(12);
      expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
    });

    test('is a part of the page at its top', () => {
      const over = () => Number(bar.style.getPropertyValue('--over'));
      scrollTo(60);
      expect([gone(), over()]).toEqual([60, 0]);
      scrollTo(20);
      expect(gone()).toBe(20);
      scrollTo(900);
      expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
      // It came from further down: all there, and a part of the page again once that has arrived.
      scrollTo(50);
      expect(gone()).toBe(0);
      expect(over()).toBeCloseTo(50 / HEIGHT);
      scrollTo(0);
      scrollTo(30);
      expect([gone(), over()]).toEqual([30, 0]);
    });

    test('stays away while the page walks up by itself, and comes when the visitor turns round', () => {
      scrollBy(3000);
      beginWalk(1200);
      scrollBy(-1800);
      endWalk();
      expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
      scrollBy(-40);
      expect(gone()).toBe(0);

      beginWalk(600);
      scrollBy(-500);
      endWalk();
      expect(gone()).toBe(0);
    });

    test('a finger and a wheel take turns', () => {
      scrollBy(900);
      scrollBy(-300);
      touch('touchstart');
      expect(gone()).toBe(0);
      scrollBy(12);
      expect(gone()).toBe(12);
      touch('touchend');
      rest();
      expect(gone()).toBe(0);
      window.dispatchEvent(new Event('wheel'));
      scrollBy(16);
      expect(gone()).toBe(0);
      scrollBy(16);
      expect(gone()).toBeGreaterThanOrEqual(HEIGHT);
    });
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
