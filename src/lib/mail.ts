import nodemailer from 'nodemailer';

/** The mailbox that contact form messages are sent from, as set in the environment. */

const readEnv = (key: string) => process.env[key]?.trim() || undefined;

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
