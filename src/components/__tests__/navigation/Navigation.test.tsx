import { act } from 'react';

import MobileNav from '@/components/navigation/MobileNav';
import Navigation from '@/components/navigation/Navigation';
import useIsMobile from '@/utils/hooks/useIsMobile';
import { fireEvent, render, screen } from '@/utils/test-utils';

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
        onClose={() => {}}
      />
    );

    expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
  });

  test('locks body scroll while the mobile navigation is open and restores it after close', () => {
    jest.useFakeTimers();
    mockUseIsMobile.mockReturnValue(true);

    render(<Navigation />);

    fireEvent.click(
      screen.getByRole('button', { name: /atvērt izvēlni/i, hidden: true })
    );

    expect(screen.getByTestId('mobile-nav')).toBeInTheDocument();
    expect(document.body.style.overflow).toBe('hidden');

    fireEvent.click(screen.getByRole('button', { name: /aizvērt izvēlni/i }));

    expect(document.body.style.overflow).toBe('');

    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
    jest.useRealTimers();
  });

  describe('swiping the mobile menu', () => {
    const touch = (type: string, clientX: number, clientY: number, target: EventTarget = document.body) => {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY });
      Object.assign(event, { pointerId: 1, pointerType: 'touch', isPrimary: true });
      act(() => void target.dispatchEvent(event));
    };

    /** Drags slowly from one point to another; without layout the drawer is as wide as the window. */
    const drag = (from: [number, number], to: [number, number], target?: EventTarget) => {
      touch('pointerdown', ...from, target);
      for (let step = 1; step <= 10; step++) {
        const at = (axis: 0 | 1) => from[axis] + ((to[axis] - from[axis]) * step) / 10;
        touch('pointermove', at(0), at(1), target);
      }
    };

    beforeEach(() => mockUseIsMobile.mockReturnValue(true));

    test('right pulls it in after the finger, left pushes it back', () => {
      render(<Navigation />);

      drag([100, 300], [700, 310]);
      const menu = screen.getByTestId('mobile-nav');
      const shown = () => Number(menu.parentElement?.style.getPropertyValue('--shown'));
      expect(shown()).toBeGreaterThan(0.4);
      expect(shown()).toBeLessThan(0.7);
      expect(document.body.style.overflow).toBe('');

      touch('pointerup', 700, 310);
      expect(shown()).toBe(1);
      expect(document.body.style.overflow).toBe('hidden');

      drag([700, 300], [100, 310]);
      touch('pointerup', 100, 310);
      expect(shown()).toBe(0);
      expect(document.body.style.overflow).toBe('');
    });

    test('goes back when the browser takes the gesture over', () => {
      render(<Navigation />);
      drag([100, 300], [700, 310]);
      touch('pointercancel', 700, 310);
      expect(screen.getByTestId('mobile-nav').parentElement?.style.getPropertyValue('--shown')).toBe('0');
    });

    test('ignores scrolling, left swipes and form fields', () => {
      render(
        <>
          <Navigation />
          <input aria-label='field' />
        </>
      );
      drag([100, 300], [160, 700]);
      drag([700, 300], [100, 300]);
      drag([100, 300], [700, 300], screen.getByLabelText('field'));
      expect(screen.queryByTestId('mobile-nav')).not.toBeInTheDocument();
    });
  });
});
