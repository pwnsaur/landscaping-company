/**
 * Keeps src/i18n/content-translations.json in step with the published Contentful content.
 *
 *   npm run translations                       summary: texts, missing translations, unused ones
 *   npm run translations -- --missing          print untranslated texts as JSON, ready to fill in:
 *                                              { "<Latvian>": { "en": "", "ru": "" } }
 *   npm run translations -- --merge <file>     add the translations from a file in that shape
 *   npm run translations -- --prune            drop translations of text no longer in Contentful
 *
 * Keys are the exact Latvian text. Rich-text blocks with formatting keep their run markers
 * (`<t0>…</t0><t1>…</t1>`); a translation must keep the same markers in the same order.
 * Text without a stored translation is machine-translated by DeepL on the site.
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { createClient } from 'contentful';

import {
  projectSlots,
  runMarkers,
  serviceSlots,
  siteSettingsSlots,
  testimonialSlots,
  unitKey,
} from '../src/lib/translation/units.ts';

const FILE = new URL('../src/i18n/content-translations.json', import.meta.url);
const LOCALES = ['en', 'ru'];

const args = process.argv.slice(2);
const flag = (name) => args.includes(`--${name}`);

try {
  process.loadEnvFile('.env.local');
} catch {
  // Variables may come from the environment instead.
}

const { CONTENTFUL_SPACE_ID, CONTENTFUL_ACCESS_TOKEN } = process.env;
if (!CONTENTFUL_SPACE_ID || !CONTENTFUL_ACCESS_TOKEN) {
  console.error('Set CONTENTFUL_SPACE_ID and CONTENTFUL_ACCESS_TOKEN (e.g. in .env.local).');
  process.exit(1);
}

const client = createClient({
  space: CONTENTFUL_SPACE_ID,
  accessToken: CONTENTFUL_ACCESS_TOKEN,
  environment: 'master',
});

const entries = async (contentType, include = 0) =>
  (await client.getEntries({ content_type: contentType, include, limit: 1000 })).items;

// Same order as the site shows things, so the file reads entry by entry.
const sources = [
  [await entries('service'), serviceSlots],
  [await entries('project', 1), projectSlots],
  [await entries('testimonial'), testimonialSlots],
  [await entries('siteSettings'), siteSettingsSlots],
];

const units = [];
for (const [items, collect] of sources) {
  for (const item of items) {
    const slots = [];
    collect(item.fields, slots);
    units.push(...slots.map((slot) => unitKey(slot.source)));
  }
}
const used = [...new Set(units)];

const stored = JSON.parse(readFileSync(FILE, 'utf8'));
const isComplete = (key) => LOCALES.every((locale) => stored[key]?.[locale]?.trim());
const missing = used.filter((key) => !isComplete(key));
const unused = Object.keys(stored).filter((key) => !used.includes(key));

const save = (translations) => {
  const ordered = {};
  for (const key of [...used, ...Object.keys(translations)]) {
    if (translations[key] && !(key in ordered)) ordered[key] = translations[key];
  }
  writeFileSync(FILE, `${JSON.stringify(ordered, null, 2)}\n`);
};

if (flag('missing')) {
  const template = Object.fromEntries(
    missing.map((key) => [key, Object.fromEntries(LOCALES.map((l) => [l, stored[key]?.[l] ?? '']))])
  );
  console.log(JSON.stringify(template, null, 2));
  process.exit(0);
}

if (flag('merge')) {
  const path = args[args.indexOf('--merge') + 1];
  const incoming = JSON.parse(readFileSync(path, 'utf8'));
  const problems = [];
  let added = 0;

  for (const [key, translations] of Object.entries(incoming)) {
    for (const locale of LOCALES) {
      const text = translations?.[locale]?.trim();
      if (!text) continue;
      if (runMarkers(text).join() !== runMarkers(key).join()) {
        problems.push(`${locale}: run markers differ from the source in "${key.slice(0, 60)}…"`);
        continue;
      }
      stored[key] = { ...stored[key], [locale]: text };
      added += 1;
    }
  }

  save(stored);
  console.log(`Merged ${added} translations.`);
  if (problems.length) {
    console.error(`Skipped ${problems.length}:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  process.exit(0);
}

if (flag('prune')) {
  for (const key of unused) delete stored[key];
  save(stored);
  console.log(`Removed ${unused.length} unused translations.`);
  process.exit(0);
}

const characters = missing.reduce((total, key) => total + key.length, 0);
console.log(
  [
    `${used.length} texts in Contentful.`,
    missing.length
      ? `${missing.length} without an English and Russian translation (${characters} characters). Run with --missing to list them.`
      : 'All translated.',
    unused.length ? `${unused.length} stored translations are no longer used (--prune removes them).` : '',
  ]
    .filter(Boolean)
    .join('\n')
);
