import { unstable_cache } from 'next/cache';

import STORED from '@/i18n/content-translations.json';
import type { TranslatedLocale } from '@/i18n/routing';
import { readEnv } from '@/lib/env';
import { unitKey, unitXml } from '@/lib/translation/units';

/**
 * Translations of Contentful text (Latvian → English / Russian), in order of preference:
 *
 * 1. `src/i18n/content-translations.json`: reviewed translations kept in the repo, keyed by
 *    the Latvian text (`npm run translations` lists what is missing). Edit one there to fix it.
 * 2. DeepL, for text that isn't stored yet (new or edited content). Results are cached in the
 *    Next.js data cache, keyed by the source texts, so the same page never pays twice; on Vercel the
 *    cache survives deploys (`revalidate: false`, tag `translations`).
 * 3. The Latvian source, when DeepL isn't configured or fails. Nothing is cached then, so the
 *    next render tries again.
 *
 * Inputs and outputs are XML units (see `units.ts`).
 */

const STORED_TRANSLATIONS = STORED as Record<string, Partial<Record<TranslatedLocale, string>>>;

const TARGET_LANG: Record<TranslatedLocale, string> = { en: 'EN-GB', ru: 'RU' };
const MAX_TEXTS_PER_REQUEST = 50;
const CONTEXT =
  'Website of Brasika, a Latvian landscaping company: garden design, hard landscaping, planting, lawns and garden maintenance.';

type DeepLResponse = { translations: { text: string }[] };

const endpoint = (key: string) =>
  key.endsWith(':fx')
    ? 'https://api-free.deepl.com/v2/translate'
    : 'https://api.deepl.com/v2/translate';

const requestTranslations = async (texts: string[], locale: TranslatedLocale) => {
  const key = readEnv('DEEPL_API_KEY');
  if (!key) throw new Error('DEEPL_API_KEY is not set');

  const results: string[] = [];

  for (let start = 0; start < texts.length; start += MAX_TEXTS_PER_REQUEST) {
    const response = await fetch(endpoint(key), {
      method: 'POST',
      headers: {
        Authorization: `DeepL-Auth-Key ${key}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        text: texts.slice(start, start + MAX_TEXTS_PER_REQUEST),
        source_lang: 'LV',
        target_lang: TARGET_LANG[locale],
        tag_handling: 'xml',
        ignore_tags: ['keep'],
        formality: 'prefer_more',
        context: CONTEXT,
      }),
    });

    if (!response.ok) {
      throw new Error(`DeepL responded ${response.status}: ${await response.text()}`);
    }

    const data = (await response.json()) as DeepLResponse;
    results.push(...data.translations.map((translation) => translation.text));
  }

  return results;
};

const cachedTranslations = unstable_cache(requestTranslations, ['deepl-v1'], {
  revalidate: false,
  tags: ['translations'],
});

/** Concurrent renders on one server share an in-flight request instead of paying twice. */
const inFlight = new Map<string, Promise<string[]>>();

let warned = false;
const warnOnce = (message: string, error?: unknown) => {
  if (warned) return;
  warned = true;
  console.warn(
    `[translation] ${message} Showing Latvian text instead; run \`npm run translations\` to list it.`,
    error ?? ''
  );
};

/**
 * Translates XML units. Returns one result per input, in order; units nobody could
 * translate come back unchanged (Latvian).
 */
export const translateTexts = async (
  texts: string[],
  locale: TranslatedLocale
): Promise<string[]> => {
  if (texts.length === 0) return [];

  const stored = texts.map((text) => {
    const translation = STORED_TRANSLATIONS[unitKey(text)]?.[locale];
    return translation ? unitXml(translation) : undefined;
  });
  const missing = [...new Set(texts.filter((_, index) => stored[index] === undefined))];
  const withStored = (fallback: (text: string) => string) =>
    texts.map((text, index) => stored[index] ?? fallback(text));

  if (missing.length === 0) return stored as string[];

  if (!readEnv('DEEPL_API_KEY')) {
    warnOnce('Some Contentful text has no stored translation and DEEPL_API_KEY is not set.');
    return withStored((text) => text);
  }

  const flightKey = `${locale}\u0000${missing.join('\u0000')}`;
  let request = inFlight.get(flightKey);
  if (!request) {
    request = cachedTranslations(missing, locale).finally(() => inFlight.delete(flightKey));
    inFlight.set(flightKey, request);
  }

  try {
    const translated = await request;
    const bySource = new Map(missing.map((text, index) => [text, translated[index]]));
    return withStored((text) => bySource.get(text) ?? text);
  } catch (error) {
    warnOnce('DeepL request failed.', error);
    return withStored((text) => text);
  }
};
