import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';

import Missing from '../Missing';

export const generateMetadata = async (): Promise<Metadata> => {
  const t = await getTranslations('notFound');
  return { title: t('title') };
};

/**
 * What every address that doesn't exist shows (see the end of `localeRules.mjs`): the 404 in
 * the normal layout. One page for all of them, built ahead like the others, so that a wrong address
 * is answered at once and nothing has to be made for it. It arrives as a finished page (`Missing`),
 * so there is something to read before the scripts are there, and without them.
 */
const Nowhere = () => <Missing />;

export default Nowhere;
