/** @jest-environment node */
import {
  getRedirectUrl,
  getRewrittenUrl,
  unstable_getResponseFromNextConfig as respond,
} from 'next/experimental/testing/server';

import { localeRedirects, localeRewrites, missingFileRewrites } from '@/i18n/localeRules.mjs';

const nextConfig = {
  redirects: async () => localeRedirects,
  rewrites: async () => ({ beforeFiles: localeRewrites, afterFiles: [], fallback: [] }),
};

const SITE = 'https://brasika.lv';

const open = async (path: string, { chosen, rsc = false }: { chosen?: string; rsc?: boolean } = {}) => {
  const response = await respond({
    url: SITE + path,
    nextConfig,
    headers: rsc ? { rsc: '1' } : {},
    cookies: chosen ? { NEXT_LOCALE: chosen } : {},
  });
  const url = getRedirectUrl(response) ?? getRewrittenUrl(response);
  return url?.replace(SITE, '');
};

describe('language rules', () => {
  test.each([
    ['/', '/lv'],
    ['/projects', '/lv/projects'],
    ['/projects/enas-darzs-tukums', '/lv/projects/enas-darzs-tukums'],
    ['/english-garden', '/lv/english-garden'],
  ])('%s is the Latvian page', async (path, page) => {
    expect(await open(path)).toBe(page);
    expect(await open(path, { chosen: 'lv' })).toBe(page);
  });

  test.each(['/en', '/en/projects', '/ru/about', '/api/send-mail', '/icon.svg', '/_next/static/a.js'])(
    '%s is left alone',
    async (path) => {
      expect(await open(path)).toBeUndefined();
      expect(await open(path, { chosen: 'ru' })).toBeUndefined();
    }
  );

  test('a language chosen before is kept', async () => {
    expect(await open('/', { chosen: 'en' })).toBe('/en');
    expect(await open('/services/koku-kopsana', { chosen: 'ru' })).toBe('/ru/services/koku-kopsana');
  });

  test('but moving around the site always follows the link', async () => {
    expect(await open('/projects', { chosen: 'en', rsc: true })).toBe('/lv/projects');
  });

  test.each([
    ['/kontakti.html', undefined, '/lv/nowhere'],
    ['/old/index.php', undefined, '/lv/nowhere'],
    ['/kontakti.html', 'ru', '/ru/nowhere'],
    ['/en/contacts.html', 'ru', '/en/nowhere'],
    ['/lv/kontakti.html', 'en', '/lv/nowhere'],
    ['/_next/static/a.js', undefined, undefined],
    ['/api/a.json', undefined, undefined],
  ])('no file %s (chosen: %s) shows the 404 of a language', async (path, chosen, page) => {
    const response = await respond({
      url: SITE + path,
      nextConfig: { rewrites: async () => missingFileRewrites },
      cookies: chosen ? { NEXT_LOCALE: chosen } : {},
    });
    expect(getRewrittenUrl(response)?.replace(SITE, '').replace(/\?.*/, '')).toBe(page);
  });

  test('Latvian has one address', async () => {
    expect(await open('/lv')).toBe('/');
    expect(await open('/lv/projects')).toBe('/projects');
    // Asked for by name after choosing English: the plain address would lead back to English.
    expect(await open('/lv/projects', { chosen: 'en' })).toBeUndefined();
  });
});
