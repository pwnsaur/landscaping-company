import { isLaunched, languageAlternates } from '@/lib/site';

jest.mock('next-intl/server', () => ({ getTranslations: jest.fn() }));

describe('isLaunched', () => {
  test.each([
    ['http://localhost:4000', false],
    ['https://landscaping-company-site.vercel.app', false],
    ['https://brasika.lv', true],
    ['https://www.brasika.lv', true],
  ])('%s → %s', (url, expected) => {
    expect(isLaunched(url)).toBe(expected);
  });
});

test('languageAlternates lists every language plus the default', () => {
  expect(languageAlternates('/projects')).toEqual({
    lv: '/projects',
    en: '/en/projects',
    ru: '/ru/projects',
    'x-default': '/projects',
  });
});
