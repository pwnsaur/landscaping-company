import nodemailer from 'nodemailer';

import type { ContactFormMailErrorCode } from '@/types/contactForm';

import { readEnv } from './env';

/** The mailbox that contact form messages are sent from, as set in the environment. */
export const resolveMailConfig = () => {
  const user = readEnv('EMAIL_ADDRESS');
  const pass = readEnv('EMAIL_PASSWORD');
  const rawService = readEnv('EMAIL_SERVICE')?.toLowerCase();
  const service = rawService === 'google' || rawService === 'googlemail' ? 'gmail' : rawService;
  const to = readEnv('EMAIL_TO') || user;
  const from = readEnv('EMAIL_FROM') || user;

  if (!user || !pass || !service || !to || !from) return null;

  // Google shows its app passwords in groups of four.
  return { user, pass: service === 'gmail' ? pass.replace(/\s+/g, '') : pass, service, to, from };
};

export type MailConfig = NonNullable<ReturnType<typeof resolveMailConfig>>;

export const mailTransport = ({ service, user, pass }: MailConfig) =>
  nodemailer.createTransport({ service, auth: { user, pass } });

type MailError = Error & {
  code?: string;
  responseCode?: number;
  response?: string;
  command?: string;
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

/** What the server log should say about a mail that didn't go out. */
export const describeMailError = (error: unknown) => {
  const { code, responseCode, command, response, message } = error as MailError;
  return { mappedCode: mapMailError(error), code, responseCode, command, response, message };
};
