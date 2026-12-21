import type { Locale, TranslatedLocale } from '@/i18n/routing';
import type { SiteSettings } from '@/lib/siteSettings';
import { fromXml, toXml, translateTexts } from '@/lib/translation/deepl';
import type { TypeProject, TypeService, TypeTestimonial } from '@/types/contentfulTypes';

/**
 * Turns Latvian Contentful entries into English / Russian copies. Each entry is translated
 * as one DeepL batch (one cache entry), so editing one entry re-translates only that entry.
 * Latvian (`lv`) entries are returned as they are.
 */

type Slot = { source: string; apply: (translatedXml: string) => void };

type RichNode = { nodeType: string; value?: string; content?: RichNode[] };

type Fields = Record<string, unknown>;

/** Rich-text blocks that hold inline text: each becomes one translation unit. */
const INLINE_CONTAINER = /^(paragraph|heading-\d)$/;

/** `<t3>…</t3>`: one formatted run inside a block, so bold/links survive translation. */
const RUN = /<t(\d+)>([\s\S]*?)<\/t\1>/g;

const collectRuns = (node: RichNode, runs: RichNode[]) => {
  if (node.nodeType === 'text') {
    runs.push(node);
    return;
  }
  node.content?.forEach((child) => collectRuns(child, runs));
};

const documentSlots = (node: RichNode, slots: Slot[]) => {
  if (!INLINE_CONTAINER.test(node.nodeType)) {
    node.content?.forEach((child) => documentSlots(child, slots));
    return;
  }

  const runs: RichNode[] = [];
  collectRuns(node, runs);
  if (!runs.some((run) => run.value?.trim())) return;

  if (runs.length === 1) {
    const [run] = runs;
    slots.push({ source: toXml(run.value ?? ''), apply: (xml) => (run.value = fromXml(xml)) });
    return;
  }

  slots.push({
    source: runs.map((run, index) => `<t${index}>${toXml(run.value ?? '')}</t${index}>`).join(''),
    apply: (xml) => {
      const translated = new Map<number, string>();
      for (const match of xml.matchAll(RUN)) translated.set(Number(match[1]), fromXml(match[2]));

      if (translated.size === 0) {
        // DeepL dropped the run markers: keep the text, lose the formatting.
        runs.forEach((run, index) => (run.value = index === 0 ? fromXml(xml.replace(/<\/?t\d+>/g, '')) : ''));
        return;
      }

      runs.forEach((run, index) => (run.value = translated.get(index) ?? ''));
    },
  });
};

const textSlot = (slots: Slot[], fields: Fields | undefined, name: string) => {
  const value = fields?.[name];
  if (typeof value !== 'string' || !value.trim()) return;
  slots.push({ source: toXml(value), apply: (xml) => (fields![name] = fromXml(xml)) });
};

const richTextSlots = (slots: Slot[], fields: Fields, name: string) => {
  const value = fields[name];
  if (value && typeof value === 'object') documentSlots(value as RichNode, slots);
};

const resolvedFields = (value: unknown): Fields | undefined =>
  value && typeof value === 'object' && 'fields' in value ? ((value as { fields: Fields }).fields) : undefined;

const translateSlots = async (slots: Slot[], locale: TranslatedLocale) => {
  const results = await translateTexts(slots.map((slot) => slot.source), locale);
  slots.forEach((slot, index) => slot.apply(results[index]));
};

/** Translates a deep copy of `entry`, collecting fields with `collect`. */
const localize = async <T extends { fields: unknown }>(
  entry: T,
  locale: Locale,
  collect: (fields: Fields, slots: Slot[]) => void
): Promise<T> => {
  if (locale === 'lv') return entry;
  const copy = structuredClone(entry);
  const slots: Slot[] = [];
  collect(copy.fields as Fields, slots);
  await translateSlots(slots, locale);
  return copy;
};

export const localizeProject = (project: TypeProject, locale: Locale) =>
  localize(project, locale, (fields, slots) => {
    textSlot(slots, fields, 'title');
    textSlot(slots, fields, 'excerpt');
    richTextSlots(slots, fields, 'content');
    // Linked services show up as links on the project page.
    for (const service of (fields.services as unknown[] | undefined) ?? []) {
      textSlot(slots, resolvedFields(service), 'title');
    }
    // Asset descriptions are used as alt text.
    for (const asset of [fields.coverImage, ...((fields.images as unknown[] | undefined) ?? [])]) {
      textSlot(slots, resolvedFields(asset), 'description');
    }
  });

export const localizeService = (service: TypeService, locale: Locale) =>
  localize(service, locale, (fields, slots) => {
    textSlot(slots, fields, 'title');
    textSlot(slots, fields, 'excerpt');
    richTextSlots(slots, fields, 'description');
  });

export const localizeTestimonial = (testimonial: TypeTestimonial, locale: Locale) =>
  localize(testimonial, locale, (fields, slots) => {
    textSlot(slots, fields, 'quote');
    textSlot(slots, fields, 'context');
  });

/** Contact details: only the descriptive lines are translated, not the address or links. */
export const localizeSiteSettings = async (
  settings: SiteSettings,
  locale: Locale
): Promise<SiteSettings> => {
  if (locale === 'lv') return settings;
  const copy = { ...settings };
  const slots: Slot[] = [];
  textSlot(slots, copy as Fields, 'serviceArea');
  textSlot(slots, copy as Fields, 'hours');
  await translateSlots(slots, locale);
  return copy;
};
