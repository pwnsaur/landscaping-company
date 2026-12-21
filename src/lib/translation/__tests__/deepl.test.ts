/** @jest-environment node */
import { translateTexts } from '@/lib/translation/deepl';
import { toXml } from '@/lib/translation/units';

// Aliases aren't resolved inside jest.mock (SWC rewrites only imports), so use relative paths.
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn }));
jest.mock('../../../i18n/content-translations.json', () => ({
  'Dārza kopšana': { en: 'Garden maintenance', ru: 'Уход за садом' },
  'Brasika rūpējas': { en: 'Brasika cares' },
}));

const fetchMock = jest.fn();

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  delete process.env.DEEPL_API_KEY;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

const deepLReplies = (...texts: string[]) =>
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({ translations: texts.map((text) => ({ text })) }),
  });

describe('translateTexts', () => {
  test('uses stored translations without calling DeepL', async () => {
    process.env.DEEPL_API_KEY = 'test:fx';
    const result = await translateTexts([toXml('Dārza kopšana'), toXml('Brasika rūpējas')], 'en');

    expect(result).toEqual(['Garden maintenance', '<keep>Brasika</keep> cares']);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test('sends only texts without a stored translation to DeepL', async () => {
    process.env.DEEPL_API_KEY = 'test:fx';
    deepLReplies('Новый текст');

    const result = await translateTexts([toXml('Dārza kopšana'), toXml('Jauns teksts')], 'ru');

    expect(result).toEqual(['Уход за садом', 'Новый текст']);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).text).toEqual(['Jauns teksts']);
    expect(fetchMock.mock.calls[0][0]).toBe('https://api-free.deepl.com/v2/translate');
  });

  test('falls back to Latvian when DeepL is not configured', async () => {
    const result = await translateTexts([toXml('Dārza kopšana'), toXml('Jauns teksts')], 'en');
    expect(result).toEqual(['Garden maintenance', 'Jauns teksts']);
  });

  test('falls back to Latvian when DeepL fails', async () => {
    process.env.DEEPL_API_KEY = 'test:fx';
    fetchMock.mockResolvedValue({ ok: false, status: 456, text: async () => 'Quota exceeded' });

    const result = await translateTexts([toXml('Cits teksts')], 'en');
    expect(result).toEqual(['Cits teksts']);
  });
});
