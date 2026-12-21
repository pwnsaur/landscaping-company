import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ContactsPageClient from '@/app/[locale]/contacts/page-client';
import { resolveRecaptchaSiteKey } from '@/lib/recaptchaKey';
import { pageMetadata } from '@/lib/site';

export const generateMetadata = async (): Promise<Metadata> => {
  const locale = await getLocale();
  const t = await getTranslations('contacts');

  return pageMetadata({
    locale,
    title: t('metaTitle'),
    description: t('metaDescription'),
    path: '/contacts',
  });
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
