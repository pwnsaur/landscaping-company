import lv from '@/i18n/messages/lv.json';

import { categorySlug } from './projects';

/** Message keys under `categories`: the category's URL slug, e.g. `segumi-un-celini`. */
export type CategoryKey = keyof typeof lv.categories;

const KEYS = new Set<string>(Object.keys(lv.categories));

/**
 * Display name of a Contentful project category in the current language. Categories
 * are Latvian values from a fixed list; a value with no message falls back to itself.
 */
export const localizeCategory = (t: (key: CategoryKey) => string, category: string) => {
  const slug = categorySlug(category);
  return KEYS.has(slug) ? t(slug as CategoryKey) : category;
};
