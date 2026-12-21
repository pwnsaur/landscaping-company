import ContactsPageClient from '@/app/[locale]/contacts/page-client';
import { render, screen } from '@/utils/test-utils';

jest.mock('../../../components/contactForm/ContactForm', () => {
  return function MockContactForm({ recaptchaKey }: { recaptchaKey: string }) {
    return (
      <div data-testid='contact-form' data-key={recaptchaKey}>
        contact form
      </div>
    );
  };
});

describe('ContactsPageClient', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('renders the contact form when a reCAPTCHA key is provided', () => {
    render(<ContactsPageClient recaptchaKey='public-site-key' />);

    expect(screen.getByTestId('contact-form')).toHaveAttribute(
      'data-key',
      'public-site-key'
    );
    expect(screen.queryByText(/Forma šobrīd nav pieejama/i)).not.toBeInTheDocument();
  });

  test('renders the missing key state when no reCAPTCHA key is provided', () => {
    render(<ContactsPageClient />);

    expect(screen.getByText(/Forma šobrīd nav pieejama/i)).toBeInTheDocument();
    expect(screen.queryByTestId('contact-form')).not.toBeInTheDocument();
  });
});
