import { readEnv } from './env';

/** reCAPTCHA v3 site key: the public variable wins, the server-only one is a fallback. */
export const resolveRecaptchaSiteKey = () =>
  readEnv('NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY') ?? readEnv('GOOGLE_RECAPTCHA_SITE_KEY');
