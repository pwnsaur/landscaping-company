import type messages from '@/i18n/messages/lv.json';
import type { routing } from '@/i18n/routing';

/**
 * Typed translations: `t('home.heroTitle')` is checked against the Latvian catalogue,
 * and `useLocale()` returns 'lv' | 'en' | 'ru'.
 */
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
