import { act, render } from '@testing-library/react';
import { useRef } from 'react';

import useDrawing, { lazyEngine } from '../useDrawing';

let isReturning = false;
jest.mock('../../utils/pageChange/pageReturn', () => ({ isReturningVisit: () => isReturning }));

const SCREEN = 800;
/** Tells the observer where the upper edge of the canvas is, measured from the top of the screen. */
let comeTo: (top: number) => Promise<void>;

beforeEach(() => {
  isReturning = false;
  window.innerHeight = SCREEN;
  jest.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  global.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback, { rootMargin = '0px' }: IntersectionObserverInit = {}) {
      const below = parseFloat(rootMargin.split(' ')[2] ?? '0');
      comeTo = (top) =>
        act(async () =>
          callback(
            [
              {
                isIntersecting: top < SCREEN + below,
                boundingClientRect: { top, bottom: top + 300 },
              } as IntersectionObserverEntry,
            ],
            this as unknown as IntersectionObserver
          )
        );
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
});

afterEach(() => jest.restoreAllMocks());

const show = (rootMargin?: string, load = async () => 'engine') => {
  const start = jest.fn();
  const engine = lazyEngine(load);
  const Drawing = () => {
    const ref = useRef<HTMLCanvasElement>(null);
    useDrawing(ref, engine, (_, __, isBack) => void start(isBack), { rootMargin });
    return <canvas ref={ref} />;
  };
  const { unmount } = render(<Drawing />);
  return Object.assign(start, { leave: unmount });
};

describe('useDrawing', () => {
  it('starts at the first glimpse', async () => {
    const start = show();
    await comeTo(SCREEN + 10);
    expect(start).not.toHaveBeenCalled();
    await comeTo(SCREEN - 10);
    expect(start).toHaveBeenCalledWith(false);
  });

  it('waits until the drawing has come up the screen when asked to', async () => {
    const start = show('0px 0px -240px 0px');
    await comeTo(SCREEN - 100);
    expect(start).not.toHaveBeenCalled();
    await comeTo(SCREEN - 250);
    expect(start).toHaveBeenCalledWith(false);
  });

  it('is there at once, however low, on a page that is put back', async () => {
    isReturning = true;
    const start = show('0px 0px -240px 0px');
    await comeTo(SCREEN - 100);
    expect(start).toHaveBeenCalledWith(true);
  });

  it('asks again for its code when the line is back', async () => {
    const load = jest.fn(async () => 'engine').mockRejectedValueOnce(new Error('offline'));
    const start = show('0px', load);
    await comeTo(SCREEN - 10);
    expect(start).not.toHaveBeenCalled();
    await act(async () => window.dispatchEvent(new Event('online')));
    expect(start).toHaveBeenCalledTimes(1);
  });

  it('asks for nothing once the page is left', async () => {
    const load = jest.fn(async () => 'engine').mockRejectedValue(new Error('offline'));
    const start = show('0px', load);
    await comeTo(SCREEN - 10);
    start.leave();
    await act(async () => window.dispatchEvent(new Event('online')));
    expect(load).toHaveBeenCalledTimes(1);
  });
});
