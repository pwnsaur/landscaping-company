import messages from '@/i18n/messages/lv.json';
import { fireEvent, render, screen } from '@/utils/test-utils';

import { STEP_RESTS } from '../../garden/timeline';
import Process from '../Process';

const { home } = messages;

/** Hidden here: they are shown only where the section is held in place, which jsdom can't tell. */
const step = (index: number) => screen.getAllByRole('button', { hidden: true })[index]!;

describe('Process', () => {
  test('all four steps can be read in order, whichever one is open', () => {
    render(<Process />);
    expect(screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual([
      home.visitName,
      home.planName,
      home.buildName,
      home.careName,
    ]);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  test('the drawing is hidden from screen readers', () => {
    const { container } = render(<Process />);
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  describe('pressing a step', () => {
    const SCREEN = 800;
    let top = 0;
    let frames: FrameRequestCallback[] = [];
    const showFrames = (now: number) => {
      const due = frames;
      frames = [];
      for (const frame of due) frame(now);
    };

    beforeEach(() => {
      top = 0;
      frames = [];
      window.innerHeight = SCREEN;
      jest.spyOn(performance, 'now').mockReturnValue(0);
      jest.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => frames.push(frame));
      jest.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => { frames = []; });
      jest.spyOn(window, 'scrollTo').mockImplementation(((_: number, to: number) => { top = to; }) as typeof window.scrollTo);
      jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(4 * SCREEN);
    });
    afterEach(() => jest.restoreAllMocks());

    test('walks the page to where the garden shows it', () => {
      render(<Process />);
      expect(step(0)).toHaveAttribute('aria-current', 'step');
      expect(step(1)).toHaveAttribute('aria-labelledby', screen.getByText(home.planName).id);

      fireEvent.click(step(1));
      showFrames(400);
      expect(top).toBeGreaterThan(0);
      expect(top).toBeLessThan(STEP_RESTS[1] * 3 * SCREEN);
      showFrames(10_000);
      expect(top).toBeCloseTo(STEP_RESTS[1] * 3 * SCREEN);
      expect(frames).toHaveLength(0);
    });

    test('leaves the page to the visitor as soon as they touch it', () => {
      render(<Process />);
      fireEvent.click(step(3));
      showFrames(400);
      fireEvent.touchStart(window);
      expect(frames).toHaveLength(0);
    });

    test('does nothing for the step that is open', () => {
      render(<Process />);
      fireEvent.click(step(0));
      showFrames(400);
      expect(window.scrollTo).not.toHaveBeenCalled();
    });
  });
});
