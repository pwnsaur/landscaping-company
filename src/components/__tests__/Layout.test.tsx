import Layout from '@/components/Layout';
import { render, screen } from '@/utils/test-utils';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('Layout component', () => {
  test('puts the page between header and footer, and the way past the menu first', () => {
    const { container } = render(
      <Layout>
        <main id='main'>Dārzs</main>
      </Layout>
    );
    const [header, main, footer] = [screen.getByRole('banner'), screen.getByRole('main'), screen.getByRole('contentinfo')];

    expect(header.compareDocumentPosition(main)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(main.compareDocumentPosition(footer)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelector('a, button, input')).toHaveAttribute('href', '#main');
  });
});
