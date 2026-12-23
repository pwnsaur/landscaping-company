import { ChangeEvent } from 'react';

import Textarea from '@/components/contactForm/Textarea';
import { render, screen } from '@/utils/test-utils';

describe('Textarea component', () => {
  test('counts only when the end is near', () => {
    const textarea = (length: number) => (
      <Textarea id='message' label='Ziņojums' value={'a'.repeat(length)} placeholder='' onChange={() => {}} maxLength={1500} />
    );
    const { rerender } = render(textarea(1299));
    expect(screen.queryByText('1299/1500')).not.toBeInTheDocument();
    rerender(textarea(1300));
    expect(screen.getByText('1300/1500')).toBeInTheDocument();
  });

  test('links error messaging accessibly', () => {
    render(
      <Textarea
        id='message'
        label='Ziņojums'
        value='Labdien'
        placeholder='Jūsu ziņojums'
        onChange={function (_event: ChangeEvent<HTMLTextAreaElement>): void {}}
        maxLength={1500}
        error='Lauks ir obligāts'
      />
    );

    const textarea = screen.getByLabelText('Ziņojums');
    const error = screen.getByText('Lauks ir obligāts');

    expect(textarea).toHaveAttribute('aria-invalid', 'true');
    expect(textarea).toHaveAttribute('aria-describedby', 'message-error');
    expect(error).toHaveAttribute('id', 'message-error');
  });
});
