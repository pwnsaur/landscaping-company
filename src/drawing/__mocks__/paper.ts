/**
 * Paper for tests: a canvas that writes down what is drawn on it, and a screen whose time only goes on
 * when the test says so. A real canvas swallows mistakes (a line to NaN is simply not drawn), so here
 * they are collected in `mistakes`.
 */
type Mark = readonly [what: string, ...values: unknown[]];

/** Where a call's radii are: a real canvas throws when one is negative. */
const RADII: Record<string, readonly number[]> = { arc: [2], ellipse: [2, 3], createRadialGradient: [2, 5] };
const COLOR = /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|rgba?\([\d.\s,/%]+\)|[a-z]+)$/i;

export type Paper = {
  /** The picture as it is now: everything since the canvas was last wiped. */
  marks: Mark[];
  /** Everything ever drawn, counted. */
  count: () => number;
  mistakes: string[];
  /** How many `save`s still wait for their `restore`. */
  depth: () => number;
};

const createPaper = (canvas: HTMLCanvasElement): Paper & { ctx: CanvasRenderingContext2D } => {
  const marks: Mark[] = [];
  const mistakes: string[] = [];
  const state: Record<string, unknown> = { canvas, globalAlpha: 1, globalCompositeOperation: 'source-over' };
  const saved: Record<string, unknown>[] = [];
  let count = 0;

  const mark = (...parts: Mark) => {
    count += 1;
    marks.push(parts);
  };

  const checkColor = (where: string, color: unknown) => {
    if (typeof color === 'string' && !COLOR.test(color)) mistakes.push(`${where}: ${color}`);
  };

  const gradient = () => ({
    addColorStop: (at: number, color: string) => {
      mark('addColorStop', at, color);
      if (!(at >= 0 && at <= 1)) mistakes.push(`addColorStop at ${at}`);
      checkColor('addColorStop', color);
    },
  });

  const call = (name: string) => (...values: unknown[]) => {
    if (name === 'clearRect') marks.length = 0;
    mark(name, ...values.map((value) => (value instanceof HTMLCanvasElement ? `${value.width}x${value.height}` : value)));
    if (values.some((value) => typeof value === 'number' && !Number.isFinite(value))) mistakes.push(`${name}(${values.join(', ')})`);
    if (RADII[name]?.some((index) => (values[index] as number) < 0)) mistakes.push(`${name} with a negative radius`);
    if (name === 'save') saved.push({ ...state });
    if (name === 'restore') {
      const before = saved.pop();
      if (before) Object.assign(state, before);
      else mistakes.push('restore without save');
    }
    if (name.startsWith('create')) return gradient();
  };

  const ctx = new Proxy(state, {
    get: (_, name: string) => (name in state ? state[name] : (state[name] = call(name))),
    set: (_, name: string, value) => {
      mark(name, typeof value === 'object' ? 'gradient' : value);
      if (typeof value === 'number' && !Number.isFinite(value)) mistakes.push(`${name} = ${value}`);
      if (name.endsWith('Style')) checkColor(name, value);
      state[name] = value;
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;

  return { ctx, marks, count: () => count, mistakes, depth: () => saved.length };
};

type Size = { width: number; height: number };

/** Call it once in a test file. Every test starts with an empty screen at time 0. */
export const setUpScreen = () => {
  let now = 0;
  let frames = new Map<number, FrameRequestCallback>();
  let lastId = 0;
  let papers = new Map<HTMLCanvasElement, ReturnType<typeof createPaper>>();
  let show: ((isIntersecting: boolean) => void)[] = [];
  let resize: (() => void)[] = [];
  let isStill = false;

  beforeEach(() => {
    now = 0;
    frames = new Map();
    papers = new Map();
    show = [];
    resize = [];
    isStill = false;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    jest.spyOn(window, 'requestAnimationFrame').mockImplementation((run) => {
      frames.set((lastId += 1), run);
      return lastId;
    });
    jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => void frames.delete(id));
    jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (this: HTMLCanvasElement) {
      if (!papers.has(this)) papers.set(this, createPaper(this));
      return papers.get(this)!.ctx as never;
    });
    window.matchMedia = ((query: string) => ({ matches: isStill && query.includes('reduced-motion') })) as typeof window.matchMedia;
    window.devicePixelRatio = 2;
    global.Path2D = class {} as unknown as typeof Path2D;
    global.IntersectionObserver = class {
      constructor(callback: IntersectionObserverCallback) {
        show.push((isIntersecting) => callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver));
      }
      observe() {}
      disconnect() {}
    } as unknown as typeof IntersectionObserver;
    global.ResizeObserver = class {
      constructor(callback: ResizeObserverCallback) {
        resize.push(() => callback([], this as unknown as ResizeObserver));
      }
      observe() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });

  afterEach(() => jest.restoreAllMocks());

  return {
    /** The visitor asked for less motion. */
    keepStill: () => {
      isStill = true;
    },
    createCanvas: ({ width, height }: Size) => {
      const canvas = document.createElement('canvas');
      const sizeTo = (size: Size) => {
        Object.defineProperty(canvas, 'clientWidth', { value: size.width, configurable: true });
        Object.defineProperty(canvas, 'clientHeight', { value: size.height, configurable: true });
      };
      sizeTo({ width, height });
      document.body.append(canvas);
      return {
        canvas,
        sizeTo: (size: Size) => {
          sizeTo(size);
          for (const run of resize) run();
        },
      };
    },
    /** What has been drawn on it so far; a canvas nobody asked for a context has nothing. */
    paperOf: (canvas: HTMLCanvasElement): Paper => papers.get(canvas) ?? { marks: [], count: () => 0, mistakes: [], depth: () => 0 },
    /** Every canvas there is, also the ones that are painted once and only copied from. */
    all: () => [...papers.keys()],
    setVisible: (isVisible: boolean) => {
      for (const run of show) run(isVisible);
    },
    /** Time goes on, one picture of the screen after another. */
    goOn: (ms: number, frame = 20) => {
      for (const end = now + ms; now < end; ) {
        now = Math.min(end, now + frame);
        const due = frames;
        frames = new Map();
        for (const run of due.values()) run(now);
      }
    },
    /** How many pictures are asked for: 0 when nothing moves. */
    waiting: () => frames.size,
  };
};
