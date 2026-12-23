import { fireEvent } from '@testing-library/react';

import { render, screen } from '@/utils/test-utils';

import Voices from '../Voices';

const voices = [
  { id: 'a', quote: 'Viss tika izdarīts rūpīgi.', author: 'Laura', context: 'Rīga', projectHref: '/projects/a' },
  { id: 'b', quote: 'Rožu aleja ir kļuvusi par vizītkarti.', author: 'Andris' },
];

describe('Voices', () => {
  test('one person speaks at a time, and a name lets them speak', () => {
    render(<Voices voices={voices} />);
    expect(screen.getByText(voices[0]!.quote)).toBeVisible();
    expect(screen.getByText(voices[1]!.quote)).not.toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'Andris' }));
    expect(screen.getByText(voices[0]!.quote)).not.toBeVisible();
    expect(screen.getByText(voices[1]!.quote)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Andris' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('a single voice needs no names to choose from', () => {
    render(<Voices voices={voices.slice(0, 1)} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
