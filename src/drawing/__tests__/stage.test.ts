import { openStage } from '@/drawing/stage';

import { setUpScreen } from '../__mocks__/paper';

const { createCanvas, setVisible, goOn, waiting } = setUpScreen();
const nextFrame = (ms: number) => goOn(ms, ms);

/** A canvas of 300 x 200 on a very sharp screen. */
const setUp = () => {
  window.devicePixelRatio = 3;
  const { canvas, sizeTo } = createCanvas({ width: 300, height: 200 });
  return { canvas, sizeTo, ctx: canvas.getContext('2d')! };
};

const play = () => ({ onSize: jest.fn(), step: jest.fn(), draw: jest.fn() });

describe('openStage', () => {
  it('sizes the canvas, no sharper than two pixels per point, and draws at once', () => {
    const { canvas, ctx } = setUp();
    const show = play();
    openStage(canvas, ctx, show);
    expect([canvas.width, canvas.height]).toEqual([600, 400]);
    expect(show.onSize).toHaveBeenCalledWith({ width: 300, height: 200, ratio: 2 });
    expect(show.draw).toHaveBeenCalledTimes(1);
    expect(waiting()).toBe(0);
  });

  it('is a little less sharp where the canvas would grow too heavy', () => {
    const { canvas, sizeTo, ctx } = setUp();
    sizeTo({ width: 2560, height: 1440 });
    openStage(canvas, ctx, play());
    expect(canvas.width * canvas.height).toBeLessThanOrEqual(8_000_000);
    expect(canvas.width / 2560).toBeGreaterThan(1.4);
    expect(canvas.width / canvas.height).toBeCloseTo(16 / 9, 2);
  });

  it('gives its memory back when it is closed', () => {
    const { canvas, ctx } = setUp();
    openStage(canvas, ctx, play()).close();
    expect(canvas.width).toBe(0);
  });

  it('runs only while it is on screen, and a long absence is a short step', () => {
    const { canvas, ctx } = setUp();
    const show = play();
    const { close } = openStage(canvas, ctx, show);
    setVisible(true);
    nextFrame(16);
    expect(show.step).toHaveBeenLastCalledWith(16, 16);
    nextFrame(5000);
    expect(show.step).toHaveBeenLastCalledWith(100, 5016);
    setVisible(false);
    expect(waiting()).toBe(0);
    setVisible(true);
    close();
    expect(waiting()).toBe(0);
  });

  it.each([[60, 60], [90, 90], [100, 100], [120, 60], [144, 72]])('on a screen of %i Hz draws %i pictures a second, evenly, and loses no time', (hertz, pictures) => {
    const { canvas, ctx } = setUp();
    const show = play();
    openStage(canvas, ctx, show);
    setVisible(true);
    for (let index = 0; index < hertz; index += 1) nextFrame(1000 / hertz);
    expect(show.step).toHaveBeenCalledTimes(pictures);
    expect(show.step.mock.calls.reduce((sum, [ms]) => sum + ms, 0)).toBeCloseTo(1000);
  });

  it('stops when the drawing says that nothing moves any more', () => {
    const { canvas, ctx } = setUp();
    const show = { ...play(), step: () => false };
    openStage(canvas, ctx, show);
    setVisible(true);
    nextFrame(16);
    expect(show.draw).toHaveBeenCalledTimes(2);
    expect(waiting()).toBe(0);
  });

  it('draws once without motion, and again when the size changes', () => {
    const { canvas, sizeTo, ctx } = setUp();
    const show = play();
    openStage(canvas, ctx, { ...show, isStill: true });
    setVisible(true);
    expect(waiting()).toBe(0);
    sizeTo({ width: 300, height: 200 });
    expect(show.draw).toHaveBeenCalledTimes(1);
    sizeTo({ width: 500, height: 200 });
    expect(show.onSize).toHaveBeenLastCalledWith({ width: 500, height: 200, ratio: 2 });
    expect(show.draw).toHaveBeenCalledTimes(2);
  });
});
