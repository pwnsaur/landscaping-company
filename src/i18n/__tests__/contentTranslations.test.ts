import stored from '@/i18n/content-translations.json';
import { runMarkers } from '@/lib/translation/units';

const entries = Object.entries(stored as Record<string, Record<string, string>>);

describe('content-translations.json', () => {
  test('every text has an English and a Russian translation', () => {
    for (const [source, translations] of entries) {
      expect([source, translations.en?.trim() && translations.ru?.trim() ? 'ok' : 'missing']).toEqual([
        source,
        'ok',
      ]);
    }
  });

  test('translations keep the formatting markers of the source', () => {
    for (const [source, translations] of entries) {
      for (const text of [translations.en, translations.ru]) {
        expect([source, runMarkers(text ?? '')]).toEqual([source, runMarkers(source)]);
      }
    }
  });
});
