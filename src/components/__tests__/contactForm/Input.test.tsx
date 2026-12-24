import { ChangeEvent } from 'react';

import Input from '@/components/contactForm/Input';
import { render, screen } from '@/utils/test-utils';

describe('Input component', () => {
  test('renders an accessible field with linked validation messaging', () => {
    render(
      <Input
        id='email'
        type='email'
        label='E-pasts'
        value=''
        onChange={function (_event: ChangeEvent<HTMLInputElement>): void {}}
        error='Nepareizs e-pasts'
      />
    );

    const input = screen.getByLabelText('E-pasts');
    const error = screen.getByText('Nepareizs e-pasts');

    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby', 'email-error');
    expect(error).toHaveAttribute('id', 'email-error');
  });

  test('marks a required field with an asterisk for the eye, and by itself for screen readers', () => {
    const input = (required: boolean) => (
      <Input id='name' type='text' label='Vārds' value='' onChange={() => {}} required={required} />
    );
    const { rerender } = render(input(true));

    expect(screen.getByRole('textbox', { name: 'Vārds' })).toBeRequired();
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Vārds\u00a0*');
    rerender(input(false));
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Vārds');
  });

  test('grows a leaf on the line once the field is filled in well', () => {
    const input = (isDone: boolean) => (
      <Input
        id='name'
        type='text'
        label='Vārds'
        value='Anna'
        onChange={() => {}}
        isDone={isDone}
      />
    );
    const { rerender } = render(input(false));
    const control = screen.getByLabelText('Vārds').parentElement;

    expect(control?.querySelector('[aria-hidden="true"]')).toBeNull();
    rerender(input(true));
    expect(control?.querySelector('[aria-hidden="true"]')).toBeInTheDocument();
  });
});
