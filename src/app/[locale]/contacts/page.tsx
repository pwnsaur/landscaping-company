import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';

import ContactsContent from '@/components/contacts/ContactsContent';
import Texts from '@/i18n/Texts';
import { getProjects, getServices, getSiteSettings } from '@/lib/contentfulData';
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

const ContactsPage = async () => {
  const locale = await getLocale();
  const [{ phone, email, hours, address, serviceArea }, projects, services] = await Promise.all([
    getSiteSettings(locale),
    getProjects(locale),
    getServices(locale),
  ]);
  const topics = Object.fromEntries([...projects, ...services].map(({ fields }) => [fields.slug, fields.title]));

  const recaptchaKey = resolveRecaptchaSiteKey();

  if (!recaptchaKey) {
    console.warn(
      '[contacts] No reCAPTCHA site key (NEXT_PUBLIC_GOOGLE_RECAPTCHA_SITE_KEY or GOOGLE_RECAPTCHA_SITE_KEY); every message will arrive marked for a second look.'
    );
  }

  return (
    <Texts of={['form']}>
      <ContactsContent
        recaptchaKey={recaptchaKey}
        phone={phone}
        email={email}
        hours={hours}
        address={address}
        serviceArea={serviceArea}
        topics={topics}
      />
    </Texts>
  );
};

export default ContactsPage;
