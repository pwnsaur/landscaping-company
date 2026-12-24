import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

import { LOCALE_TAGS, routing } from '@/i18n/routing';
import type {
  ContactFormApiResponse,
  ContactFormFields,
  ContactFormMailErrorCode,
  ContactFormPayload,
} from '@/types/contactForm';
import {
  escapeHtml,
  hasContactFormErrors,
  normalizeContactFormFields,
  normalizeTopic,
  validateContactFormFields,
} from '@/utils/contactFormValidation';

type RecaptchaVerifyResponse = {
  success?: boolean;
  score?: number;
  action?: string;
};

type MailError = Error & {
  code?: string;
  responseCode?: number;
  response?: string;
  command?: string;
};

const RECAPTCHA_VERIFY_URL = 'https://www.google.com/recaptcha/api/siteverify';
const RECAPTCHA_ACTION = 'contact_form_submit';
const RECAPTCHA_MIN_SCORE = 0.5;
/** Faster than any person: only scripts fill four fields in this time. */
const MIN_FORM_FILL_TIME_MS = 1200;

export const runtime = 'nodejs';

const jsonResponse = (payload: ContactFormApiResponse, status: number) => {
  return NextResponse.json(payload, { status });
};

const getClientIp = (request: Request) => {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (!forwardedFor) {
    return undefined;
  }

  return forwardedFor.split(',')[0]?.trim();
};

const verifyRecaptcha = async (recaptchaToken: string, clientIp?: string) => {
  const secret = process.env.GOOGLE_RECAPTCHA_SECRET_KEY;

  if (!secret) {
    console.error('[send-mail] Missing GOOGLE_RECAPTCHA_SECRET_KEY');
    return false;
  }

  const params = new URLSearchParams({
    secret,
    response: recaptchaToken,
  });

  if (clientIp) {
    params.set('remoteip', clientIp);
  }

  try {
    const recaptchaResponse = await fetch(RECAPTCHA_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params,
      cache: 'no-store',
      // The form gives up after 15 s; answer before that.
      signal: AbortSignal.timeout(8_000),
    });

    if (!recaptchaResponse.ok) {
      return false;
    }

    const data = (await recaptchaResponse.json()) as RecaptchaVerifyResponse;

    return (
      Boolean(data.success) &&
      (data.score ?? 0) >= RECAPTCHA_MIN_SCORE &&
      data.action === RECAPTCHA_ACTION
    );
  } catch (error) {
    console.error('[send-mail] Failed to verify recaptcha', error);
    return false;
  }
};

const resolveMailConfig = () => {
  const readEnv = (...keys: string[]) => {
    for (const key of keys) {
      const rawValue = process.env[key];
      if (typeof rawValue !== 'string') {
        continue;
      }

      const value = rawValue.trim();
      if (value) {
        return value;
      }
    }

    return undefined;
  };

  const user = readEnv('EMAIL_ADDRESS');
  const pass = readEnv('EMAIL_PASSWORD');
  const rawService = readEnv('EMAIL_SERVICE')?.toLowerCase();
  const service =
    rawService === 'google' || rawService === 'googlemail'
      ? 'gmail'
      : rawService;
  const to = readEnv('EMAIL_TO') || user;
  const from = readEnv('EMAIL_FROM') || user;
  const isGmailTransport = service === 'gmail';
  const normalizedPass =
    pass && isGmailTransport ? pass.replace(/\s+/g, '') : pass;

  if (!user || !normalizedPass || !service || !to || !from) {
    return null;
  }

  return {
    user,
    pass: normalizedPass,
    service,
    to,
    from,
  };
};

/** Classifies a mail failure for the server log. Visitors only ever see "unavailable". */
const mapMailError = (error: unknown): ContactFormMailErrorCode => {
  const typed = error as MailError;
  const code = typed?.code || '';
  const responseCode = typed?.responseCode;
  const response = typed?.response || '';

  if (
    code === 'EAUTH' &&
    (responseCode === 534 ||
      response.toLowerCase().includes('application-specific password required'))
  ) {
    // Gmail needs an App Password, not the account password.
    return 'mail_app_password_required';
  }

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
    return 'mail_auth_failed';
  }

  if (
    code === 'ENOTFOUND' ||
    code === 'ECONNECTION' ||
    code === 'ETIMEDOUT' ||
    code === 'ESOCKET'
  ) {
    return 'mail_transport_unavailable';
  }

  return 'mail_send_failed';
};

