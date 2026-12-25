/** @jest-environment node */
import nodemailer from 'nodemailer';

import { POST } from '@/app/api/send-mail/route';

jest.mock('nodemailer', () => ({ __esModule: true, default: { createTransport: jest.fn() } }));

const sendMail = jest.fn();
const originalEnv = process.env;

/** What Google thinks of the writer. */
const google = (answer: Record<string, unknown> = {}) =>
  jest.spyOn(global, 'fetch').mockImplementation(async () =>
    Response.json({ success: true, score: 0.9, action: 'contact_form_submit', hostname: 'localhost', ...answer })
  );

let visitor = 0;
/** Every message from another visitor, unless `headers` say otherwise. */
const post = async (overrides: Record<string, unknown> = {}, headers: Record<string, string> = {}) => {
  visitor += 1;
  const response = await POST(
    new Request('http://localhost/api/send-mail', {
      method: 'POST',
      headers: {
        host: 'localhost:4000',
        'sec-fetch-site': 'same-origin',
        'x-forwarded-for': `10.0.0.${visitor}, 10.1.1.1`,
        ...headers,
      },
      body: JSON.stringify({
        name: 'Anna Bērziņa',
        email: 'anna@example.com',
        phone: '+371 20 000 000',
        message: 'Labdien!\nMums ir dārzs Ādažos.\n\nPaldies, <Anna>',
        recaptcha: 'token',
        trap: '',
        fillTimeMs: 30_000,
        locale: 'ru',
        ...overrides,
      }),
    })
  );
  return { httpStatus: response.status, ...(await response.json()) };
};

beforeEach(() => {
  process.env = {
    ...originalEnv,
    GOOGLE_RECAPTCHA_SECRET_KEY: 'secret',
    EMAIL_SERVICE: 'gmail',
    EMAIL_ADDRESS: 'owner@example.com',
    EMAIL_PASSWORD: 'app password',
    EMAIL_TO: '',
    EMAIL_FROM: '',
  };
  sendMail.mockReset().mockResolvedValue({});
  jest.mocked(nodemailer.createTransport).mockReturnValue({ sendMail } as never);
  google().mockClear();
  jest.spyOn(console, 'error').mockImplementation(() => {});
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  // Hours apart, so that no test uses up the limit of the next one.
  jest.useFakeTimers({ now: Date.now() + 2 * 60 * 60 * 1000 });
});

afterAll(() => {
  jest.useRealTimers();
  process.env = originalEnv;
});

