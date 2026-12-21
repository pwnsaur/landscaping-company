import { getTranslations } from 'next-intl/server';

import type { Locale } from '@/i18n/routing';
import type { SchemaCopy } from '@/lib/structuredData';

/** Translated words for the JSON-LD schemas. */
export const getSchemaCopy = async (locale: Locale): Promise<SchemaCopy> => {
  const t = await getTranslations({ locale, namespace: 'metadata' });
  return {
    description: t('siteDescription'),
    country: t('country'),
    serviceType: t('serviceType'),
  };
};
