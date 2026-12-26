import { fireEvent, render } from '@/utils/test-utils';

import { canWarmImages, warmImage } from '../../utils/imageWarmup';
import SiteWarmup from '../SiteWarmup';

const prefetch = jest.fn();
const router = { prefetch };

jest.mock('../../i18n/navigation', () => ({
  ...jest.requireActual('../../i18n/navigation'),
  useRouter: () => router,
}));
jest.mock('../../utils/imageWarmup', () => ({ canWarmImages: jest.fn(), warmImage: jest.fn() }));
jest.mock('../../utils/whenIdle', () => ({
  whenIdleAfterLoad: (callback: () => void) => {
    callback();
    return () => {};
  },
}));

/** Something has arrived over the network. */
let arrive = () => {};
const disconnect = jest.fn();

const paths = ['/services', '/about'];
const images = [
  { src: '/first.jpg', preset: 'cardLarge' as const },
  { src: '/second.jpg', preset: 'cardLarge' as const },
];
const fetched = () => [
  ...prefetch.mock.calls.map(([path]) => path),
  ...jest.mocked(warmImage).mock.calls.map(([image]) => image.src),
];
const firstOnes = ['/services', '/first.jpg'];
const pass = (ms: number) => jest.advanceTimersByTimeAsync(ms);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  jest.mocked(canWarmImages).mockReturnValue(true);
  jest.mocked(warmImage).mockResolvedValue();
  window.PerformanceObserver = class {
    constructor(callback: () => void) {
      arrive = callback;
    }
    observe() {}
    disconnect = disconnect;
  } as unknown as typeof PerformanceObserver;
});

afterEach(() => jest.useRealTimers());

describe('SiteWarmup', () => {
  it('fetches a page and a photo at a time, until all are there', async () => {
    render(<SiteWarmup paths={paths} images={images} />);
    expect(fetched()).toEqual([]);

    await pass(300);
    expect(fetched()).toEqual(firstOnes);
    await pass(5000);
    expect(fetched()).toEqual(['/services', '/about', '/first.jpg', '/second.jpg']);
    expect(disconnect).toHaveBeenCalled();
  });

  it('waits while something else is still arriving', async () => {
    render(<SiteWarmup paths={paths} images={images} />);
    for (let i = 0; i < 5; i += 1) {
      await pass(200);
      arrive();
    }
    expect(fetched()).toEqual([]);
    await pass(300);
    expect(fetched()).toEqual(firstOnes);
  });

  it('leaves the line to the page a visitor has just pressed, then goes on', async () => {
    render(<SiteWarmup paths={paths} images={images} />);
    await pass(200);
    fireEvent.click(document.body);
    await pass(500);
    arrive();
    await pass(1400);
    expect(fetched()).toEqual([]);
    await pass(200);
    expect(fetched()).toEqual(firstOnes);
  });

  it('doesn’t start the next photo before the last one is there', async () => {
    let finish = () => {};
    jest.mocked(warmImage).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    render(<SiteWarmup paths={[]} images={images} />);
    await pass(300);
    arrive();
    await pass(5000);
    expect(fetched()).toEqual(['/first.jpg']);
    finish();
    await pass(300);
    expect(fetched()).toEqual(['/first.jpg', '/second.jpg']);
  });

  it('goes on without a photo that never comes', async () => {
    jest.mocked(warmImage).mockReturnValueOnce(new Promise(() => {}));
    render(<SiteWarmup paths={paths} images={images} />);
    await pass(300);
    expect(fetched()).toEqual(firstOnes);
    await pass(10_000);
    expect(fetched()).toEqual(['/services', '/about', '/first.jpg', '/second.jpg']);
  });

  it('stops when it is taken away, also in the middle of a photo', async () => {
    let finish = () => {};
    jest.mocked(warmImage).mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const { unmount } = render(<SiteWarmup paths={paths} images={images} />);
    await pass(300);
    unmount();
    finish();
    await pass(5000);
    expect(fetched()).toEqual(firstOnes);
  });

  it('keeps the rest for when the line is back', async () => {
    const onLine = jest.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(<SiteWarmup paths={paths} images={images} />);
    await pass(5000);
    expect(fetched()).toEqual([]);
    onLine.mockReturnValue(true);
    await pass(300);
    expect(fetched()).toEqual(firstOnes);
    onLine.mockRestore();
  });

  it('fetches nothing for a visitor who saves data', async () => {
    jest.mocked(canWarmImages).mockReturnValue(false);
    render(<SiteWarmup paths={paths} images={images} />);
    await pass(5000);
    expect(fetched()).toEqual([]);
  });
});
