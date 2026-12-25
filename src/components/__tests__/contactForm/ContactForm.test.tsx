import { SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime';

import ContactForm from '@/components/contactForm/ContactForm';
import { forgetDraft } from '@/utils/hooks/useContactForm';
import { fireEvent, render, screen, waitFor } from '@/utils/test-utils';

import { submitEmail } from '../../../utils/submitEmail';

const mockRecaptchaToken = jest.fn();

jest.mock('../../../utils/recaptcha', () => ({
  recaptchaToken: (...args: unknown[]) => mockRecaptchaToken(...args),
  loadRecaptcha: () => Promise.reject(new Error('blocked')),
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
    forgetDraft();
    jest.clearAllMocks();
    mockRecaptchaToken.mockResolvedValue('recaptcha-token');
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test('renders the core fields and submit action', () => {
    render(<ContactForm />);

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

    render(<ContactForm />);

    fillForm();
    now = 6000;
    await submitForm();
    now = 9000;
    await submitForm();

    expect(mockedSubmitEmail).toHaveBeenCalledTimes(2);
    expect(mockedSubmitEmail.mock.calls[0]![0].fillTimeMs).toBe(5000);
    expect(mockedSubmitEmail.mock.calls[1]![0].fillTimeMs).toBe(8000);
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

    render(<ContactForm />);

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
    expect(mockedSubmitEmail.mock.calls[0]![0].fillTimeMs).toBe(5000);
    expect(mockedSubmitEmail.mock.calls[1]![0].fillTimeMs).toBe(2000);
  });

  test('a sent message replaces the form with a focused thank-you', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    render(<ContactForm />);

    fillForm();
    await submitForm();

    expect(screen.getByRole('heading', { name: 'Paldies, ziņojums nosūtīts' })).toHaveFocus();
    expect(screen.queryByLabelText('Ziņojums')).not.toBeInTheDocument();
  });

  test('a half-written message is still there after looking at another page, its clock included', async () => {
    let now = 1000;
    jest.spyOn(performance, 'now').mockImplementation(() => now);
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });

    const { unmount } = render(<ContactForm />);
    fillForm();
    unmount();
    now = 9000;
    render(<ContactForm />);

    expect(screen.getByLabelText('Vārds')).toHaveValue('Anna Kalniņa');
    await submitForm();
    expect(mockedSubmitEmail.mock.calls[0]![0].fillTimeMs).toBe(8000);
  });

  test('passing through an empty field is no error, sending it empty is', () => {
    render(<ContactForm />);

    fireEvent.blur(screen.getByLabelText('Vārds'));
    expect(screen.getByLabelText('Vārds')).toHaveAttribute('aria-invalid', 'false');

    fireEvent.change(screen.getByLabelText('E-pasts'), { target: { value: 'anna@' } });
    fireEvent.blur(screen.getByLabelText('E-pasts'));
    expect(screen.getByLabelText('E-pasts')).toHaveAttribute('aria-invalid', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Sūtīt' }));
    expect(screen.getByLabelText('Vārds')).toHaveAttribute('aria-invalid', 'true');
  });

  test('the line about marked fields leaves with the last mark', () => {
    render(<ContactForm />);
    fireEvent.click(screen.getByRole('button', { name: 'Sūtīt' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Lūdzu, ielūkojieties atzīmētajos laukos.');

    fireEvent.change(screen.getByLabelText('Vārds'), { target: { value: 'Anna Kalniņa' } });
    expect(screen.getByRole('alert')).not.toBeEmptyDOMElement();

    fillForm();
    expect(screen.queryByText('Lūdzu, ielūkojieties atzīmētajos laukos.')).not.toBeInTheDocument();
  });

  test('a field that the server marks is told like any other', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: false, status: 'invalid_fields', errors: { phone: 'invalid' } });
    render(<ContactForm />);

    fillForm();
    await submitForm();

    expect(screen.getByLabelText('Tālrunis')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Lūdzu, ielūkojieties atzīmētajos laukos.');
  });

  test('Return goes to the next field and never sends', () => {
    render(<ContactForm />);
    const fields = ['Vārds', 'E-pasts', 'Tālrunis', 'Ziņojums'].map((name) => screen.getByLabelText(name));

    fields[0]!.focus();
    for (const [index, field] of fields.slice(0, -1).entries()) {
      // `false`: the browser is told not to send the form.
      expect(fireEvent.keyDown(field, { key: 'Enter' })).toBe(false);
      expect(fields[index + 1]).toHaveFocus();
    }
    // In the message it is a new line.
    expect(fireEvent.keyDown(fields[3]!, { key: 'Enter' })).toBe(true);
    expect(fields[3]).toHaveFocus();
  });

  test('the plant grows with every good field, in any order, and flowers once the message is sent', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    const { container } = render(<ContactForm />);
    const stage = () => container.querySelector('[data-stage]')?.getAttribute('data-stage');

    expect(stage()).toBe('0');
    fireEvent.change(screen.getByLabelText('Tālrunis'), { target: { value: '1------' } });
    expect(stage()).toBe('0');
    fireEvent.change(screen.getByLabelText('Tālrunis'), { target: { value: '+371 20 000 000' } });
    expect(stage()).toBe('1');
    fillForm();
    expect(stage()).toBe('4');
    await submitForm();
    expect(stage()).toBe('bloom');
  });

  test.each([
    ['darzs', 'Dārzs Ādažos'],
    ['constructor', undefined],
  ])('a message from the page of a project says so (%s)', async (slug, title) => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    render(
      <SearchParamsContext value={new URLSearchParams({ par: slug })}>
        <ContactForm topics={{ darzs: 'Dārzs Ādažos' }} />
      </SearchParamsContext>
    );

    expect(Boolean(screen.queryByText('Par: Dārzs Ādažos'))).toBe(Boolean(title));
    fillForm();
    await submitForm();
    expect(mockedSubmitEmail.mock.calls[0]![0].topic).toBe(title);
  });

  test('the visitor can take off what the message is about', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    render(
      <SearchParamsContext value={new URLSearchParams({ par: 'darzs' })}>
        <ContactForm topics={{ darzs: 'Dārzs Ādažos' }} />
      </SearchParamsContext>
    );

    fireEvent.click(screen.getByText('Par: Dārzs Ādažos').parentElement!.querySelector('button')!);
    expect(screen.queryByText('Par: Dārzs Ādažos')).not.toBeInTheDocument();
    fillForm();
    await submitForm();
    expect(mockedSubmitEmail.mock.calls[0]![0].topic).toBeUndefined();
  });

  test('a pasted message that is too long is kept whole, and the form says so', async () => {
    render(<ContactForm />);
    fillForm();
    const long = 'Gribam dārzu. '.repeat(400).trim();
    fireEvent.change(screen.getByLabelText('Ziņojums'), { target: { value: long } });
    fireEvent.blur(screen.getByLabelText('Ziņojums'));

    expect(screen.getByLabelText('Ziņojums')).toHaveValue(long);
    expect(screen.getByLabelText('Ziņojums')).toBeInvalid();
    expect(screen.getByText('Ziņojums ir pārāk garš.')).toBeInTheDocument();
  });

  test.each([
    ['shows what Google gave the visitor', 'recaptcha-token'],
    ['goes without it when Google is blocked', ''],
  ])('the message %s', async (_, token) => {
    mockRecaptchaToken.mockResolvedValue(token);
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: true, status: 'sent' });
    render(<ContactForm recaptchaKey='test-site-key' />);

    fillForm();
    await submitForm();
    expect(await screen.findByText('Paldies, ziņojums nosūtīts')).toBeInTheDocument();
    expect(mockRecaptchaToken).toHaveBeenCalledWith('test-site-key');
    expect(mockedSubmitEmail.mock.calls[0]![0].recaptcha).toBe(token);
  });

  test('a failed message says so next to the button and keeps the text', async () => {
    mockedSubmitEmail.mockResolvedValue({ isSuccessful: false, status: 'failed' });
    render(<ContactForm />);

    fillForm();
    await submitForm();

    expect(screen.getByRole('alert')).toHaveTextContent('Ziņojumu neizdevās nosūtīt.');
    expect(screen.getByLabelText('Vārds')).toHaveValue('Anna Kalniņa');
  });
});
