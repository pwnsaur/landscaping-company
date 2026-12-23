import { act, fireEvent, render, screen } from '@/utils/test-utils';

import ContactDock from '../ContactDock';

let pathname = '/';
jest.mock('../../i18n/navigation', () => ({
  ...jest.requireActual('../../i18n/navigation'),
  usePathname: () => pathname,
}));

const scrollTo = (top: number) => {
  Object.defineProperty(window, 'scrollY', { value: top, configurable: true });
  act(() => {
    fireEvent.scroll(window);
  });
};

const button = () => screen.getByText('Sazināties');

describe('ContactDock', () => {
  beforeEach(() => {
    pathname = '/';
    scrollTo(0);
  });

  test('appears once the opening screen is behind', () => {
    render(<ContactDock />);
    expect(button()).toHaveStyle({ visibility: 'hidden' });
    scrollTo(window.innerHeight);
    expect(button()).toHaveStyle({ visibility: 'visible' });
  });

  test('steps aside while the page shows a contact button of its own', () => {
    render(
      <>
        <div data-invite data-testid='own' />
        <ContactDock />
      </>
    );
    const own = screen.getByTestId('own');
    own.getBoundingClientRect = () => ({ top: 100, bottom: 150, height: 50 }) as DOMRect;
    scrollTo(window.innerHeight);
    expect(button()).toHaveStyle({ visibility: 'hidden' });

    own.getBoundingClientRect = () => ({ top: -100, bottom: -50, height: 50 }) as DOMRect;
    scrollTo(window.innerHeight + 200);
    expect(button()).toHaveStyle({ visibility: 'visible' });
  });

  test('says which project the visitor was looking at', () => {
    pathname = '/projects/enas-darzs';
    render(<ContactDock />);
    expect(button()).toHaveAttribute('href', expect.stringContaining('/contacts?par=enas-darzs'));
  });

  test('is not there on the contact page', () => {
    pathname = '/contacts';
    render(<ContactDock />);
    scrollTo(window.innerHeight);
    expect(button()).toHaveStyle({ visibility: 'hidden' });
  });
});
