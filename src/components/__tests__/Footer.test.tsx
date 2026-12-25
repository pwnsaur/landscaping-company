import Footer from '@/components/Footer';
import { SiteSettingsProvider } from '@/components/SiteSettingsProvider';
import { render, screen, within } from '@/utils/test-utils';

describe('Footer', () => {
  beforeEach(() =>
    render(
      <SiteSettingsProvider value={{ phone: '+371 2000 0000', email: 'hello@example.com' }}>
        <Footer year={2027} />
      </SiteSettingsProvider>
    )
  );

  test('leads to the pages of the site', () => {
    const links = within(screen.getByRole('navigation', { name: 'Izvēlne lapas apakšā' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/services', '/projects', '/about', '/contacts']);
  });

  test('a phone number calls and an address writes', () => {
    expect(screen.getByRole('link', { name: '+371 2000 0000' })).toHaveAttribute('href', 'tel:+37120000000');
    expect(screen.getByRole('link', { name: 'hello@example.com' })).toHaveAttribute('href', 'mailto:hello@example.com');
  });

  test('says whose the site is', () => {
    expect(screen.getByRole('contentinfo')).toHaveTextContent('© 2027 Brasika');
  });
});
