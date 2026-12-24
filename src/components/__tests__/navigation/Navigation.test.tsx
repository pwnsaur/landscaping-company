import { act } from 'react';

import { createDrawerMovement } from '@/components/navigation/drawerMovement';
import MobileNav from '@/components/navigation/MobileNav';
import Navigation from '@/components/navigation/Navigation';
import useIsMobile from '@/utils/hooks/useIsMobile';
import { fireEvent, render, screen, within } from '@/utils/test-utils';

jest.mock('../../../utils/hooks/useIsMobile');

const mockUseIsMobile = useIsMobile as jest.Mock;

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('Navigation component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseIsMobile.mockReturnValue(false);
  });

  test('matches the snapshot', () => {
    const { asFragment } = render(<Navigation />);
    expect(asFragment()).toMatchSnapshot();
  });

  test('comes back after a good way up, also when the page moves in one jump', () => {
    render(<Navigation />);
    const bar = screen.getByRole('banner').parentElement!;
    const scrollTo = (y: number) => {
      Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
      fireEvent.scroll(window);
    };

    scrollTo(900);
    expect(bar).toHaveStyle({ transform: 'translateY(-100%)' });
    scrollTo(860);
    expect(bar).toHaveStyle({ transform: 'translateY(-100%)' });
    scrollTo(900);
    scrollTo(780);
    expect(bar).toHaveStyle({ transform: 'translateY(0)' });
    scrollTo(0);
  });

  test('renders mobile navigation when in mobile view', () => {
    mockUseIsMobile.mockReturnValue(true);
    render(
      <MobileNav
        currentPath='/'
        isOpen={true}
        isVisible={true}
        movement={createDrawerMovement(() => {})}
        onClose={() => {}}
      />
    );

    expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
  });

  test('locks body scroll while the mobile navigation is open and restores it after close', () => {
    mockUseIsMobile.mockReturnValue(true);

    render(<Navigation />);

    fireEvent.click(
      screen.getByRole('button', { name: /atvērt izvēlni/i, hidden: true })
    );

    expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: /aizvērt izvēlni/i }));

    expect(document.body.style.overflow).toBe('');

    expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
  });

  describe('swiping the mobile menu', () => {
    type Place = [x: number, y: number];
    let now = 0;

    /** One finger; `ms` since the last event. Returns whether the browser may still scroll. */
    const touch = (
      type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
      [clientX, clientY]: Place,
      { target = document.body as Element, ms = 16, cancelable = true } = {}
    ) => {
      const event = new Event(type, { bubbles: true, cancelable });
      const finger = { identifier: 1, clientX, clientY };
      const isDown = type === 'touchstart' || type === 'touchmove';
      now += ms;
      Object.assign(event, { touches: isDown ? [finger] : [], changedTouches: [finger] });
      Object.defineProperty(event, 'timeStamp', { value: now });
      act(() => void target.dispatchEvent(event));
      return !event.defaultPrevented;
    };

    /** Drags from one point to another in ten steps; without layout the drawer is as wide as the window (1024). */
    const drag = (from: Place, to: Place, { target, ms = 40 }: { target?: Element; ms?: number } = {}) => {
      touch('touchstart', from, { target });
      for (let step = 1; step <= 10; step++) {
        const at = (axis: 0 | 1) => from[axis] + ((to[axis] - from[axis]) * step) / 10;
        touch('touchmove', [at(0), at(1)], { target, ms });
      }
    };
    /** Rests before letting go, so that it is no flick. */
    const letGo = (at: Place, ms = 200, target?: Element) => touch('touchend', at, { ms, target });

    const menu = () => screen.getByTestId('mobile-nav');
    /** 0 is tucked away, 1 is open. */
    const shown = () => 1 + Number.parseFloat(menu().style.transform.slice('translateX('.length)) / 100;

    beforeEach(() => mockUseIsMobile.mockReturnValue(true));

    test('right pulls it in after the finger, left pushes it back, also from the menu itself', () => {
      render(<Navigation />);

      drag([100, 300], [700, 310]);
      expect(shown()).toBeCloseTo((600 - 6) / 1024, 2);
      expect(document.body.style.overflow).toBe('');

      letGo([700, 310]);
      expect(shown()).toBe(1);
      expect(document.body.style.overflow).toBe('hidden');

      const target = within(menu()).getByRole('link', { name: 'Projekti' });
      drag([700, 300], [100, 310], { target });
      expect(shown()).toBeCloseTo(1 - (600 - 6) / 1024, 2);
      letGo([100, 310], 200, target);
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
      expect(document.body.style.overflow).toBe('');
    });

    test('turns round with the finger at once, also when it was pulled further than it goes', () => {
      render(<Navigation />);
      drag([10, 300], [1500, 300]);
      expect(shown()).toBe(1);
      touch('touchmove', [1398, 300]);
      expect(shown()).toBeCloseTo(0.9, 2);
    });

    test('a short flick is enough, a short slow pull is not', () => {
      render(<Navigation />);
      drag([100, 300], [180, 300], { ms: 8 });
      letGo([180, 300], 8);
      expect(shown()).toBe(1);

      drag([180, 300], [100, 300], { ms: 8 });
      letGo([100, 300], 8);
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();

      drag([100, 300], [180, 300]);
      letGo([180, 300]);
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
    });

    test('keeps the page still on an iPhone while it is being pulled, and only then', () => {
      const { CSS } = globalThis;
      Object.assign(globalThis, { CSS: { supports: () => true } });
      render(<Navigation />);
      touch('touchstart', [100, 300]);
      expect(touch('touchmove', [103, 301])).toBe(true);
      expect(touch('touchmove', [120, 306])).toBe(false);
      expect(touch('touchmove', [130, 380])).toBe(false);
      letGo([130, 380]);

      touch('touchstart', [100, 300]);
      expect(touch('touchmove', [102, 340])).toBe(true);
      expect(touch('touchmove', [300, 345])).toBe(true);
      letGo([300, 345]);

      // From the very edge it is Safari's own way back.
      drag([10, 300], [700, 300]);
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
      Object.assign(globalThis, { CSS });
    });

    test('goes back when the browser takes the finger away or a second one comes', () => {
      render(<Navigation />);
      drag([100, 300], [700, 310]);
      touch('touchcancel', [700, 310]);
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
    });

    test('still hears of the end when the page changed under the finger', () => {
      render(<Navigation />);
      const target = document.body.appendChild(document.createElement('p'));
      drag([100, 300], [700, 310], { target });
      target.remove();
      letGo([700, 310], 200, target);
      expect(shown()).toBe(1);
    });

    test('ignores scrolling, left swipes, form fields and the photo viewer', () => {
      render(
        <>
          <Navigation />
          <input aria-label='field' />
          <div role='dialog' aria-label='photo' />
        </>
      );
      drag([100, 300], [160, 700]);
      drag([700, 300], [100, 300]);
      drag([100, 300], [700, 300], { target: screen.getByLabelText('field') });
      drag([100, 300], [700, 300], { target: screen.getByLabelText('photo') });
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
    });
  });
});
