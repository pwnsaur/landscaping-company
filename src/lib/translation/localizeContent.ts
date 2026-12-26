import type { Locale } from '@/i18n/routing';
import { typeset } from '@/i18n/typeset';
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
import type { ListedProject, TypeService, TypeTestimonial } from '@/types/contentfulTypes';

/**
 * Turns Latvian Contentful entries into copies for a language, with typographic fixes
 * (`typeset.ts`). Which fields are translated is defined in `units.ts`; where translations
 * come from, in `deepl.ts`. Latvian (`lv`) copies keep the editor's text.
 */

const fillSlots = async (slots: Slot[], locale: Locale) => {
  const sources = slots.map((slot) => slot.source);
  const results = locale === 'lv' ? sources : await translateTexts(sources, locale);
  slots.forEach((slot, index) => slot.apply(typeset(results[index] ?? slot.source)));
};

/** Fills in a deep copy of `entry`, collecting fields with `collect`. */
const localize = async <T extends { fields: unknown }>(
  entry: T,
  locale: Locale,
  collect: (fields: Fields, slots: Slot[]) => void
): Promise<T> => {
  const copy = structuredClone(entry);
  const slots: Slot[] = [];
  collect(copy.fields as Fields, slots);
  await fillSlots(slots, locale);
  return copy;
};

export const localizeProject = <T extends ListedProject>(project: T, locale: Locale) =>
  localize(project, locale, projectSlots);

export const localizeService = (service: TypeService, locale: Locale) =>
  localize(service, locale, serviceSlots);

export const localizeTestimonial = (testimonial: TypeTestimonial, locale: Locale) =>
  localize(testimonial, locale, testimonialSlots);

export const localizeSiteSettings = async (
  settings: SiteSettings,
  locale: Locale
): Promise<SiteSettings> => {
  const copy = { ...settings };
  const slots: Slot[] = [];
  siteSettingsSlots(copy as Fields, slots);
  await fillSlots(slots, locale);
  return copy;
};
