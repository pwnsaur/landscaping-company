import { localizedPath, routing, type Locale } from '@/i18n/routing';
import { absoluteUrl, getSiteUrl, SITE_NAME } from '@/lib/site';
import { EMPTY_SITE_SETTINGS, socialLinks, type SiteSettings } from '@/lib/siteSettings';

/** Translated words the schemas need (from the `metadata` message namespace). */
export type SchemaCopy = { description: string; country: string; serviceType: string };

/** The business itself, rendered once in the root layout. Contact fields come from Contentful "Site Settings". */
export const businessSchema = (
  locale: Locale,
  copy: SchemaCopy,
  settings: SiteSettings = EMPTY_SITE_SETTINGS
) => {
  const sameAs = socialLinks(settings).map((link) => link.href);

  return {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${getSiteUrl()}/#business`,
    name: SITE_NAME,
    description: copy.description,
    url: absoluteUrl(localizedPath(locale, '/')),
    logo: absoluteUrl('/apple-icon.png'),
    ...(settings.phone && { telephone: settings.phone }),
    ...(settings.email && { email: settings.email }),
    ...(settings.address && {
      address: { '@type': 'PostalAddress', streetAddress: settings.address, addressCountry: 'LV' },
    }),
    areaServed: settings.serviceArea
      ? { '@type': 'Place', name: settings.serviceArea }
      : { '@type': 'Country', name: copy.country },
    ...(sameAs.length > 0 && { sameAs }),
    knowsLanguage: [...routing.locales],
  };
};

/** `path` is the full, already-localized path (e.g. `/en/projects`). */
type Crumb = { name: string; path: string };

export const breadcrumbSchema = (crumbs: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((crumb, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: crumb.name,
    item: absoluteUrl(crumb.path),
  })),
});

export const serviceSchema = ({
  name,
  description,
  path,
  image,
  locale,
  copy,
}: {
  name: string;
  description?: string;
  /** Full, already-localized path. */
  path: string;
  image?: string;
  locale: Locale;
  copy: SchemaCopy;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  description,
  url: absoluteUrl(path),
  image,
  inLanguage: locale,
  serviceType: copy.serviceType,
  provider: { '@id': `${getSiteUrl()}/#business` },
  areaServed: { '@type': 'Country', name: copy.country },
});

export const projectSchema = ({
  name,
  description,
  path,
  image,
  date,
  locale,
}: {
  name: string;
  description?: string;
  /** Full, already-localized path. */
  path: string;
  image?: string;
  date?: string;
  locale: Locale;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'CreativeWork',
  name,
  description,
  url: absoluteUrl(path),
  image,
  inLanguage: locale,
  dateCreated: date,
  creator: { '@id': `${getSiteUrl()}/#business` },
});
