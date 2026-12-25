import { LOCALE_TAGS, routing } from '@/i18n/routing';
import type { ContactFormFields } from '@/types/contactForm';

import { escapeHtml } from './contactFormValidation';
import type { RobotCheck } from './robotCheck';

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

type Message = {
  fields: ContactFormFields;
  /** The language the visitor read the site in. */
  locale: unknown;
  /** The project or service the message is about. */
  topic: string;
  check: RobotCheck;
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

/** A message from the form as the owner reads it. */
export const contactEmail = ({ fields, locale, topic, check }: Message) => {
  const content = { ...fields, language: languageName(locale), topic, doubt: asDoubt(check) };

  return {
    subject: `${check.isPerson ? 'Jauns' : 'Pārbaudīt: jauns'} pieprasījums no ${fields.name}`,
    text: asEmailText(content),
    html: asEmailHtml(content),
  };
};
