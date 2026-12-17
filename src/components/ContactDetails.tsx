'use client';

import FactList, { type Fact } from '@/components/page/FactList';
import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { Inline, Text, TextLink } from '@/design-system';
import { phoneHref, socialLinks, type SiteSettings } from '@/lib/siteSettings';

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
  const fromContext = useSiteSettings();
  const details = settings ?? fromContext;
  const social = socialLinks(details);

  const rows: Fact[] = [];

  for (const field of fields) {
    if (field === 'phone' && details.phone) {
      rows.push({
        label: 'Tālrunis',
        value: (
          <TextLink href={phoneHref(details.phone)} arrow='none'>
            {details.phone}
          </TextLink>
        ),
      });
    } else if (field === 'email' && details.email) {
      rows.push({
        label: 'E-pasts',
        value: (
          <TextLink href={`mailto:${details.email}`} arrow='none'>
            {details.email}
          </TextLink>
        ),
      });
    } else if (field === 'address' && details.address) {
      rows.push({ label: 'Adrese', value: <Text>{details.address}</Text> });
    } else if (field === 'serviceArea' && details.serviceArea) {
      rows.push({ label: 'Strādājam', value: <Text>{details.serviceArea}</Text> });
    } else if (field === 'hours' && details.hours) {
      rows.push({ label: 'Darba laiks', value: <Text>{details.hours}</Text> });
    } else if (field === 'social' && social.length > 0) {
      rows.push({
        label: 'Seko mums',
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
