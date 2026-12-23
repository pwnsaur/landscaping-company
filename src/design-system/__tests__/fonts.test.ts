import { existsSync } from 'fs';
import { join } from 'path';

import { fontFaces, fontFilesFor } from '@/design-system/fonts';
import translations from '@/i18n/content-translations.json';
import en from '@/i18n/messages/en.json';
import lv from '@/i18n/messages/lv.json';
import ru from '@/i18n/messages/ru.json';

const faces = [...fontFaces.matchAll(/url\((.+?)\).*?unicode-range:([^}]+)}/g)].map(([, file = '', range = '']) => ({
  file,
  holds: (character: string) => {
    const code = character.codePointAt(0) ?? 0;
    return range.split(',').some((part) => {
      const [from = 0, to = from] = part.replace('U+', '').split('-').map((hex) => Number.parseInt(hex, 16));
      return code >= from && code <= to;
    });
  },
}));

const charactersIn = (texts: unknown) => new Set(JSON.stringify(texts).replaceAll('\\n', ''));

describe('fonts', () => {
  test('every file is there', () => {
    expect(faces).toHaveLength(12);
    for (const { file } of faces) expect(existsSync(join(process.cwd(), 'public', file))).toBe(true);
  });

  // A missing letter still shows, but the page has to fetch a file three times as large for it.
  test.each([
    ['lv', lv],
    ['en', en],
    ['ru', ru],
  ])('the files loaded with a page have every letter of the texts (%s)', (locale, messages) => {
    const loaded = faces.filter(({ file }) => fontFilesFor(locale).includes(file));
    expect(loaded).toHaveLength(4);
    const missing = [...charactersIn(messages)].filter(
      (character) => !loaded.some(({ holds }) => holds(character))
    );
    expect(missing).toEqual([]);
  });

  test('the small files have every letter of the texts from Contentful', () => {
    const small = faces.filter(({ file }) => !file.includes('-full'));
    const missing = [...charactersIn(translations)].filter(
      (character) => !small.some(({ holds }) => holds(character))
    );
    expect(missing).toEqual([]);
  });
});
