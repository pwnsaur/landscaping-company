import { defineRouting } from 'next-intl/routing';

/**
 * Site languages. Latvian is the source language and lives at `/…`;
 * English and Russian get a prefix (`/en/…`, `/ru/…`).
 */
export const routing = defineRouting({
  locales: ['lv', 'en', 'ru'],
  defaultLocale: 'lv',
  localePrefix: 'as-needed',
  // The choice is remembered by `rememberLocale` below and read by the redirects in localeRules.mjs.
  localeCookie: false,
  // hreflang comes from page metadata and the sitemap instead of a Link header.
  alternateLinks: false,
});

/** Also named in localeRules.mjs. */
const LOCALE_COOKIE = 'NEXT_LOCALE';

/** Pages opened without a language prefix lead to this language from now on, for a year. Only for a language somebody picked. */
export const rememberLocale = (locale: Locale) => {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
};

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
