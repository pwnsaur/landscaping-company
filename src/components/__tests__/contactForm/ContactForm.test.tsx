import ContactForm from '@/components/contactForm/ContactForm';
import { fireEvent, render, screen, waitFor } from '@/utils/test-utils';

import { submitEmail } from '../../../utils/submitEmail';

const mockExecuteRecaptcha = jest.fn();

jest.mock('../../../utils/recaptcha', () => ({
  executeRecaptcha: (...args: unknown[]) => mockExecuteRecaptcha(...args),
  loadRecaptcha: () => Promise.resolve(),
}));

jest.mock('../../../utils/submitEmail', () => ({
  submitEmail: jest.fn(),
}));

const mockedSubmitEmail = jest.mocked(submitEmail);

const fillForm = () => {
  fireEvent.change(screen.getByLabelText('Vārds'), {
    target: { value: 'Anna Kalniņa' },
  });
  fireEvent.change(screen.getByLabelText('E-pasts'), {
    target: { value: 'anna@example.com' },
  });
  fireEvent.change(screen.getByLabelText('Tālrunis'), {
    target: { value: '+371 20 000 000' },
  });
  fireEvent.change(screen.getByLabelText('Ziņojums'), {
    target: { value: 'Vēlos sakopt pagalmu un ieplānot nākamos darbus.' },
  });
};

const submitForm = async () => {
  fireEvent.click(screen.getByRole('button', { name: 'Sūtīt' }));

  await waitFor(() => {
    expect(mockedSubmitEmail).toHaveBeenCalled();
  });

  await waitFor(() => {
    expect(screen.queryByRole('button', { name: 'Sūta…' })).not.toBeInTheDocument();
  });
};

describe('ContactForm component', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockExecuteRecaptcha.mockResolvedValue('recaptcha-token');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders the core fields and submit action', () => {
    render(<ContactForm recaptchaKey='test-site-key' />);

    expect(screen.getByLabelText('Vārds')).toBeInTheDocument();
    expect(screen.getByLabelText('E-pasts')).toBeInTheDocument();
    expect(screen.getByLabelText('Tālrunis')).toBeInTheDocument();
    expect(screen.getByLabelText('Ziņojums')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sūtīt' })).toBeEnabled();
  });

  test('keeps counting the fill time after a failed submit', async () => {
    let now = 1000;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    mockedSubmitEmail.mockResolvedValue({
      isSuccessful: false,
      status: 'failed',
    });

    render(<ContactForm recaptchaKey='test-site-key' />);

    fillForm();
    now = 6000;
    await submitForm();
    now = 9000;
    await submitForm();

    expect(mockedSubmitEmail).toHaveBeenCalledTimes(2);
    expect(mockedSubmitEmail.mock.calls[0][0].fillTimeMs).toBe(5000);
    expect(mockedSubmitEmail.mock.calls[1][0].fillTimeMs).toBe(8000);
  });

  test('restarts the fill time after a successful submit', async () => {
    let now = 1000;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    mockedSubmitEmail.mockImplementation(async () => {
      return {
        isSuccessful: true,
        status: 'sent',
      };
    });

    render(<ContactForm recaptchaKey='test-site-key' />);

    fillForm();
    now = 6000;
    await submitForm();
    now = 10_000;
    fireEvent.click(screen.getByRole('button', { name: 'Rakstīt vēlreiz' }));
    expect(screen.getByLabelText('Ziņojums')).toHaveValue('');
    fillForm();
    now = 12_000;
    await submitForm();

    expect(mockedSubmitEmail).toHaveBeenCalledTimes(2);
    expect(mockedSubmitEmail.mock.calls[0][0].fillTimeMs).toBe(5000);
    expect(mockedSubmitEmail.mock.calls[1][0].fillTimeMs).toBe(2000);
  });

  test('a sent message replaces the form with a focused thank-you', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    render(<ContactForm recaptchaKey='test-site-key' />);

    fillForm();
    await submitForm();

    expect(screen.getByRole('heading', { name: 'Paldies, ziņojums nosūtīts' })).toHaveFocus();
    expect(screen.queryByLabelText('Ziņojums')).not.toBeInTheDocument();
  });

  test('a failed message says so next to the button and keeps the text', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: false, status: 'failed' });
    render(<ContactForm recaptchaKey='test-site-key' />);

    fillForm();
    await submitForm();

    expect(screen.getByRole('alert')).toHaveTextContent('Ziņojumu neizdevās nosūtīt.');
    expect(screen.getByLabelText('Vārds')).toHaveValue('Anna Kalniņa');
  });
});
