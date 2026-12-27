import { resolveRecaptchaSiteKey } from '@/lib/recaptchaKey';

describe('resolveRecaptchaSiteKey', () => {
  const original = process.env;

  beforeEach(() => {
    process.env = { ...original, NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY: undefined, GOOGLE_RECAPTCHA_SITE_KEY: undefined };
  });

  afterAll(() => {
    process.env = original;
  });

  test('prefers the public key when both env vars are present', () => {
    process.env.NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY = 'public-key';
    process.env.GOOGLE_RECAPTCHA_SITE_KEY = 'server-key';

    expect(resolveRecaptchaSiteKey()).toBe('public-key');
  });

  test('falls back to the server key when the public key is missing', () => {
    process.env.GOOGLE_RECAPTCHA_SITE_KEY = 'server-key';

    expect(resolveRecaptchaSiteKey()).toBe('server-key');
  });

  test('returns undefined when neither env var is configured', () => {
    expect(resolveRecaptchaSiteKey()).toBeUndefined();
  });
});
