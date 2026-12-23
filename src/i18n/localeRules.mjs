/**
 * Languages: `/…` is Latvian, `/en/…` and `/ru/…` are prefixed; the app itself has all three under
 * `[locale]`. These rules do the translation between the two. They are plain configuration, which
 * the CDN applies on its own: a page is never held up by code that has to run first.
 *
 * A visitor always gets the language of the link they followed, whatever their browser is set to,
 * unless they chose another one on this site (the NEXT_LOCALE cookie, see src/i18n/routing.ts).
 */
const UNPREFIXED = '/:path((?!(?:lv|en|ru)(?:/|$)|api/|_next|_vercel|.*\\..*).*)';

const chosen = (locale) => ({ type: 'cookie', key: 'NEXT_LOCALE', value: locale });

/** @returns {import('next/dist/lib/load-custom-routes').Redirect[]} */
const keepChosen = (locale) => {
  const when = {
    has: [chosen(locale)],
    // Only pages opened from outside. Moving around the site always means the language in the link.
    missing: [{ type: 'header', key: 'rsc' }],
    permanent: false,
  };
  return [
    { source: '/', destination: `/${locale}`, ...when },
    { source: UNPREFIXED, destination: `/${locale}/:path`, ...when },
  ];
};

/**
 * Latvian pages have one address. Except for someone who chose another language and now asks for
 * Latvian by name: without `/lv` they would be sent straight back (`LanguageSwitcher` then
 * remembers the new choice).
 */
const plainLatvian = { missing: [chosen('en'), chosen('ru')], permanent: false };

/** @type {import('next/dist/lib/load-custom-routes').Redirect[]} */
export const localeRedirects = [
  { source: '/lv', destination: '/', ...plainLatvian },
  { source: '/lv/:path*', destination: '/:path*', ...plainLatvian },
  ...keepChosen('en'),
  ...keepChosen('ru'),
];

export const localeRewrites = [
  { source: '/', destination: '/lv' },
  { source: UNPREFIXED, destination: '/lv/:path' },
];
