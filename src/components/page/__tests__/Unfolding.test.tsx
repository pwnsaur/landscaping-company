import { act, render, screen } from '@testing-library/react';

import Unfolding from '../Unfolding';

let isReturning = false;
jest.mock('../../../utils/pageReturn', () => ({ isReturningVisit: () => isReturning }));

const SCREEN = 800;
let report: (...points: { target: HTMLElement; top: number }[]) => void;
let margin: string | undefined;

beforeEach(() => {
  isReturning = false;
  margin = undefined;
  window.innerHeight = SCREEN;
  window.scrollY = 0;
  jest.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(5000);
  global.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback, options: IntersectionObserverInit = {}) {
      margin = options.rootMargin;
      report = (...points) =>
        act(() =>
          callback(
            points.map(
              ({ target, top }) =>
                ({
                  target,
                  isIntersecting: top < SCREEN * 0.82,
                  boundingClientRect: { top, bottom: top + 40 },
                }) as unknown as IntersectionObserverEntry
            ),
            this as unknown as IntersectionObserver
          )
        );
    }
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});

afterEach(() => jest.restoreAllMocks());

const show = () => {
  render(
    <Unfolding>
      <ul>
        <li>first</li>
        <li>second</li>
      </ul>
    </Unfolding>
  );
  return [screen.getByText('first'), screen.getByText('second')] as const;
};

const isUnfolded = (point: HTMLElement) => point.dataset.unfolded !== undefined;

const scrollTo = (top: number) =>
  act(() => {
    window.scrollY = top;
    window.dispatchEvent(new Event('scroll'));
  });

test('nothing unfolds before the visitor scrolls, however high on the screen it is', () => {
  const [first, second] = show();
  report({ target: first, top: 300 }, { target: second, top: 350 });
  expect([first, second].map(isUnfolded)).toEqual([false, false]);

  scrollTo(10);
  expect(isUnfolded(first)).toBe(false);

  scrollTo(60);
  expect([first, second].map(isUnfolded)).toEqual([true, true]);
  expect(second.style.getPropertyValue('--unfold-after')).toBe('110ms');
});

test('a leaf unfolds when its point has come up the screen, and stays', () => {
  const [first, second] = show();
  report({ target: first, top: 1200 }, { target: second, top: 1300 });
  scrollTo(100);
  report({ target: first, top: 740 });
  expect([first, second].map(isUnfolded)).toEqual([false, false]);

  report({ target: first, top: 640 });
  expect([first, second].map(isUnfolded)).toEqual([true, false]);

  report({ target: first, top: 790 });
  expect(isUnfolded(first)).toBe(true);
});

test('a page loaded anew in the middle still waits for the visitor', () => {
  jest.spyOn(document, 'readyState', 'get').mockReturnValue('loading');
  const [first] = show();
  report({ target: first, top: 300 });
  scrollTo(2000);
  act(() => void window.dispatchEvent(new Event('load')));
  expect(isUnfolded(first)).toBe(false);

  scrollTo(2100);
  expect(isUnfolded(first)).toBe(true);
});

test('where there is nothing to scroll nothing waits', () => {
  jest.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(SCREEN);
  const [first] = show();
  report({ target: first, top: 300 });
  expect(isUnfolded(first)).toBe(true);
});

test('on a page put back by the Back button nothing waits', () => {
  isReturning = true;
  show();
  expect(margin).toBeUndefined();
});

test('around titles that open a page it waits for the title, not for the photo above it', () => {
  const observe = jest.spyOn(global.IntersectionObserver.prototype, 'observe');
  render(
    <Unfolding points='h3'>
      <ul>
        <li>
          photo
          <h3>title</h3>
        </li>
      </ul>
    </Unfolding>
  );
  expect(observe.mock.calls).toEqual([[screen.getByRole('heading')]]);
});
