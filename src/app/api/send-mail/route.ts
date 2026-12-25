import { NextResponse } from 'next/server';

import { LOCALE_TAGS, routing } from '@/i18n/routing';
import { mailTransport, resolveMailConfig } from '@/lib/mail';
import { createRateLimit } from '@/lib/rateLimit';
import { checkForRobot, type RobotCheck } from '@/lib/robotCheck';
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

type MailError = Error & {
  code?: string;
  responseCode?: number;
  response?: string;
  command?: string;
};

/** Faster than any person: only scripts fill four fields in this time. */
const MIN_FORM_FILL_TIME_MS = 1200;

const HOUR_MS = 60 * 60 * 1000;
/** More than anybody writes to a landscaper in an hour, from one connection and from all together. */
const mayWrite = createRateLimit({ max: 5, windowMs: HOUR_MS });
/** The mailbox itself may send a few hundred a day; past that Gmail closes it for a while. */
const mayReachInbox = createRateLimit({ max: 20, windowMs: HOUR_MS });
/** Messages nobody vouches for have a small door of their own: robots can't crowd out the others. */
const mayReachInboxUnsure = createRateLimit({ max: 5, windowMs: HOUR_MS });

export const runtime = 'nodejs';
/** The spam check may take 5 s and the mail server a few more. */
export const maxDuration = 30;

const jsonResponse = (payload: ContactFormApiResponse, status: number) => {
  return NextResponse.json(payload, { status });
};

const tooMany = () => {
  console.warn('[send-mail] Too many messages in an hour');
  return jsonResponse({ success: false, status: 'unavailable' }, 429);
};

/** Vercel writes this header itself, so a visitor can't choose it. */
const getClientIp = (request: Request) => {
  const forwardedFor = request.headers.get('x-forwarded-for');
  return forwardedFor?.split(',')[0]?.trim() || 'unknown';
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

/** Why a message is marked, in the words of the email. Nothing when Google took the writer for a person. */
const asDoubt = ({ isPerson, score }: RobotCheck) => {
  if (isPerson) return '';
  const reason = score === undefined ? 'Google to nevarēja pārbaudīt' : `Google vērtējums: ${score} no 1`;
  return `Varbūt to rakstīja robots (${reason}). Tā gadās arī īstiem cilvēkiem, tāpēc ziņojums ir atsūtīts.`;
};

type EmailContent = ContactFormFields & { language: string; topic: string; doubt: string };

const asEmailHtml = ({
  name,
  email,
  phone,
  message,
  language,
  topic,
  doubt,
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
      ${doubt && `<hr/><p>${escapeHtml(doubt)}</p>`}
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
  doubt,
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
    ...(doubt ? ['', '--', doubt] : []),
  ].join('\n');
};

export const POST = async (request: Request) => {
  // Browsers say where a request comes from: only our own pages have this form.
  const cameFrom = request.headers.get('sec-fetch-site');
  if (cameFrom && cameFrom !== 'same-origin') {
    return jsonResponse(
      { success: false, status: 'invalid_request' },
      403
    );
  }

  // Not JSON at all, or JSON that isn't an object (`null`, a number): nothing the form sends.
  const payload = (await request.json().catch(() => null)) as Partial<ContactFormPayload> | null;

  if (payload === null || typeof payload !== 'object') {
    return jsonResponse(
      { success: false, status: 'invalid_request' },
      400
    );
  }

  // The same answer as when the mail server is down: a robot learns nothing from it, and should a
  // person ever end up here, they keep their text and are told to call.
  if (typeof payload.trap === 'string' && payload.trap.trim() !== '') {
    return jsonResponse(
      { success: false, status: 'unavailable' },
      503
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

  if (!mayWrite(getClientIp(request))) {
    return tooMany();
  }

  const check = await checkForRobot(payload.recaptcha, request.headers.get('host'));

  // Neither Google nor a browser speaks for it: a script that writes here directly.
  if (!check.isPerson && !cameFrom) {
    return jsonResponse(
      { success: false, status: 'unavailable' },
      503
    );
  }

  // People score low too, so an unsure message arrives like any other, only marked.
  if (!(check.isPerson ? mayReachInbox : mayReachInboxUnsure)('all')) {
    return tooMany();
  }

  const mailConfig = resolveMailConfig();
  if (!mailConfig) {
    console.error('[send-mail] Missing email env configuration', { code: 'mail_config_missing' });
    return jsonResponse(
      { success: false, status: 'unavailable' },
      500
    );
  }

  const doubt = asDoubt(check);

  try {
    await mailTransport(mailConfig).sendMail({
      from: `"Kontaktforma" <${mailConfig.from}>`,
      to: mailConfig.to,
      replyTo: normalizedFields.email,
      subject: `${check.isPerson ? 'Jauns' : 'Pārbaudīt: jauns'} pieprasījums no ${normalizedFields.name}`,
      text: asEmailText({ ...normalizedFields, language, topic, doubt }),
      html: asEmailHtml({ ...normalizedFields, language, topic, doubt }),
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
