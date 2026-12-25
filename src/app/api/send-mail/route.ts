import { NextResponse } from 'next/server';

import { contactEmail } from '@/lib/contactEmail';
import {
  hasContactFormErrors,
  normalizeContactFormFields,
  normalizeTopic,
  validateContactFormFields,
} from '@/lib/contactFormValidation';
import { describeMailError, mailTransport, resolveMailConfig } from '@/lib/mail';
import { createRateLimit } from '@/lib/rateLimit';
import { checkForRobot } from '@/lib/robotCheck';
import type { ContactFormApiResponse, ContactFormErrors, ContactFormPayload, ContactFormStatus } from '@/types/contactForm';

export const runtime = 'nodejs';
/** The spam check may take 5 s and the mail server a few more. */
export const maxDuration = 30;

/** Faster than any person: only scripts fill four fields in this time. */
const MIN_FORM_FILL_TIME_MS = 1200;

const HOUR_MS = 60 * 60 * 1000;
/** More than anybody writes to a landscaper in an hour, from one connection and from all together. */
const mayWrite = createRateLimit({ max: 5, windowMs: HOUR_MS });
/** The mailbox itself may send a few hundred a day; past that Gmail closes it for a while. */
const mayReachInbox = createRateLimit({ max: 20, windowMs: HOUR_MS });
/** Messages nobody vouches for are counted apart, for one connection and for all together: they can't crowd out the others. */
const mayWriteUnsure = createRateLimit({ max: 3, windowMs: HOUR_MS });
const mayReachInboxUnsure = createRateLimit({ max: 12, windowMs: HOUR_MS });

const answer = (payload: ContactFormApiResponse, status: number) => NextResponse.json(payload, { status });

const refuse = (httpStatus: number, status: Exclude<ContactFormStatus, 'sent'>, errors?: ContactFormErrors) =>
  answer({ success: false, status, errors }, httpStatus);

const refuseTooMany = () => {
  console.warn('[send-mail] Too many messages in an hour');
  return refuse(429, 'unavailable');
};

/** Vercel writes this header itself, so a visitor can't choose it. */
const getClientIp = (request: Request) =>
  request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

/** Nothing when it isn't JSON at all, or JSON that isn't an object (`null`, a number): the form sends neither. */
const readPayload = async (request: Request) => {
  const payload = (await request.json().catch(() => null)) as Partial<ContactFormPayload> | null;
  return payload !== null && typeof payload === 'object' ? payload : undefined;
};

/** What only a script does. */
const refuseScript = ({ trap, fillTimeMs }: Partial<ContactFormPayload>) => {
  // The same answer as when the mail server is down: a robot learns nothing from it, and should a
  // person ever end up here, they keep their text and are told to call.
  if (typeof trap === 'string' && trap.trim() !== '') return refuse(503, 'unavailable');

  // A duration, not a timestamp: a visitor whose clock is wrong, or who leaves the page
  // open for hours before writing, must still get through.
  if (typeof fillTimeMs !== 'number' || !(fillTimeMs >= MIN_FORM_FILL_TIME_MS)) return refuse(400, 'invalid_request');
};

const send = async (message: Parameters<typeof contactEmail>[0]) => {
  const config = resolveMailConfig();
  if (!config) {
    console.error('[send-mail] Missing email env configuration', { code: 'mail_config_missing' });
    return refuse(500, 'unavailable');
  }

  try {
    await mailTransport(config).sendMail({
      from: `"Kontaktforma" <${config.from}>`,
      to: config.to,
      replyTo: message.fields.email,
      ...contactEmail(message),
    });
    return answer({ success: true, status: 'sent' }, 200);
  } catch (error: unknown) {
    console.error('[send-mail] Failed to send email', describeMailError(error));
    return refuse(500, 'unavailable');
  }
};

export const POST = async (request: Request) => {
  // Browsers say where a request comes from: only our own pages have this form.
  const cameFrom = request.headers.get('sec-fetch-site');
  if (cameFrom && cameFrom !== 'same-origin') return refuse(403, 'invalid_request');

  const payload = await readPayload(request);
  if (!payload) return refuse(400, 'invalid_request');
  const refusal = refuseScript(payload);
  if (refusal) return refusal;

  const fields = normalizeContactFormFields(payload);
  const errors = validateContactFormFields(fields);
  if (hasContactFormErrors(errors)) return refuse(422, 'invalid_fields', errors);

  const sender = getClientIp(request);
  if (!mayWrite(sender)) return refuseTooMany();

  const check = await checkForRobot(payload.recaptcha, request.headers.get('host'));
  // Neither Google nor a browser speaks for it: a script that writes here directly.
  if (!check.isPerson && !cameFrom) return refuse(503, 'unavailable');

  // People score low too, so an unsure message arrives like any other, only marked.
  const hasRoom = check.isPerson ? mayReachInbox('all') : mayWriteUnsure(sender) && mayReachInboxUnsure('all');
  if (!hasRoom) return refuseTooMany();

  return send({ fields, locale: payload.locale, topic: normalizeTopic(payload.topic), check });
};
