import { notFound } from 'next/navigation';
import * as rootParams from 'next/root-params';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';

import { typesetMessages } from '@/i18n/typeset';

import { routing } from './routing';

/** Per-request i18n config. The locale comes from the `[locale]` root segment. */
export default getRequestConfig(async ({ locale }) => {
  let resolved = locale;

  if (!resolved) {
    const param = await rootParams.locale();
    if (!hasLocale(routing.locales, param)) notFound();
    resolved = param;
  }

  return {
    locale: resolved,
    messages: typesetMessages((await import(`./messages/${resolved}.json`)).default),
    timeZone: 'Europe/Riga',
  };
});
