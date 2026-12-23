import messages from '@/i18n/messages/lv.json';
import { render, screen } from '@/utils/test-utils';

import Process from '../Process';

const { home } = messages;

describe('Process', () => {
  test('all four steps can be read in order, whichever one is open', () => {
    render(<Process />);
    expect(screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)).toEqual([
      home.visitName,
      home.planName,
      home.buildName,
      home.careName,
    ]);
    expect(screen.getAllByRole('listitem')).toHaveLength(4);
  });

  test('the drawing is hidden from screen readers', () => {
    const { container } = render(<Process />);
    expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });
});
