import { scrollPageTo as scrollTo } from '@/utils/test-utils';

import { isKeptPage, isRestoringPage, isReturningVisit, keepPage, notePage, onNewVisit } from '../pageReturn';

const goBackTo = (path: string, state: unknown = null) => {
  window.history.replaceState(state, '', path);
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

      goBackTo('/', home);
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
      goBackTo('/', home);
      open('/projects');
      jest.runAllTimers();

      expect(window.scrollTo).not.toHaveBeenCalled();
    });

    describe('a whole new page was opened in between, and the browser had kept this one', () => {
      const returnFromCache = (meanwhile = () => {}) => {
        open('/');
        scrollTo(4500);
        jest.runAllTimers();
        meanwhile();
        const shown = new Event('pageshow');
        Object.defineProperty(shown, 'persisted', { value: true });
        Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
        window.dispatchEvent(shown);
      };

      test('it stays where it was left, also when the browser puts it at its top afterwards', () => {
        returnFromCache();
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 4500);
        expect(isReturningVisit()).toBe(true);
        scrollTo(4500);
        jest.mocked(window.scrollTo).mockClear();

        scrollTo(1);
        jest.advanceTimersToNextFrame();
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 4500);

        // Nothing glides, and a page that can't be scrolled may be laid out differently.
        expect(root).not.toHaveAttribute('data-held');
      });

      test('its place is found again when the first frames were laid out for another screen', () => {
        let length = 8000;
        const lengthOf = jest.spyOn(root, 'scrollHeight', 'get').mockImplementation(() => length);
        const main = document.body.appendChild(document.createElement('main'));
        main.append(document.createElement('p'));
        // What the visitor was looking at is as long as the page, and stands further up while that is shorter.
        main.querySelector('p')!.getBoundingClientRect = () =>
          ({ top: -window.scrollY, bottom: length - window.scrollY, height: length }) as DOMRect;
        returnFromCache(() => { length = 4000; });
        expect(jest.mocked(window.scrollTo).mock.lastCall![1]).toBeLessThan(2500);

        length = 8000;
        jest.advanceTimersToNextFrame();
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 4500);
        main.remove();
        lengthOf.mockRestore();
      });

      /** Shown, put back in its place, and that long ago. */
      const returnedSince = (ms: number) => {
        returnFromCache();
        scrollTo(4500);
        jest.advanceTimersByTime(ms);
        jest.mocked(window.scrollTo).mockClear();
      };
      const keptPlace = () => {
        window.dispatchEvent(new Event('pagehide'));
        const places = JSON.parse(window.sessionStorage.getItem('page-places')!) as Record<string, { top: number }>;
        return places[(window.history.state as { visit: string }).visit]!.top;
      };

      test('a jump that comes late, as on a slower phone, is undone too', () => {
        returnedSince(300);
        // By then everything on the page moves again.
        expect(root).not.toHaveAttribute('data-restoring');
        scrollTo(1);
        jest.advanceTimersToNextFrame();
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 4500);
      });

      test('a jump is never remembered as the place, also when the page is left before it is undone', () => {
        returnedSince(300);
        scrollTo(1);
        expect(keptPlace()).toBe(4500);
        jest.advanceTimersToNextFrame();
        scrollTo(4500);
        jest.runAllTimers();
        expect(keptPlace()).toBe(4500);
      });

      test('after that the page may go anywhere, however late the last jump was undone', () => {
        returnedSince(395);
        scrollTo(1);
        jest.advanceTimersByTime(5);
        expect(window.scrollTo).toHaveBeenLastCalledWith(0, 4500);
        scrollTo(4500);
        jest.mocked(window.scrollTo).mockClear();

        jest.advanceTimersByTime(10);
        scrollTo(1);
        jest.runAllTimers();
        expect(window.scrollTo).not.toHaveBeenCalled();
        expect(keptPlace()).toBe(1);
      });

      test.each(['pointerdown', 'keydown'])('the visitor can move on at once: %s', (press) => {
        returnedSince(20);
        window.dispatchEvent(new Event(press));
        scrollTo(300);
        jest.runAllTimers();
        expect(window.scrollTo).not.toHaveBeenCalled();
        expect(keptPlace()).toBe(300);
      });

      test('a wheel is the visitor, also when it was turning as the page was left', () => {
        const turn = (timeStamp: number) =>
          window.dispatchEvent(Object.defineProperty(new Event('wheel'), 'timeStamp', { value: timeStamp }));
        returnFromCache(() => turn(1000));
        scrollTo(4500);
        jest.mocked(window.scrollTo).mockClear();
        for (let step = 1; step <= 40; step++) {
          turn(1000 + step * 16);
          scrollTo(4500 + step * 10);
          jest.advanceTimersByTime(16);
        }
        jest.runAllTimers();
        expect(window.scrollTo).not.toHaveBeenCalled();
        expect(keptPlace()).toBe(4900);
      });
    });

    describe('Back is pressed while the page is still gliding', () => {
      const returnHome = () => {
        open('/');
        scrollTo(4500);
        jest.runAllTimers();
        const home: unknown = window.history.state;
        open('/about');
        scrollTo(700);
        goBackTo('/', home);
        scrollTo(4500);
        notePage();
        jest.advanceTimersToNextFrame();
        jest.mocked(window.scrollTo).mockClear();
      };

      test('the page put back does not glide on', () => {
        returnHome();
        expect(root).toHaveAttribute('data-held');

        scrollTo(4540);
        jest.advanceTimersToNextFrame();
        // A jump is not enough on iPhones: a smooth scroll over the last pixel takes the place of the glide.
        expect(window.scrollTo).toHaveBeenNthCalledWith(1, 0, 4499);
        expect(window.scrollTo).toHaveBeenNthCalledWith(2, { top: 4500, behavior: 'smooth' });

        scrollTo(4500);
        jest.runAllTimers();
        expect(root).not.toHaveAttribute('data-held');
      });

      test('a glide that no scroll event has told of yet is noticed too', () => {
        open('/');
        scrollTo(4500);
        const home: unknown = window.history.state;
        open('/about');
        jest.advanceTimersByTime(1000);
        Object.defineProperty(window, 'scrollY', { value: 120, configurable: true });
        goBackTo('/', home);
        expect(root).toHaveAttribute('data-held');
      });

      test('the visitor can move on at once', () => {
        returnHome();
        window.dispatchEvent(new Event('pointerdown'));
        expect(root).not.toHaveAttribute('data-held');

        scrollTo(4540);
        jest.advanceTimersToNextFrame();
        expect(window.scrollTo).not.toHaveBeenCalled();
      });

      test('a page that was resting is not held', () => {
        open('/');
        scrollTo(4500);
        const home: unknown = window.history.state;
        open('/about');
        scrollTo(700);
        jest.advanceTimersByTime(1000);
        goBackTo('/', home);
        expect(root).not.toHaveAttribute('data-held');
      });
    });

    test('another address of the same page keeps its own place', () => {
      open('/projects?kategorija=a');
      scrollTo(1500);
      const filtered: unknown = window.history.state;
      // "Projects" in the menu: only the address changes, no page appears.
      window.history.pushState(null, '', '/projects');
      scrollTo(5000);
      open('/about');
      jest.advanceTimersByTime(1000);

      goBackTo('/projects?kategorija=a', filtered);
      notePage();
      expect(window.scrollTo).toHaveBeenLastCalledWith(0, 1500);
    });

    test('nothing is corrected when the browser got it right, or on a page opened anew', () => {
      open('/');
      scrollTo(4500);
      const home: unknown = window.history.state;
      open('/about');
      jest.advanceTimersByTime(1000);
      goBackTo('/', home);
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

  describe('what a visitor made of a page', () => {
    const start = jest.fn();
    let end: () => void;
    beforeEach(() => {
      start.mockClear();
      end = onNewVisit(start);
    });
    afterEach(() => end());

    test('begins anew on every page, also with the Back button', () => {
      window.history.pushState(null, '', '/about');
      notePage();
      expect(start).toHaveBeenCalledTimes(1);

      goBackTo('/projects/a');
      notePage();
      expect(start).toHaveBeenCalledTimes(2);
    });

    test('begins anew on a page the browser had kept', () => {
      window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
      expect(start).toHaveBeenCalledTimes(1);
    });

    test('stays in another language, until the next page', () => {
      keepPage();
      expect(isKeptPage()).toBe(true);
      window.history.pushState(null, '', '/en/projects/a');
      notePage();
      expect(start).not.toHaveBeenCalled();

      goBackTo('/projects');
      expect(isKeptPage()).toBe(false);
      notePage();
      expect(start).toHaveBeenCalledTimes(1);
    });
  });

  test('a step back on the same page (closing the photo viewer) is not a return', () => {
    goBackTo('/projects/a');
    expect(isReturningVisit()).toBe(false);
    expect(root).not.toHaveAttribute('data-restoring');
  });
});
