import type { Metadata } from 'next';

import ContactsPageClient from '@/app/contacts/page-client';
import { pageMetadata } from '@/lib/site';

export const metadata: Metadata = pageMetadata({
  title: 'Kontakti',
  description:
    'Sazinieties ar Brasika ainavu komandu. Aprakstiet situāciju un sagatavosim ieteicamo darbu plānu.',
  path: '/contacts',
});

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

const ContactsPage = () => {
  const recaptchaKey = resolveRecaptchaSiteKey();

  if (!recaptchaKey) {
    console.warn(
      '[contacts] No reCAPTCHA site key (NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY or GOOGLE_RECAPTCHA_SITE_KEY); the contact form is disabled.'
    );
  }

  return <ContactsPageClient recaptchaKey={recaptchaKey} />;
};

export default ContactsPage;
