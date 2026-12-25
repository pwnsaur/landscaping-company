/**
 * What the review's scripts share: where the site is, where results go, and which pages exist.
 *
 *   REVIEW_URL   the review's own server (default http://localhost:4055)
 *   REVIEW_OUT   a scratch folder outside the repo for tables and pictures (required)
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const BASE = (process.env.REVIEW_URL ?? 'http://localhost:4055').replace(/\/$/, '');

export const LOCALES = ['lv', 'en', 'ru'];

export const out = (...parts) => {
  if (!process.env.REVIEW_OUT) throw new Error('Set REVIEW_OUT to a scratch folder outside the repo.');
  const file = path.join(process.env.REVIEW_OUT, ...parts);
  mkdirSync(path.dirname(file), { recursive: true });
  return file;
};

export const save = (name, data) => {
  const file = out(name);
  writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2));
  return file;
};

/** `/en/projects` → `en`. Latvian has no prefix. */
export const localeOf = (pathname) =>
  LOCALES.find((locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)) ?? 'lv';

/** The path without its language: `/en/projects` → `/projects`. */
export const plain = (pathname) => {
  const locale = localeOf(pathname);
  if (locale === 'lv') return pathname;
  return pathname.slice(locale.length + 1) || '/';
};

export const localized = (locale, pathname) =>
  locale === 'lv' ? pathname : pathname === '/' ? `/${locale}` : `/${locale}${pathname}`;

/** Every address in the sitemap, as paths on the review's server, whatever origin the sitemap names. */
export const sitemapPaths = async () => {
  const xml = await (await fetch(`${BASE}/sitemap.xml`)).text();
  return [...new Set([...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, loc]) => new URL(loc).pathname))];
};

/** One of each kind of page, without the language. The first project and service of the sitemap stand for the rest. */
export const kinds = async () => {
  const paths = (await sitemapPaths()).filter((pathname) => localeOf(pathname) === 'lv');
  const first = (prefix) => paths.find((pathname) => pathname.startsWith(prefix));
  return [
    { kind: 'home', path: '/' },
    { kind: 'services', path: '/services' },
    { kind: 'service', path: first('/services/') },
    { kind: 'projects', path: '/projects' },
    { kind: 'project', path: first('/projects/') },
    { kind: 'about', path: '/about' },
    { kind: 'contacts', path: '/contacts' },
    { kind: 'missing', path: '/this-page-does-not-exist' },
  ].filter(({ path: pathname }) => pathname);
};
