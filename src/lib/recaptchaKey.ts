/** reCAPTCHA v3 site key: the public variable wins, the server-only one is a fallback. */
export const resolveRecaptchaSiteKey = () => {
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

  return readEnv(
    'NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY',
    'GOOGLE_RECAPTCHA_SITE_KEY'
  );
};
