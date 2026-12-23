import LanguageSwitcher from '@/components/navigation/LanguageSwitcher';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('next/navigation', () => ({
  usePathname: () => '/projects',
  useRouter: () => ({}),
}));

describe('LanguageSwitcher', () => {
  afterEach(() => window.history.replaceState(null, '', '/'));

  test('links to the same page in every language and marks the current one', () => {
    render(<LanguageSwitcher />);
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/en/projects');
    expect(screen.getByRole('link', { name: 'Русский' })).toHaveAttribute('href', '/ru/projects');
    expect(screen.getByRole('link', { name: 'Latviešu' })).toHaveAttribute('aria-current', 'true');
  });

  test('carries the project filter along once the pointer or focus reaches it', () => {
    window.history.replaceState(null, '', '/projects?kategorija=apstadijumi');
    render(<LanguageSwitcher />);
    fireEvent.focus(screen.getByRole('link', { name: 'English' }));

    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute(
      'href',
      '/en/projects?kategorija=apstadijumi'
    );
  });

  test('remembers the language, also for a link opened in a new tab', () => {
    render(<LanguageSwitcher />);
    fireEvent.pointerDown(screen.getByRole('link', { name: 'Русский' }));
    expect(document.cookie).toContain('NEXT_LOCALE=ru');
    fireEvent.pointerDown(screen.getByRole('link', { name: 'Latviešu' }));
    expect(document.cookie).toContain('NEXT_LOCALE=lv');
  });

  test('puts the visitor back where they were once the page is there in the other language', async () => {
    const scrollTo = jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    Object.defineProperty(window, 'scrollY', { value: 640, configurable: true });

    const { unmount } = render(<LanguageSwitcher />);
    const english = screen.getByRole('link', { name: 'English' });
    english.addEventListener('click', (event) => event.preventDefault());
    fireEvent.click(english);
    expect(scrollTo).not.toHaveBeenCalled();

    // The whole page is replaced, the switcher included.
    unmount();
    render(<LanguageSwitcher />);
    await Promise.resolve();
    expect(scrollTo).toHaveBeenCalledWith(0, 640);

    jest.restoreAllMocks();
  });
});
