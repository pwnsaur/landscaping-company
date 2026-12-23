'use client';

import { useTranslations } from 'next-intl';

import FactList, { type Fact } from '@/components/page/FactList';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { Inline, Text, TextLink } from '@/design-system';
import { mapHref, phoneHref, socialLinks, type SiteSettings } from '@/lib/siteSettings';

type ContactDetailsProps = {
  /** Which details to show, in order. Defaults to all of them. */
  fields?: Array<'phone' | 'email' | 'address' | 'serviceArea' | 'hours' | 'social'>;
  /** Override the settings from context (tests, previews). */
  settings?: SiteSettings;
};

const ALL_FIELDS: NonNullable<ContactDetailsProps['fields']> = [
  'phone',
  'email',
  'address',
  'serviceArea',
  'hours',
  'social',
];

/**
 * Contact details from Contentful "Site Settings" as a label/value list.
 * Renders nothing until the owner fills in at least one of the requested fields.
 */
const ContactDetails = ({ fields = ALL_FIELDS, settings }: ContactDetailsProps) => {
  const t = useTranslations('contactDetails');
  const fromContext = useSiteSettings();
  const details = settings ?? fromContext;
  const social = socialLinks(details);

  const rows: Fact[] = [];

  for (const field of fields) {
    if (field === 'phone' && details.phone) {
      rows.push({
        label: t('phone'),
        value: (
          <TextLink href={phoneHref(details.phone)} arrow='none'>
            {details.phone}
          </TextLink>
        ),
      });
    } else if (field === 'email' && details.email) {
      rows.push({
        label: t('email'),
        value: (
          <TextLink href={`mailto:${details.email}`} arrow='none'>
            {details.email}
          </TextLink>
        ),
      });
    } else if (field === 'address' && details.address) {
      rows.push({
        label: t('address'),
        value: (
          <TextLink href={mapHref(details.address)} arrow='none' target='_blank' rel='noreferrer'>
            {details.address}
          </TextLink>
        ),
      });
    } else if (field === 'serviceArea' && details.serviceArea) {
      rows.push({ label: t('serviceArea'), value: <Text>{details.serviceArea}</Text> });
    } else if (field === 'hours' && details.hours) {
      rows.push({ label: t('hours'), value: <Text>{details.hours}</Text> });
    } else if (field === 'social' && social.length > 0) {
      rows.push({
        label: t('social'),
        value: (
          <Inline gap={5}>
            {social.map((link) => (
              <TextLink key={link.label} href={link.href} arrow='none' target='_blank' rel='noreferrer'>
                {link.label}
              </TextLink>
            ))}
          </Inline>
        ),
      });
    }
  }

  return <FactList facts={rows} />;
};

export default ContactDetails;
