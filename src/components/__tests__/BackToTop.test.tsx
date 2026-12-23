import BackToTop from '@/components/BackToTop';
import { holdStill } from '@/utils/pageReturn';
import { fireEvent, render, screen } from '@/utils/test-utils';

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  fireEvent.scroll(window);
};

afterEach(() => scrollTo(0));

test('appears further down the page and goes back to the top', () => {
  window.scrollTo = jest.fn();
  window.matchMedia = jest.fn().mockReturnValue({ matches: false });
  render(
    <>
      <main id='main' tabIndex={-1} />
      <BackToTop />
    </>
  );
  const button = screen.getByLabelText('Uz lapas augšu');
  expect(button).not.toBeVisible();

  scrollTo(window.innerHeight * 2);
  expect(button).toBeVisible();

  fireEvent.click(button);
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  expect(screen.getByRole('main')).toHaveFocus();
});

test('mounts without complaint while a page is being put back (language change)', () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  holdStill();
  render(<BackToTop />);
  expect(error).not.toHaveBeenCalled();

  // And then it follows at once.
  scrollTo(window.innerHeight * 2);
  expect(screen.getByLabelText('Uz lapas augšu')).toBeVisible();
  error.mockRestore();
});
