import { setUpScreen } from '@/drawing/__mocks__/paper';
import { notePage } from '@/utils/pageChange/pageReturn';

import { growMeadow } from '../engine';
import { drawPlants, reachOf } from '../plants';

jest.mock('../plants', () => ({ ...jest.requireActual('../plants'), drawPlants: jest.fn() }));

const screen = setUpScreen();
const SIZE = { width: 390, height: 300 };

const point = (type: string, x: number, y: number) => {
  const event = new MouseEvent(type, { clientX: x, clientY: y, bubbles: true });
  Object.defineProperty(event, 'isPrimary', { value: true });
  window.dispatchEvent(event);
};

// Always the same flower: by chance it can be so short that the pointer passes above its stem.
beforeEach(() => {
  jest.spyOn(Math, 'random').mockReturnValue(0.5);
  notePage();
});

const start = (size = SIZE) => {
  const { canvas, sizeTo } = screen.createCanvas(size);
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, size.width, size.height);
  const close = growMeadow(canvas, 'hero');
  screen.setVisible(true);
  return { sizeTo, close };
};

const press = (x: number, y: number) => {
  point('pointerdown', x, y);
  point('pointerup', x, y);
};

/** The visitor's own flowers are drawn last. */
const newest = () => jest.mocked(drawPlants).mock.lastCall![1].at(-1)!;

describe('a flower the visitor planted', () => {
  test('goes on growing when the size changes', () => {
    const { sizeTo, close } = start();
    screen.goOn(5000, 100);
    press(200, 150);
    screen.goOn(400, 100);
    const { growth } = newest();
    expect(growth).toBeGreaterThan(0);
    expect(growth).toBeLessThan(0.9);

    sizeTo({ width: 320, height: 240 });
    expect(newest().growth).toBeCloseTo(growth);
    screen.goOn(4000, 100);
    expect(newest().growth).toBe(1);
    close();
  });

  test('is gone from a meadow that stays when the page changes', () => {
    const { close } = start();
    screen.goOn(5000, 100);
    /** What is drawn last: the visitor's flowers, or the front of the meadow when there are none. */
    const last = () => jest.mocked(drawPlants).mock.lastCall![1];
    const front = last().length;
    press(200, 150);
    screen.goOn(100, 50);
    expect(last()).toHaveLength(1);

    notePage();
    expect(last()).toHaveLength(front);
    close();
  });

  test('answers a pointer that brushes past, like its neighbours', () => {
    const { close } = start();
    press(200, 150);
    screen.goOn(5000, 100);
    expect(newest().plant.push).toBe(0);

    point('pointermove', 180, 250);
    point('pointermove', 200, 250);
    screen.goOn(100, 50);
    expect(newest().plant.push).toBeGreaterThan(0);
    close();
  });
});

describe.each([
  ['a phone', { width: 390, height: 844 }],
  ['a phone held sideways', { width: 844, height: 390 }],
  ['a tablet', { width: 820, height: 1180 }],
  ['a laptop', { width: 1280, height: 800 }],
  ['a large screen', { width: 1920, height: 1080 }],
])('how tall a planted flower gets on %s', (_, size) => {
  /** Many flowers, side by side in the low part of the meadow, each with its own chance. */
  const plantRow = (pressedAt: number) =>
    Array.from({ length: 12 }, (_, index) => {
      jest.mocked(Math.random).mockReturnValue((index + 0.5) / 12);
      press(size.width * (0.2 + index * 0.02), size.height * (1 - pressedAt));
      screen.goOn(100, 50);
      const [, , { scale }] = jest.mocked(drawPlants).mock.lastCall!;
      return reachOf(newest().plant, scale) / size.height;
    });
  const average = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;

  test('a press high up gives a taller one, but never one that towers over the meadow', () => {
    const { close } = start(size);
    screen.goOn(5000, 100);
    const low = plantRow(0.04);
    const high = plantRow(0.95);
    close();

    expect(average(high)).toBeGreaterThan(average(low) * 1.15);
    // The meadow is about a fifth of the canvas high there.
    expect(Math.max(...high)).toBeLessThan(0.32);
    expect(Math.min(...low)).toBeGreaterThan(0.08);
  });

  test('presses in the sky do not end in a row', () => {
    const { close } = start(size);
    screen.goOn(5000, 100);
    const heights = plantRow(0.95);
    close();

    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.02);
  });
});

test('flower heads are painted once, whatever the size, and given back at the end', () => {
  const painted: HTMLCanvasElement[] = [];
  const createElement = document.createElement.bind(document);
  const { sizeTo, close } = (() => {
    jest.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const element = createElement(tag);
      if (element instanceof HTMLCanvasElement) painted.push(element);
      return element;
    });
    return start();
  })();
  const { length } = painted;
  sizeTo({ width: 320, height: 240 });
  sizeTo(SIZE);
  expect(painted).toHaveLength(length);

  close();
  // The first is the meadow's own canvas, made by the test.
  expect(painted.slice(1).filter(({ width }) => width > 0)).toEqual([]);
});
