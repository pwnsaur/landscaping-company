import type { TranslatedLocale } from '@/i18n/routing';

/**
 * Manual fixes for machine-translated Contentful text. When DeepL gets something wrong,
 * pin the right translation here instead of fighting the machine.
 *
 * Key: the exact Latvian source, a whole field (title, excerpt, quote…) or one
 * rich-text paragraph, heading or list item. Value: the translation per locale.
 *
 * @example
 * 'Ģimenes dārzs Ādažos': { en: 'A family garden in Ādaži', ru: 'Семейный сад в Адажи' },
 */
export const CONTENT_OVERRIDES: Record<string, Partial<Record<TranslatedLocale, string>>> = {};
