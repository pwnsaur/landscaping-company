import Words from '@/components/page/Words';
import { render, screen } from '@/utils/test-utils';

describe('Words', () => {
  test.each(['arrive', 'light'] as const)('reads as one text (%s)', (effect) => {
    render(
      <h1>
        <Words effect={effect}>Dārzi, kas jau aug</Words>
      </h1>
    );
    expect(screen.getByRole('heading', { name: 'Dārzi, kas jau aug' })).toBeInTheDocument();
  });

  test('keeps words joined by a non-breaking space together', () => {
    render(
      <p data-testid='text'>
        <Words effect='arrive'>{'Dārzs\u00a0- māja'}</Words>
      </p>
    );
    expect(screen.getByTestId('text').children).toHaveLength(2);
  });
});
