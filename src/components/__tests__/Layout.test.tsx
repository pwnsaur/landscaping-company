import Layout from '@/components/Layout';
import { fireEvent, render, screen } from '@/utils/test-utils';

jest.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

describe('Layout component', () => {
  test('puts the page between header and footer, and the way past the menu first', () => {
    const { container } = render(
      <Layout year={2027}>
        <main id='main'>Dārzs</main>
      </Layout>
    );
    const [header, main, footer] = [screen.getByRole('banner'), screen.getByRole('main'), screen.getByRole('contentinfo')];

    expect(header.compareDocumentPosition(main)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(main.compareDocumentPosition(footer)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(container.querySelector('a, button, input')).toHaveAttribute('href', '#main');
  });

  test('the way past the menu leads to the page without adding a step to the history', () => {
    const { container } = render(
      <Layout year={2027}>
        <main id='main' tabIndex={-1}>Dārzs</main>
      </Layout>
    );
    const main = screen.getByRole('main');
    main.scrollIntoView = jest.fn();

    // `false`: the browser doesn't follow the link itself.
    expect(fireEvent.click(container.querySelector('a[href="#main"]')!)).toBe(false);
    expect(main).toHaveFocus();
    expect(main.scrollIntoView).toHaveBeenCalled();
  });
});
