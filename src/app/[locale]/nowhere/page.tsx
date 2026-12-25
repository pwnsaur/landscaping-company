import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations('notFound');
  return { title: t('title') };
};

/**
 * What every address that doesn't exist shows (see the end of `localeRules.mjs`): the 404 in
 * the normal layout. One page for all of them, built ahead like the others, so that a wrong address
 * is answered at once and nothing has to be made for it.
 */
const Nowhere = () => notFound();

export default Nowhere;
