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
                  isIntersecting: top < SCREEN * 0.86,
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

test('a leaf unfolds when its point has come up the screen, and stays', () => {
  const [first, second] = show();
  report({ target: first, top: 1200 }, { target: second, top: 1300 });
  expect([first, second].map(isUnfolded)).toEqual([false, false]);

  report({ target: first, top: 640 });
  expect([first, second].map(isUnfolded)).toEqual([true, false]);

  report({ target: first, top: 790 });
  expect(isUnfolded(first)).toBe(true);
});

test('what is on the screen when the page opens unfolds without a scroll, one after another', () => {
  const [first, second] = show();
  report({ target: first, top: 700 }, { target: second, top: 750 });
  expect([first, second].map(isUnfolded)).toEqual([true, true]);
  expect(second.style.getPropertyValue('--unfold-after')).toBe('110ms');
});

test('low on the screen it waits', () => {
  const [first] = show();
  report({ target: first, top: 1200 });
  report({ target: first, top: 740 });
  expect(isUnfolded(first)).toBe(false);
});

test('on a page put back by the Back button nothing waits', () => {
  isReturning = true;
  show();
  expect(margin).toBeUndefined();
});
