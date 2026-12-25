import Footer from '@/components/Footer';
import { render, screen } from '@/utils/test-utils';

describe('Footer Component', () => {
  test('matches the snapshot', () => {
    const { asFragment } = render(<Footer year={2027} />);
    expect(asFragment()).toMatchSnapshot();
  });
});

describe('Footer copyright', () => {
  test('text is correct', () => {
    render(<Footer year={2027} />);
    expect(screen.getByText('© 2027 Brasika')).toBeInTheDocument();
  });
});
