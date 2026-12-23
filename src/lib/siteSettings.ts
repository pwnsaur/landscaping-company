import type { TypeSiteSettings } from '@/types/contentfulTypes';
import { getAssetImageData, type AssetImageData } from '@/utils/contentfulAsset';

/** Contact details (and the About photo) as plain, serialisable data, safe to pass to client components. */
export type SiteSettings = {
  phone?: string;
  email?: string;
  address?: string;
  serviceArea?: string;
  hours?: string;
  facebook?: string;
  instagram?: string;
  aboutImage?: AssetImageData;
};

export const EMPTY_SITE_SETTINGS: SiteSettings = {};

const clean = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

export const toSiteSettings = (entry: TypeSiteSettings | null): SiteSettings => {
  if (!entry) return EMPTY_SITE_SETTINGS;

  const { phone, email, address, serviceArea, hours, facebook, instagram, aboutImage } =
    entry.fields;

  return {
    phone: clean(phone),
    email: clean(email),
    address: clean(address),
    serviceArea: clean(serviceArea),
    hours: clean(hours),
    facebook: clean(facebook),
    instagram: clean(instagram),
    aboutImage: getAssetImageData(aboutImage) ?? undefined,
  };
};

/** `tel:` href: digits and a leading plus only. */
export const phoneHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

/** The address on a map, in the visitor's map app where there is one. */
export const mapHref = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export const socialLinks = (settings: SiteSettings) =>
  [
    { label: 'Facebook', href: settings.facebook },
    { label: 'Instagram', href: settings.instagram },
  ].filter((link): link is { label: string; href: string } => Boolean(link.href));

export const hasContactDetails = (settings: SiteSettings) =>
  Object.entries(settings).some(([key, value]) => key !== 'aboutImage' && Boolean(value));
