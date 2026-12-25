import { localizedPath, routing, type Locale } from '@/i18n/routing';
import { absoluteUrl, getSiteUrl, SITE_NAME } from '@/lib/site';
import { EMPTY_SITE_SETTINGS, type SiteSettings } from '@/lib/siteSettings';

/** Translated words the schemas need (from the `metadata` message namespace). */
export type SchemaCopy = { description: string; country: string; serviceType: string };

/** "Cēsu iela 10, Sigulda, LV-2150": street, town and postcode, the way addresses are written in Latvia. */
const postalAddress = (address: string) => {
  const parts = address.split(',').map((part) => part.trim());
  const postalCode = parts.find((part) => /^LV-\d{4}$/.test(part));
  const [streetAddress, ...towns] = parts.filter((part) => part && part !== postalCode);

  return {
    '@type': 'PostalAddress',
    streetAddress,
    ...(towns.length > 0 && { addressLocality: towns.join(', ') }),
    ...(postalCode && { postalCode }),
    addressCountry: 'LV',
  };
};

const DAYS: Record<string, string> = { P: 'Mo', O: 'Tu', T: 'We', C: 'Th', Pk: 'Fr', S: 'Sa', Sv: 'Su' };

/** "P.–Pk. 8:00–17:00" as search engines read it: "Mo-Fr 08:00-17:00". Hours written in another way are left out. */
const openingHours = (hours: string) => {
  const [, from = '', to = '', opens = '', closes = ''] =
    /^(\p{L}+)\.?\s*[-–]\s*(\p{L}+)\.?,?\s+(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/u.exec(hours) ?? [];
  if (!DAYS[from] || !DAYS[to]) return undefined;
  return `${DAYS[from]}-${DAYS[to]} ${opens.padStart(5, '0')}-${closes.padStart(5, '0')}`;
};

/** The business itself, rendered once in the root layout. Contact fields come from Contentful "Site Settings". */
export const businessSchema = (
  locale: Locale,
  copy: SchemaCopy,
  settings: SiteSettings = EMPTY_SITE_SETTINGS,
  /** The hours as Contentful has them, whatever the language of the page. */
  latvianHours = ''
) => {
  const hours = openingHours(latvianHours);

  return {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    '@id': `${getSiteUrl()}/#business`,
    name: SITE_NAME,
    description: copy.description,
    url: absoluteUrl(localizedPath(locale, '/')),
    logo: absoluteUrl('/apple-icon.png'),
    image: absoluteUrl('/og-image.jpg'),
    ...(settings.phone && { telephone: settings.phone }),
    ...(settings.email && { email: settings.email }),
    ...(settings.address && { address: postalAddress(settings.address) }),
    ...(hours && { openingHours: hours }),
    areaServed: settings.serviceArea
      ? { '@type': 'Place', name: settings.serviceArea }
      : { '@type': 'Country', name: copy.country },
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
