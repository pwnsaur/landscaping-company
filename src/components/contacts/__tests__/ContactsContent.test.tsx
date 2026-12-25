import ContactsContent from '@/components/contacts/ContactsContent';
import { render, screen } from '@/utils/test-utils';

test('leads with the ways to reach us, then the form', () => {
  render(<ContactsContent phone='+371 20 000 000' email='sveiki@example.com' />);

  const phone = screen.getByRole('link', { name: '+371 20 000 000' });
  const send = screen.getByRole('button', { name: 'Sūtīt' });
  expect(phone).toHaveAttribute('href', 'tel:+37120000000');
  expect(phone.compareDocumentPosition(send)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
});
