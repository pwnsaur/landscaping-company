import BackToTop from '@/components/BackToTop';
import { holdStill } from '@/utils/pageReturn';
import { fireEvent, render, screen } from '@/utils/test-utils';

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
  fireEvent.scroll(window);
};

const setPageHeight = (height: number) =>
  Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true });

beforeEach(() => setPageHeight(window.innerHeight * 10));
afterEach(() => scrollTo(0));

test('appears when the visitor turns back and goes to the top', () => {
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

  scrollTo(window.innerHeight * 3);
  expect(button).not.toBeVisible();

  scrollTo(window.innerHeight * 3 - 100);
  expect(button).toBeVisible();

  fireEvent.click(button);
  expect(window.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  expect(screen.getByRole('main')).toHaveFocus();
});

test('leaves again when the visitor walks on, and waits at the end of the page', () => {
  render(<BackToTop />);
  const button = screen.getByLabelText('Uz lapas augšu');

  scrollTo(window.innerHeight * 3);
  scrollTo(window.innerHeight * 3 - 100);
  scrollTo(window.innerHeight * 3);
  expect(button).not.toBeVisible();

  scrollTo(window.innerHeight * 9);
  expect(button).toBeVisible();
});

test('stays away near the top', () => {
  render(<BackToTop />);
  scrollTo(window.innerHeight);
  scrollTo(window.innerHeight - 100);
  expect(screen.getByLabelText('Uz lapas augšu')).not.toBeVisible();
});

test('mounts without complaint while a page is being put back (language change)', () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  holdStill();
  render(<BackToTop />);
  expect(error).not.toHaveBeenCalled();

  // And then it follows at once.
  scrollTo(window.innerHeight * 9);
  expect(screen.getByLabelText('Uz lapas augšu')).toBeVisible();
  error.mockRestore();
});
