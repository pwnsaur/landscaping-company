import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations('notFound');
  return { title: t('title') };
};

/** Unknown paths inside a locale render the translated 404 inside the normal layout. */
const CatchAll = () => notFound();

export default CatchAll;
