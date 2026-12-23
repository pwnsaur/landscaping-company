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

  it('draws every other picture on a 120 Hz screen and loses no time', () => {
    const { canvas, ctx } = createCanvas();
    const show = play();
    openStage(canvas, ctx, show);
    setVisible(true);
    for (let index = 0; index < 120; index += 1) nextFrame(1000 / 120);
    expect(show.step).toHaveBeenCalledTimes(60);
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
