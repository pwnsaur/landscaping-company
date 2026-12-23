'use client';

import { useSiteSettings } from '@/components/SiteSettingsProvider';
import { Icon, TextLink } from '@/design-system';
import { phoneHref } from '@/lib/siteSettings';

/** The phone number beside a contact button, for those who would rather talk. */
const CallUs = () => {
  const { phone } = useSiteSettings();
  if (!phone) return null;

  return (
    <TextLink href={phoneHref(phone)} arrow='none'>
      <Icon name='phone' />
      {phone}
    </TextLink>
  );
};

export default CallUs;
