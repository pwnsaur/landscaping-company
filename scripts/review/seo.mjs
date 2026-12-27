/**
 * What a search engine and a link preview get from every page of the sitemap, in one table, and
 * what looks wrong in it: missing or repeated titles and descriptions, lengths, canonical addresses,
 * hreflang that doesn't point back, structured data that doesn't parse, headings.
 *
 *   REVIEW_OUT=/tmp/review node scripts/review/seo.mjs
 */
import { BASE, LOCALES, localeOf, localized, plain, save, sitemapPaths } from './pages.mjs';

const attr = (tag, name) => tag.match(new RegExp(`${name}="([^"]*)"`))?.[1];
const decode = (text = '') =>
  // `&amp;` last: what it leaves behind may look like another one.
  text.replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

const read = async (pathname) => {
  const response = await fetch(BASE + pathname, { redirect: 'manual' });
  const html = await response.text();
  const metas = [...html.matchAll(/<meta\b[^>]*>/g)].map(([tag]) => tag);
  const meta = (key) => decode(attr(metas.find((tag) => attr(tag, 'name') === key || attr(tag, 'property') === key) ?? '', 'content'));
  const links = [...html.matchAll(/<link\b[^>]*>/g)].map(([tag]) => tag);
  const jsonLd = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) => {
    try {
      return JSON.parse(json);
    } catch (error) {
      return { broken: error.message };
    }
  });

  return {
    path: pathname,
    status: response.status,
    lang: html.match(/<html[^>]*\blang="([^"]*)"/)?.[1],
    title: decode(html.match(/<title>([^<]*)<\/title>/)?.[1]),
    description: meta('description'),
    robots: meta('robots'),
    canonical: attr(links.find((tag) => attr(tag, 'rel') === 'canonical') ?? '', 'href'),
    hreflang: Object.fromEntries(
      links.filter((tag) => attr(tag, 'rel') === 'alternate' && attr(tag, 'hrefLang')).map((tag) => [attr(tag, 'hrefLang'), attr(tag, 'href')])
    ),
    og: Object.fromEntries(['og:title', 'og:description', 'og:url', 'og:image', 'og:image:alt', 'og:locale', 'og:type', 'og:site_name'].map((key) => [key, meta(key)])),
    twitter: Object.fromEntries(['twitter:card', 'twitter:title', 'twitter:image'].map((key) => [key, meta(key)])),
    h1: [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map(([, inner]) => decode(inner.replace(/<[^>]+>/g, '')).trim()),
    headings: [...html.matchAll(/<h([1-6])\b/g)].map(([, level]) => +level),
    jsonLd,
    bytes: html.length,
  };
};

const paths = await sitemapPaths();
const pages = [];
for (const pathname of paths) pages.push(await read(pathname));

const problems = [];
const note = (page, what) => problems.push(`${page.path}: ${what}`);
const pathOf = (url) => (url ? new URL(url, BASE).pathname : undefined);

for (const page of pages) {
  const locale = localeOf(page.path);
  if (page.status !== 200) note(page, `status ${page.status}`);
  if (page.lang !== locale) note(page, `lang="${page.lang}" on a ${locale} page`);
  if (!page.title) note(page, 'no title');
  else if (page.title.length > 65) note(page, `title of ${page.title.length} characters`);
  if (!page.description) note(page, 'no description');
  else if (page.description.length > 165 || page.description.length < 70) note(page, `description of ${page.description.length} characters`);
  if (pathOf(page.canonical) !== page.path) note(page, `canonical is ${page.canonical}`);
  for (const other of LOCALES) {
    if (pathOf(page.hreflang[other]) !== localized(other, plain(page.path))) note(page, `hreflang ${other} is ${page.hreflang[other]}`);
  }
  if (pathOf(page.hreflang['x-default']) !== plain(page.path)) note(page, `x-default is ${page.hreflang['x-default']}`);
  if (page.h1.length !== 1) note(page, `${page.h1.length} h1`);
  page.headings.reduce((before, level) => {
    if (level > before + 1) note(page, `heading level jumps from h${before} to h${level}`);
    return level;
  }, 0);
  for (const key of ['og:title', 'og:description', 'og:url', 'og:image', 'og:locale']) if (!page.og[key]) note(page, `no ${key}`);
  if (pathOf(page.og['og:url']) !== page.path) note(page, `og:url is ${page.og['og:url']}`);
  if (page.jsonLd.flat().some((item) => item.broken)) note(page, 'structured data does not parse');
}

for (const key of ['title', 'description']) {
  const seen = new Map();
  for (const page of pages) seen.set(page[key], [...(seen.get(page[key]) ?? []), page.path]);
  for (const [value, where] of seen) if (value && where.length > 1) problems.push(`same ${key} on ${where.join(', ')}: "${value}"`);
}

save('seo.json', pages);
console.log(`${pages.length} pages read from ${BASE}`);
console.table(pages.filter((page) => !/\/(projects|services)\/./.test(page.path) || localeOf(page.path) === 'lv').map(({ path, title, description }) => ({ path, title: title?.length, description: description?.length, text: title })));
console.log(problems.length ? `\n${problems.length} to look at:\n${problems.join('\n')}` : '\nNothing stands out.');
