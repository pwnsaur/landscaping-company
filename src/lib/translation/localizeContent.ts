import type { Locale, TranslatedLocale } from '@/i18n/routing';
import type { SiteSettings } from '@/lib/siteSettings';
import { translateTexts } from '@/lib/translation/deepl';
import {
  type Fields,
  projectSlots,
  serviceSlots,
  siteSettingsSlots,
  type Slot,
  testimonialSlots,
} from '@/lib/translation/units';
import type { TypeProject, TypeService, TypeTestimonial } from '@/types/contentfulTypes';

/**
 * Turns Latvian Contentful entries into English / Russian copies. Which fields are
 * translated is defined in `units.ts`; where translations come from, in `deepl.ts`.
 * Latvian (`lv`) entries are returned as they are.
 */

const translateSlots = async (slots: Slot[], locale: TranslatedLocale) => {
  const results = await translateTexts(slots.map((slot) => slot.source), locale);
  slots.forEach((slot, index) => slot.apply(results[index]));
};

/** Translates a deep copy of `entry`, collecting fields with `collect`. */
const localize = async <T extends { fields: unknown }>(
  entry: T,
  locale: Locale,
  collect: (fields: Fields, slots: Slot[]) => void
): Promise<T> => {
  if (locale === 'lv') return entry;
  const copy = structuredClone(entry);
  const slots: Slot[] = [];
  collect(copy.fields as Fields, slots);
  await translateSlots(slots, locale);
  return copy;
};

export const localizeProject = (project: TypeProject, locale: Locale) =>
  localize(project, locale, projectSlots);

export const localizeService = (service: TypeService, locale: Locale) =>
  localize(service, locale, serviceSlots);

export const localizeTestimonial = (testimonial: TypeTestimonial, locale: Locale) =>
  localize(testimonial, locale, testimonialSlots);

export const localizeSiteSettings = async (
  settings: SiteSettings,
  locale: Locale
): Promise<SiteSettings> => {
  if (locale === 'lv') return settings;
  const copy = { ...settings };
  const slots: Slot[] = [];
  siteSettingsSlots(copy as Fields, slots);
  await translateSlots(slots, locale);
  return copy;
};
