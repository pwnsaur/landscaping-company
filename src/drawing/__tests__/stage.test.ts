import { openStage } from '@/drawing/stage';

let frames: FrameRequestCallback[] = [];
let time = 0;
let setVisible: (isIntersecting: boolean) => void;
let resized: () => void;

/** Lets the screen show its next picture `ms` later. */
const nextFrame = (ms: number) => {
  time += ms;
  const due = frames;
  frames = [];
  for (const run of due) run(time);
};

const createCanvas = () => {
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'clientWidth', { value: 300, configurable: true });
  Object.defineProperty(canvas, 'clientHeight', { value: 200, configurable: true });
  return { canvas, ctx: { setTransform: jest.fn() } as unknown as CanvasRenderingContext2D };
};

beforeEach(() => {
  frames = [];
  time = 0;
  jest.spyOn(performance, 'now').mockImplementation(() => time);
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => frames.push(run));
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {
    frames = [];
  });
  window.devicePixelRatio = 3;
  global.IntersectionObserver = class {
    constructor(callback: IntersectionObserverCallback) {
      setVisible = (isIntersecting) =>
        callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof IntersectionObserver;
  global.ResizeObserver = class {
    constructor(callback: ResizeObserverCallback) {
      resized = () => callback([], this as unknown as ResizeObserver);
    }
    observe() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

afterEach(() => jest.restoreAllMocks());

const play = () => ({ onSize: jest.fn(), step: jest.fn(), draw: jest.fn() });

describe('openStage', () => {
  it('sizes the canvas, no sharper than two pixels per point, and draws at once', () => {
    const { canvas, ctx } = createCanvas();
    const show = play();
    openStage(canvas, ctx, show);
    expect([canvas.width, canvas.height]).toEqual([600, 400]);
    expect(show.onSize).toHaveBeenCalledWith({ width: 300, height: 200, ratio: 2 });
    expect(show.draw).toHaveBeenCalledTimes(1);
    expect(frames).toHaveLength(0);
  });

  it('is a little less sharp where the canvas would grow too heavy', () => {
    const { canvas, ctx } = createCanvas();
    Object.defineProperty(canvas, 'clientWidth', { value: 2560 });
    Object.defineProperty(canvas, 'clientHeight', { value: 1440 });
    openStage(canvas, ctx, play());
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(8_000_000);
    expect(canvas.width / 2560).toBeGreaterThan(1.4);
    expect(canvas.width / canvas.height).toBeCloseTo(16 / 9, 2);
  });

  it('gives its memory back when it is closed', () => {
    const { canvas, ctx } = createCanvas();
    openStage(canvas, ctx, play()).close();
    expect(canvas.width).toBe(0);
  });

  it('runs only while it is on screen, and a long absence is a short step', () => {
    const { canvas, ctx } = createCanvas();
    const show = play();
    const { close } = openStage(canvas, ctx, show);
    setVisible(true);
    nextFrame(16);
    expect(show.step).toHaveBeenLastCalledWith(16, 16);
    nextFrame(5000);
    expect(show.step).toHaveBeenLastCalledWith(100, 5016);
    setVisible(false);
    expect(frames).toHaveLength(0);
    setVisible(true);
    close();
    expect(frames).toHaveLength(0);
  });

  it.each([[60, 60], [90, 90], [100, 100], [120, 60], [144, 72]])('on a screen of %i Hz draws %i pictures a second, evenly, and loses no time', (hertz, pictures) => {
    const { canvas, ctx } = createCanvas();
    const show = play();
    openStage(canvas, ctx, show);
    setVisible(true);
    for (let index = 0; index < hertz; index += 1) nextFrame(1000 / hertz);
    expect(show.step).toHaveBeenCalledTimes(pictures);
    expect(show.step.mock.calls.reduce((sum, [ms]) => sum + ms, 0)).toBeCloseTo(1000);
  });

  it('stops when the drawing says that nothing moves any more', () => {
    const { canvas, ctx } = createCanvas();
    const show = { ...play(), step: () => false };
    openStage(canvas, ctx, show);
    setVisible(true);
    nextFrame(16);
    expect(show.draw).toHaveBeenCalledTimes(2);
    expect(frames).toHaveLength(0);
  });

  it('draws once without motion, and again when the size changes', () => {
    const { canvas, ctx } = createCanvas();
    const show = play();
    openStage(canvas, ctx, { ...show, isStill: true });
    setVisible(true);
    expect(frames).toHaveLength(0);
    resized();
    expect(show.draw).toHaveBeenCalledTimes(1);
    Object.defineProperty(canvas, 'clientWidth', { value: 500 });
    resized();
    expect(show.onSize).toHaveBeenLastCalledWith({ width: 500, height: 200, ratio: 2 });
    expect(show.draw).toHaveBeenCalledTimes(2);
  });
});
