import type {
  ContactFormErrors,
  ContactFormFieldName,
  ContactFormFields,
} from '@/types/contactForm';

export const CONTACT_FORM_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  phoneMin: 7,
  phoneMax: 32,
  messageMin: 10,
  messageMax: 1500,
  topicMax: 120,
} as const;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
/** Any country's number, however it is written: `+371 20 000 000`, `8 (999) 123-45-67`, `(030) 123/456`. */
const PHONE_PATTERN = /^[+(\d][\d\s+()./\-‐‑–]{6,31}$/;
const CONTROL_CHAR_PATTERN = /[\u0000-\u001f\u007f]/g;
/** Same, but keeps tabs and line breaks. */
const MULTILINE_CONTROL_CHAR_PATTERN = /[\u0000-\u0008\u000b-\u001f\u007f]/g;

const sanitizeSingleLine = (value: string) => {
  return value
    .replace(CONTROL_CHAR_PATTERN, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

/** Tidies whitespace but keeps the paragraphs the visitor wrote. */
const sanitizeMultiline = (value: string) => {
  return value
    .replace(/\r\n?/g, '\n')
    .replace(MULTILINE_CONTROL_CHAR_PATTERN, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
};

const asString = (value: unknown) => {
  return typeof value === 'string' ? value : '';
};

export const normalizeContactFormFields = (
  input: Partial<Record<ContactFormFieldName, unknown>>
): ContactFormFields => {
  return {
    name: sanitizeSingleLine(asString(input.name)),
    email: sanitizeSingleLine(asString(input.email)).toLowerCase(),
    phone: sanitizeSingleLine(asString(input.phone)),
    message: sanitizeMultiline(asString(input.message)),
  };
};

/** What the message is about, if the visitor came from a project or service. Never an error: it is only a hint. */
export const normalizeTopic = (value: unknown) =>
  sanitizeSingleLine(asString(value)).slice(0, CONTACT_FORM_LIMITS.topicMax);

/** Returns an error code per invalid field (see ContactFormErrorCode); the UI translates it. */
export const validateContactFormFields = (
  values: ContactFormFields
): ContactFormErrors => {
  const errors: ContactFormErrors = {};

  if (!values.name) {
    errors.name = 'required';
  } else if (values.name.length < CONTACT_FORM_LIMITS.nameMin) {
    errors.name = 'tooShort';
  } else if (values.name.length > CONTACT_FORM_LIMITS.nameMax) {
    errors.name = 'tooLong';
  }

  if (!values.email) {
    errors.email = 'required';
  } else if (!EMAIL_PATTERN.test(values.email)) {
    errors.email = 'invalid';
  }

  if (!values.phone) {
    errors.phone = 'required';
  } else if (
    values.phone.length < CONTACT_FORM_LIMITS.phoneMin ||
    values.phone.length > CONTACT_FORM_LIMITS.phoneMax ||
    !PHONE_PATTERN.test(values.phone)
  ) {
    errors.phone = 'invalid';
  }

  if (!values.message) {
    errors.message = 'required';
  } else if (values.message.length < CONTACT_FORM_LIMITS.messageMin) {
    errors.message = 'tooShort';
  } else if (values.message.length > CONTACT_FORM_LIMITS.messageMax) {
    errors.message = 'tooLong';
  }

  return errors;
};

export const hasContactFormErrors = (errors: ContactFormErrors) => {
  return Object.values(errors).some(Boolean);
};

export const getContactFieldError = (
  fieldName: ContactFormFieldName,
  values: ContactFormFields
) => {
  return validateContactFormFields(values)[fieldName];
};

export const isContactFormFieldName = (value: string): value is ContactFormFieldName => {
  return ['name', 'email', 'phone', 'message'].includes(value);
};

export const escapeHtml = (value: string) => {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};
