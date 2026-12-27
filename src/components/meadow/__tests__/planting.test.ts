import { setUpScreen } from '@/drawing/__mocks__/paper';
import { notePage } from '@/utils/pageReturn';

import { growMeadow } from '../engine';
import { drawPlants } from '../plants';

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

const start = () => {
  const { canvas, sizeTo } = screen.createCanvas(SIZE);
  canvas.getBoundingClientRect = () => new DOMRect(0, 0, SIZE.width, SIZE.height);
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
