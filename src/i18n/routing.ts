import { defineRouting } from 'next-intl/routing';

/**
 * Site languages. Latvian is the source language and lives at `/…`;
 * English and Russian get a prefix (`/en/…`, `/ru/…`).
 */
export const routing = defineRouting({
  locales: ['lv', 'en', 'ru'],
  defaultLocale: 'lv',
  localePrefix: 'as-needed',
  // Remember an explicit choice for a year. The proxy hides the browser language from
  // detection, so only this cookie can redirect `/`. It is set when a visitor picks a language
  // in the switcher or opens an `/en` or `/ru` page.
  localeCookie: { maxAge: 60 * 60 * 24 * 365 },
  // hreflang comes from page metadata and the sitemap instead of a Link header.
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];

/** Locales whose content is machine-translated from Latvian. */
export type TranslatedLocale = Exclude<Locale, 'lv'>;

/** BCP 47 tags for `Intl` formatting and Open Graph. */
export const LOCALE_TAGS: Record<Locale, { intl: string; og: string; label: string }> = {
  lv: { intl: 'lv-LV', og: 'lv_LV', label: 'Latviešu' },
  en: { intl: 'en-GB', og: 'en_GB', label: 'English' },
  ru: { intl: 'ru-RU', og: 'ru_RU', label: 'Русский' },
};

/** Path for a locale: `/projects` → `/en/projects`; Latvian stays unprefixed. */
export const localizedPath = (locale: Locale, path: string) => {
  if (locale === routing.defaultLocale) return path;
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
};
