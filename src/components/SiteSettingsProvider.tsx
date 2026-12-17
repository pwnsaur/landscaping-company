'use client';

import { createContext, useContext, type ReactNode } from 'react';

import { EMPTY_SITE_SETTINGS, type SiteSettings } from '@/lib/siteSettings';

const SiteSettingsContext = createContext<SiteSettings>(EMPTY_SITE_SETTINGS);

/** Makes the Contentful "Site Settings" (contact details) available to client components. */
export const SiteSettingsProvider = ({
  value,
  children,
}: {
  value: SiteSettings;
  children: ReactNode;
}) => <SiteSettingsContext value={value}>{children}</SiteSettingsContext>;

export const useSiteSettings = () => useContext(SiteSettingsContext);
