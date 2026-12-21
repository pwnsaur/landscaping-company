import { unstable_cache } from 'next/cache';

import { CONTENT_OVERRIDES } from '@/i18n/content-overrides';
import type { TranslatedLocale } from '@/i18n/routing';

/**
 * Machine translation of Contentful text (Latvian → English / Russian) with DeepL.
 *
 * - Results are cached in the Next.js data cache, keyed by the exact source texts, so a
 *   text is translated once and again only when it changes. On Vercel the cache survives
 *   deploys (`revalidate: false`, tag `translations`).
 * - Inputs are XML (see `toXml`): `<keep>` protects the brand name, `<t0>`… mark rich-text
 *   runs so formatting survives. Callers pass XML and get XML back.
 * - Without `DEEPL_API_KEY`, or when DeepL fails, the Latvian source is returned and nothing
 *   is cached, so the next request tries again.
 * - `src/i18n/content-overrides.ts` pins manual fixes for individual texts.
 */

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
  const key = process.env.DEEPL_API_KEY;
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
  console.warn(`[translation] ${message} Showing Latvian content instead.`, error ?? '');
};

/**
 * Translates XML-escaped Latvian texts. Returns one result per input, in order;
 * on any failure the inputs come back unchanged.
 */
export const translateTexts = async (
  texts: string[],
  locale: TranslatedLocale
): Promise<string[]> => {
  if (texts.length === 0) return [];

  const pinned = texts.map((text) => CONTENT_OVERRIDES[fromXml(text)]?.[locale]);
  const missing = [...new Set(texts.filter((text, index) => pinned[index] === undefined))];

  if (missing.length === 0) return pinned.map((text) => toXml(text!));

  if (!process.env.DEEPL_API_KEY) {
    warnOnce('DEEPL_API_KEY is not set.');
    return texts.map((text, index) => (pinned[index] !== undefined ? toXml(pinned[index]!) : text));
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
    return texts.map((text, index) =>
      pinned[index] !== undefined ? toXml(pinned[index]!) : (bySource.get(text) ?? text)
    );
  } catch (error) {
    warnOnce('DeepL request failed.', error);
    return texts.map((text, index) => (pinned[index] !== undefined ? toXml(pinned[index]!) : text));
  }
};

const BRAND = /\bBrasika\b/g;

/** Plain text → DeepL XML input: escapes markup characters and protects the brand name. */
export const toXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(BRAND, '<keep>Brasika</keep>');

/** DeepL XML output → plain text. */
export const fromXml = (xml: string) =>
  xml
    .replace(/<\/?keep>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
