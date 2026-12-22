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
});
