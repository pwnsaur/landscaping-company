import { absoluteUrl, getSiteUrl, SITE_DESCRIPTION, SITE_NAME } from '@/lib/site';

/** The business itself, rendered once in the root layout. */
export const businessSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'HomeAndConstructionBusiness',
  '@id': `${getSiteUrl()}/#business`,
  name: SITE_NAME,
  description: SITE_DESCRIPTION,
  url: getSiteUrl(),
  logo: absoluteUrl('/apple-icon.png'),
  areaServed: { '@type': 'Country', name: 'Latvija' },
  knowsLanguage: 'lv',
});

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
}: {
  name: string;
  description?: string;
  path: string;
  image?: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'Service',
  name,
  description,
  url: absoluteUrl(path),
  image,
  serviceType: 'Ainavu darbi',
  provider: { '@id': `${getSiteUrl()}/#business` },
  areaServed: { '@type': 'Country', name: 'Latvija' },
});

export const projectSchema = ({
  name,
  description,
  path,
  image,
  date,
}: {
  name: string;
  description?: string;
  path: string;
  image?: string;
  date?: string;
}) => ({
  '@context': 'https://schema.org',
  '@type': 'CreativeWork',
  name,
  description,
  url: absoluteUrl(path),
  image,
  dateCreated: date,
  creator: { '@id': `${getSiteUrl()}/#business` },
});
