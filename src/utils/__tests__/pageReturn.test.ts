import { isRestoringPage, isReturningVisit, keepPage, notePage } from '../pageReturn';

const goBackTo = (path: string) => {
  window.history.replaceState(null, '', path);
  window.dispatchEvent(new PopStateEvent('popstate'));
};
const root = document.documentElement;

describe('pageReturn', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    window.history.replaceState(null, '', '/projects/a');
    notePage();
    jest.runAllTimers();
  });
  afterEach(() => {
    jest.runAllTimers();
    window.dispatchEvent(new Event('pointerdown'));
    jest.useRealTimers();
  });

  test('a page that is put back holds still for a moment', () => {
    goBackTo('/projects');
    expect(isReturningVisit()).toBe(true);
    expect(isRestoringPage()).toBe(true);
    expect(root).toHaveAttribute('data-restoring');

    jest.runAllTimers();
    expect(isRestoringPage()).toBe(false);
    expect(root).not.toHaveAttribute('data-restoring');
  });

  describe('the place on the page', () => {
    const scrollTo = (top: number) => {
      Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
      window.dispatchEvent(new Event('scroll'));
    };
    const open = (path: string) => {
      window.history.pushState(null, '', path);
      notePage();
      scrollTo(0);
    };

    beforeEach(() => {
      window.scrollTo = jest.fn();
    });
    afterEach(() => scrollTo(0));

    test('a page that arrives after the browser has scrolled still opens where it was left', () => {
      open('/');
      scrollTo(4500);
      const home: unknown = window.history.state;
      open('/about');

      window.history.replaceState(home, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
      // The browser scrolls the page that is still there, and stops at its end.
      scrollTo(4111);
      jest.runAllTimers();
      notePage();

      expect(window.scrollTo).toHaveBeenCalledWith(0, 4500);
      expect(isRestoringPage()).toBe(true);
    });

    test('a link followed before the page arrives opens its page at the top', () => {
      open('/');
      scrollTo(4500);
      const home: unknown = window.history.state;
      open('/about');
      window.history.replaceState(home, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
      open('/projects');
      jest.runAllTimers();

      expect(window.scrollTo).not.toHaveBeenCalled();
    });

    test('nothing is corrected when the browser got it right, or on a page opened anew', () => {
      open('/');
      scrollTo(4500);
      const home: unknown = window.history.state;
      open('/about');
      window.history.replaceState(home, '', '/');
      window.dispatchEvent(new PopStateEvent('popstate'));
      scrollTo(4500);
      notePage();
      jest.runAllTimers();
      open('/');

      expect(window.scrollTo).not.toHaveBeenCalled();
    });
  });

  test('the next press starts something new', () => {
    goBackTo('/projects');
    window.dispatchEvent(new Event('pointerdown'));
    expect(isReturningVisit()).toBe(false);
  });

  test('the same page in another language stands still too', () => {
    keepPage();
    expect(isReturningVisit()).toBe(true);
    expect(isRestoringPage()).toBe(false);
  });

  test('a step back on the same page (closing the photo viewer) is not a return', () => {
    goBackTo('/projects/a');
    expect(isReturningVisit()).toBe(false);
    expect(root).not.toHaveAttribute('data-restoring');
  });
});
