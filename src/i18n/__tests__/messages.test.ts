import content from '@/i18n/content-translations.json';
import en from '@/i18n/messages/en.json';
import lv from '@/i18n/messages/lv.json';
import ru from '@/i18n/messages/ru.json';

type Messages = { [key: string]: string | Messages };

const flatten = (messages: Messages, prefix = ''): Record<string, string> =>
  Object.entries(messages).reduce<Record<string, string>>((all, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string' ? { ...all, [path]: value } : { ...all, ...flatten(value, path) };
  }, {});

/** Argument names (`{min}`, `{count, plural, …}`) and rich-text tags (`<privacy>`) in a message. */
const placeholders = (message: string) =>
  [...new Set([...message.matchAll(/\{\s*(\w+)\s*[,}]|<(\w+)>/g)].map((match) => match[1] ?? match[2]))].sort();

const source = flatten(lv);

/** Long dashes read as machine-written. Say it in two sentences, or with a comma or a colon; ranges (8:00–17:00) may keep theirs. */
test('no text has a long dash between words', () => {
  const texts = [lv, en, ru, content].flatMap((messages) => Object.values(flatten(messages)));
  expect(texts.filter((text) => /—|\s–|–\s/.test(text))).toEqual([]);
});

describe.each([
  ['en', flatten(en)],
  ['ru', flatten(ru)],
])('%s messages', (_, translated) => {
  test('have exactly the Latvian keys', () => {
    expect(Object.keys(translated).sort()).toEqual(Object.keys(source).sort());
  });

  test('use the same placeholders as Latvian', () => {
    for (const [key, message] of Object.entries(source)) {
      expect([key, placeholders(translated[key] ?? '')]).toEqual([key, placeholders(message)]);
    }
  });
});
