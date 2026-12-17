import React from 'react';

import ContactDetails from '@/components/ContactDetails';
import { render, screen } from '@/utils/test-utils';

describe('ContactDetails', () => {
  test('renders nothing until details are filled in', () => {
    const { container } = render(<ContactDetails settings={{}} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('links phone and email, in the requested order', () => {
    render(
      <ContactDetails
        fields={['email', 'phone']}
        settings={{ phone: '+371 20 000 000', email: 'info@example.com', address: 'Iela 1' }}
      />
    );

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      'mailto:info@example.com',
      'tel:+37120000000',
    ]);
    expect(screen.queryByText('Iela 1')).not.toBeInTheDocument();
  });
});
