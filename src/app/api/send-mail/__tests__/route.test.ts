/** @jest-environment node */
import nodemailer from 'nodemailer';

import { POST } from '@/app/api/send-mail/route';

jest.mock('nodemailer', () => ({ __esModule: true, default: { createTransport: jest.fn() } }));

const sendMail = jest.fn();
const originalEnv = process.env;

const post = async (overrides: Record<string, unknown> = {}) => {
  const response = await POST(
    new Request('http://localhost/api/send-mail', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Anna Bērziņa',
        email: 'anna@example.com',
        phone: '+371 20 000 000',
        message: 'Labdien!\nMums ir dārzs Ādažos.\n\nPaldies, <Anna>',
        website: '',
        recaptcha: 'token',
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
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, score: 0.9, action: 'contact_form_submit' }),
  });
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

afterAll(() => {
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
    ['a filled honeypot', { website: 'https://spam.example' }],
    ['an instant submit', { fillTimeMs: 200 }],
    ['no fill time', { fillTimeMs: undefined }],
  ])('rejects %s before calling any service', async (_, overrides) => {
    expect(await post(overrides)).toMatchObject({ httpStatus: 400, status: 'invalid_request' });
    expect(global.fetch).not.toHaveBeenCalled();
    expect(sendMail).not.toHaveBeenCalled();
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

  test('does not send when reCAPTCHA scores the visitor as a bot', async () => {
    jest.mocked(global.fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, score: 0.1, action: 'contact_form_submit' }),
    } as Response);
    expect(await post()).toMatchObject({ httpStatus: 400, status: 'security_failed' });
    expect(sendMail).not.toHaveBeenCalled();
  });

  test('hides mail server details from the visitor', async () => {
    sendMail.mockRejectedValue(Object.assign(new Error('bad login'), { code: 'EAUTH' }));
    expect(await post()).toEqual({ httpStatus: 500, success: false, status: 'unavailable' });
  });
});