/** The visitor's site language, for the email (it is written in Latvian for the owner). */
const languageName = (locale: unknown) => {
  const known = routing.locales.find((item) => item === locale);
  return LOCALE_TAGS[known ?? routing.defaultLocale].label;
};

type EmailContent = ContactFormFields & { language: string; topic: string };

const asEmailHtml = ({
  name,
  email,
  phone,
  message,
  language,
  topic,
}: EmailContent) => {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br/>');

  return `
    <div>
      <p><strong>Vārds:</strong> ${safeName}</p>
      <p><strong>E-pasts:</strong> ${safeEmail}</p>
      <p><strong>Tālrunis:</strong> ${safePhone}</p>
      <p><strong>Valoda:</strong> ${escapeHtml(language)}</p>
      ${topic && `<p><strong>Par:</strong> ${escapeHtml(topic)}</p>`}
      <p><strong>Ziņojums:</strong></p>
      <p>${safeMessage}</p>
    </div>
  `;
};

const asEmailText = ({
  name,
  email,
  phone,
  message,
  language,
  topic,
}: EmailContent) => {
  return [
    `Vārds: ${name}`,
    `E-pasts: ${email}`,
    `Tālrunis: ${phone}`,
    `Valoda: ${language}`,
    ...(topic ? [`Par: ${topic}`] : []),
    '',
    'Ziņojums:',
    message,
  ].join('\n');
};

export const POST = async (request: Request) => {
  // Not JSON at all, or JSON that isn't an object (`null`, a number): nothing the form sends.
  const payload = (await request.json().catch(() => null)) as Partial<ContactFormPayload> | null;

  if (payload === null || typeof payload !== 'object') {
    return jsonResponse(
      { success: false, status: 'invalid_request' },
      400
    );
  }

  if (typeof payload.website === 'string' && payload.website.trim() !== '') {
    return jsonResponse(
      { success: false, status: 'invalid_request' },
      400
    );
  }

  // A duration, not a timestamp: a visitor whose clock is wrong, or who leaves the page
  // open for hours before writing, must still get through.
  if (typeof payload.fillTimeMs !== 'number' || !(payload.fillTimeMs >= MIN_FORM_FILL_TIME_MS)) {
    return jsonResponse(
      { success: false, status: 'invalid_request' },
      400
    );
  }

  const normalizedFields = normalizeContactFormFields(payload);
  const language = languageName(payload.locale);
  const topic = normalizeTopic(payload.topic);
  const validationErrors = validateContactFormFields(normalizedFields);

  if (hasContactFormErrors(validationErrors)) {
    return jsonResponse(
      { success: false, status: 'invalid_fields', errors: validationErrors },
      422
    );
  }

  if (!payload.recaptcha || typeof payload.recaptcha !== 'string') {
    return jsonResponse(
      { success: false, status: 'security_failed' },
      400
    );
  }

  const recaptchaIsValid = await verifyRecaptcha(
    payload.recaptcha,
    getClientIp(request)
  );

  if (!recaptchaIsValid) {
    return jsonResponse(
      { success: false, status: 'security_failed' },
      400
    );
  }

  const mailConfig = resolveMailConfig();
  if (!mailConfig) {
    console.error('[send-mail] Missing email env configuration', { code: 'mail_config_missing' });
    return jsonResponse(
      { success: false, status: 'unavailable' },
      500
    );
  }

  const transportBase = {
    auth: {
      user: mailConfig.user,
      pass: mailConfig.pass,
    },
  };

  const transporter = nodemailer.createTransport({
    service: mailConfig.service,
    ...transportBase,
  });

  try {
    await transporter.sendMail({
      from: `"Kontaktforma" <${mailConfig.from}>`,
      to: mailConfig.to,
      replyTo: normalizedFields.email,
      subject: `Jauns pieprasījums no ${normalizedFields.name}`,
      text: asEmailText({ ...normalizedFields, language, topic }),
      html: asEmailHtml({ ...normalizedFields, language, topic }),
    });

    return jsonResponse(
      { success: true, status: 'sent' },
      200
    );
  } catch (error: unknown) {
    const mappedCode = mapMailError(error);
    const typedError = error as MailError;
    console.error('[send-mail] Failed to send email', {
      mappedCode,
      code: typedError?.code,
      responseCode: typedError?.responseCode,
      command: typedError?.command,
      response: typedError?.response,
      message: typedError?.message,
    });

    return jsonResponse(
      { success: false, status: 'unavailable' },
      500
    );
  }
};
