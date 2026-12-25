import { typeset, typesetMessages } from '@/i18n/typeset';

describe('typeset', () => {
  test.each(['-', '–', '—'])('makes "%s" between words short and ties it to the word before', (dash) => {
    expect(typeset(`zāliens ${dash} blīvs un zaļš`)).toBe('zāliens\u00a0- blīvs un zaļš');
  });

  test('keeps Russian one-letter words with the next word', () => {
    expect(typeset('В саду и у дома')).toBe('В\u00a0саду и\u00a0у\u00a0дома');
  });

  test('leaves ranges, longer words and Latin letters alone', () => {
    const text = 'P.–Pk. 8:00–17:00, 3D-plāns, a garden, сад на горе';
    expect(typeset(text)).toBe(text);
  });
});

test('typesetMessages covers nested messages and keeps placeholders', () => {
  expect(typesetMessages({ a: { b: '{title} - foto {index}' }, c: 'x' })).toEqual({
    a: { b: '{title}\u00a0- foto {index}' },
    c: 'x',
  });
});
