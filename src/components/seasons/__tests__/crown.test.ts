import { setUpScreen } from '@/drawing/__mocks__/paper';

import { drawYear } from '../engine';

const SIZE = { width: 600, height: 424 };

/** All canvas pixels in the memory, beside those of the drawing itself. */
const inMemory = (all: HTMLCanvasElement[], drawing: HTMLCanvasElement) =>
  all.filter((canvas) => canvas !== drawing).reduce((sum, { width, height }) => sum + width * height, 0);

describe('the foliage of the tree', () => {
  const screen = setUpScreen();

  it('is in the memory only for the seasons in view, and only as large as the crown', () => {
    const { canvas } = screen.createCanvas(SIZE);
    let year = 0;
    const close = drawYear(canvas, () => year);
    screen.setVisible(true);
    let most = 0;
    for (; year < 3; year += 0.05) {
      screen.goOn(400, 40);
      most = Math.max(most, inMemory(screen.all(), canvas));
    }
    // Two seasons of four sheets each; twelve of the size of the drawing would be 12.
    expect(most / (canvas.width * canvas.height)).toBeLessThan(4);
    screen.goOn(4000, 100);
    expect(inMemory(screen.all(), canvas)).toBeLessThan((canvas.width * canvas.height) * 2);
    close();
    expect(inMemory(screen.all(), canvas)).toBe(0);
  });

  it('is there at once in every season for somebody who asked for less motion', () => {
    screen.keepStill();
    const { canvas } = screen.createCanvas(SIZE);
    let year = 0;
    const close = drawYear(canvas, () => year);
    const sheets = () => screen.paperOf(canvas).marks.filter(([what]) => what === 'drawImage').length;
    expect(sheets()).toBe(4);
    year = 1;
    window.dispatchEvent(new Event('scroll'));
    expect(sheets()).toBe(4);
    year = 3;
    window.dispatchEvent(new Event('scroll'));
    expect(sheets()).toBe(0);
    close();
  });
});