describe('POST /api/send-mail', () => {
  test('mails the request with its paragraphs, reply address and language', async () => {
    expect(await post()).toMatchObject({ httpStatus: 200, success: true, status: 'sent' });

    const mail = sendMail.mock.calls[0][0];
    expect(mail).toMatchObject({ to: 'owner@example.com', replyTo: 'anna@example.com' });
    expect(mail.text).toContain('Labdien!\nMums ir dārzs Ādažos.\n\nPaldies, <Anna>');
    expect(mail.text).toContain('Valoda: Русский');
    expect(mail.html).toContain('Labdien!<br/>Mums ir dārzs Ādažos.<br/><br/>Paldies, &lt;Anna&gt;');
  });

  test('says which project or service it is about, on one line and escaped', async () => {
    await post({ topic: 'Dārzs <b>Ādažos</b>\nBcc: x' });
    const mail = sendMail.mock.calls[0][0];
    expect(mail.text).toContain('Par: Dārzs <b>Ādažos</b> Bcc: x\n');
    expect(mail.html).toContain('Dārzs &lt;b&gt;Ādažos&lt;/b&gt;');

    await post({ topic: { not: 'text' } });
    expect(sendMail.mock.calls[1][0].text).not.toContain('Par:');
  });

  test('accepts a form that was left open all day', async () => {
    expect(await post({ fillTimeMs: 9 * 60 * 60 * 1000 })).toMatchObject({ status: 'sent' });
  });

  test.each([
    ['an instant submit', { fillTimeMs: 200 }],
    ['no fill time', { fillTimeMs: undefined }],
  ])('rejects %s before calling any service', async (_, overrides) => {
    expect(await post(overrides)).toMatchObject({ httpStatus: 400, status: 'invalid_request' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('a robot in the trap hears the same as when the mail server is down', async () => {
    expect(await post({ trap: 'https://spam.example' })).toMatchObject({ success: false, status: 'unavailable' });
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('takes messages from our own pages only, and from browsers that do not say', async () => {
    expect(await post({}, { 'sec-fetch-site': 'cross-site' })).toMatchObject({ httpStatus: 403 });
    expect(sendMail).not.toHaveBeenCalled();
    expect(await post({}, { 'sec-fetch-site': 'same-origin' })).toMatchObject({ status: 'sent' });
    expect(await post({}, { 'sec-fetch-site': '' })).toMatchObject({ status: 'sent' });
  });

  test('a message from a person arrives without a mark', async () => {
    await post();
    const mail = sendMail.mock.calls[0][0];
    expect(mail.subject).toBe('Jauns pieprasījums no Anna Bērziņa');
    expect(mail.text).not.toContain('robots');
    expect(mail.html).not.toContain('robots');
  });

  test.each<[string, () => void, string]>([
    ['scores the writer low', () => google({ score: 0.3 }), 'Google vērtējums: 0.3 no 1'],
    ['does not know the token', () => google({ success: false, score: undefined }), 'Google to nevarēja pārbaudīt'],
    ['gave the token to another site', () => google({ hostname: 'spam.example' }), 'Google to nevarēja pārbaudīt'],
    ['gave the token for something else', () => google({ action: 'login' }), 'Google to nevarēja pārbaudīt'],
    ['refuses our secret', () => google({ success: false, 'error-codes': ['invalid-input-secret'] }), 'Google to nevarēja pārbaudīt'],
    ['does not answer', () => jest.spyOn(global, 'fetch').mockRejectedValue(new Error('timeout')), 'Google to nevarēja pārbaudīt'],
  ])('nobody is turned away when Google %s: the message arrives marked', async (_, setGoogle, reason) => {
    setGoogle();
    expect(await post()).toMatchObject({ httpStatus: 200, status: 'sent' });
    const mail = sendMail.mock.calls[0][0];
    expect(mail.subject).toBe('Pārbaudīt: jauns pieprasījums no Anna Bērziņa');
    expect(mail.text).toContain(reason);
    expect(mail.html).toContain(reason);
  });

  test('a visitor whose browser blocks Google gets through too, without asking Google', async () => {
    expect(await post({ recaptcha: '' })).toMatchObject({ status: 'sent' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(sendMail.mock.calls[0][0].subject).toMatch(/^Pārbaudīt:/);
  });

  test('a script that writes here directly, without Google and without a browser, does not', async () => {
    expect(await post({ recaptcha: undefined }, { 'sec-fetch-site': '' })).toMatchObject({ httpStatus: 503, status: 'unavailable' });
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('marked messages from one visitor stop after three in an hour, and everybody else gets through', async () => {
    google({ score: 0.1 });
    const same = { 'x-forwarded-for': '203.0.113.8' };
    for (let count = 0; count < 3; count += 1) expect(await post({}, same)).toMatchObject({ status: 'sent' });
    expect(await post({}, same)).toMatchObject({ httpStatus: 429, status: 'unavailable' });
    expect(await post()).toMatchObject({ status: 'sent' });
  });

  test('marked messages are counted apart and leave room for the others', async () => {
    google({ score: 0.1 });
    for (let count = 0; count < 12; count += 1) expect(await post()).toMatchObject({ status: 'sent' });
    expect(await post()).toMatchObject({ httpStatus: 429, status: 'unavailable' });

    google({ score: 0.9 });
    expect(await post()).toMatchObject({ status: 'sent' });
  });

  test('stops after five messages in an hour from one visitor, but not the others', async () => {
    const same = { 'x-forwarded-for': '203.0.113.7' };
    for (let count = 0; count < 5; count += 1) expect(await post({}, same)).toMatchObject({ status: 'sent' });
    expect(await post({}, same)).toMatchObject({ httpStatus: 429, status: 'unavailable' });
    expect(await post()).toMatchObject({ status: 'sent' });

    jest.advanceTimersByTime(61 * 60 * 1000);
    expect(await post({}, same)).toMatchObject({ status: 'sent' });
  });

  test('stops after twenty messages in an hour from everybody together', async () => {
    for (let count = 0; count < 20; count += 1) await post();
    expect(await post()).toMatchObject({ httpStatus: 429 });
    expect(sendMail).toHaveBeenCalledTimes(20);
  });

  test.each(['null', '7', 'not json'])('rejects a body that is no object: %s', async (body) => {
    const response = await POST(new Request('http://localhost/api/send-mail', { method: 'POST', body }));
    expect(response.status).toBe(400);
    expect(await response.json()).toMatchObject({ status: 'invalid_request' });
  });

  test('returns field error codes for invalid fields, by the same rules as the form', async () => {
    expect(await post({ email: 'nope', phone: '1------' })).toMatchObject({
      httpStatus: 422,
      status: 'invalid_fields',
      errors: { email: 'invalid', phone: 'invalid' },
    });
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('hides mail server details from the visitor', async () => {
    sendMail.mockRejectedValue(Object.assign(new Error('bad login'), { code: 'EAUTH' }));
    expect(await post()).toEqual({ httpStatus: 500, success: false, status: 'unavailable' });
  });
});
