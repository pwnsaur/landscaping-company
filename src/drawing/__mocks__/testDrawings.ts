import { setUpScreen } from './paper';

export type Drawing = {
  name: string;
  size: { width: number; height: number };
  /** Starts it and gives what stops it, as the component does. */
  open: (canvas: HTMLCanvasElement) => (() => void) | undefined;
  /** Finished once and at rest. Everything else goes on moving in the wind. */
  comesToRest?: boolean;
  /** With less motion there is nothing to see. */
  isAirOnly?: boolean;
};

const SECONDS = 12;

/** What every drawing on the site has to hold to. One file for each engine, so they are tried side by side. */
export const testDrawings = (drawings: Drawing[]) => {
  const screen = setUpScreen();

  const start = ({ size, open }: Drawing) => {
    const { canvas, sizeTo } = screen.createCanvas(size);
    const close = open(canvas);
    screen.setVisible(true);
    return { canvas, sizeTo, close };
  };

  const mistakes = () => screen.all().flatMap((canvas) => [...new Set(screen.paperOf(canvas).mistakes)]);

  const picture = (canvas: HTMLCanvasElement) => screen.paperOf(canvas).marks;

  describe.each(drawings)('$name', (drawing) => {
    test('draws from its first moment to long after its last without a mistake', () => {
      const { canvas, close } = start(drawing);
      // Closely while it changes most, then only now and then.
      screen.goOn(4000, 80);
      screen.goOn((SECONDS - 4) * 1000, 100);
      expect(mistakes()).toEqual([]);
      expect(screen.paperOf(canvas).depth()).toBe(0);
      expect(picture(canvas).length).toBeGreaterThan(20);
      expect(screen.waiting()).toBe(drawing.comesToRest ? 0 : 1);
      close?.();
    });

    test('is the same picture at the same moment, every time', () => {
      const pictures = [0, 1].map(() => {
        const { canvas, close } = start(drawing);
        screen.goOn(3000, 100);
        close?.();
        return JSON.stringify(picture(canvas));
      });
      // Not `toEqual`: with thousands of strokes it takes seconds to say that they are the same.
      expect(pictures[1] === pictures[0]).toBe(true);
    });

    test('leaves nothing running or listening when it is closed', () => {
      let listeners: [type: string, listener: unknown][] = [];
      for (const target of [window, HTMLCanvasElement.prototype] as EventTarget[]) {
        jest.spyOn(target, 'addEventListener').mockImplementation((...added) => void listeners.push([added[0], added[1]]));
        jest.spyOn(target, 'removeEventListener').mockImplementation((...removed) => {
          listeners = listeners.filter(([type, listener]) => type !== removed[0] || listener !== removed[1]);
        });
      }
      const { canvas, close } = start(drawing);
      screen.goOn(200);
      close?.();
      const drawn = screen.paperOf(canvas).count();
      screen.goOn(200);
      expect(screen.waiting()).toBe(0);
      expect(screen.paperOf(canvas).count()).toBe(drawn);
      expect(listeners).toEqual([]);
    });

    test('fits a new size', () => {
      const { canvas, sizeTo, close } = start(drawing);
      screen.goOn(1000, 100);
      sizeTo({ width: 320, height: 240 });
      screen.goOn(1000, 100);
      expect([canvas.width, canvas.height]).toEqual([640, 480]);
      expect(mistakes()).toEqual([]);
      close?.();
    });

    test('is one finished picture for somebody who asked for less motion', () => {
      screen.keepStill();
      const { canvas, close } = start(drawing);
      const drawn = screen.paperOf(canvas).count();
      screen.goOn(1000);
      expect(screen.waiting()).toBe(0);
      expect(screen.paperOf(canvas).count()).toBe(drawn);
      if (drawing.isAirOnly) expect(drawn).toBe(0);
      else expect(drawn).toBeGreaterThan(20);
      expect(mistakes()).toEqual([]);
      close?.();
    });
  });
};
