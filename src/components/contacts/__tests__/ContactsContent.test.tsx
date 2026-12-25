import ContactsContent from '@/components/contacts/ContactsContent';
import { render, screen } from '@/utils/test-utils';

test('leads with the ways to reach us, then the form', () => {
  render(<ContactsContent phone='+371 20 000 000' email='sveiki@example.com' />);

  const phone = screen.getByRole('link', { name: '+371 20 000 000' });
  const send = screen.getByRole('button', { name: 'Sūtīt' });
  expect(phone).toHaveAttribute('href', 'tel:+37120000000');
  expect(phone.compareDocumentPosition(send)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});

test('says that Google protects the form, whenever it does', () => {
  const { rerender } = render(<ContactsContent recaptchaKey='key' />);
  expect(screen.getByRole('link', { name: 'privātuma politika (atveras jaunā cilnē)' })).toHaveAttribute('href', 'https://policies.google.com/privacy');
  expect(screen.getByRole('link', { name: 'lietošanas noteikumi (atveras jaunā cilnē)' })).toBeInTheDocument();

  rerender(<ContactsContent />);
  expect(screen.queryByText(/reCAPTCHA/)).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sūtīt' })).toBeInTheDocument();
});
