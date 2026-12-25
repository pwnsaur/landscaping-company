/**
 * Which Contentful text is translated, split into units: a whole plain field (title,
 * excerpt, quote…) or one rich-text paragraph, heading or list item.
 *
 * Shared by the site (`localizeContent.ts`) and `npm run translations`, which runs this
 * file directly in Node, so it must stay free of runtime imports and non-erasable TS.
 *
 * A unit travels as XML (`toXml`): `<keep>` protects the brand name from translation and
 * `<t0>…</t0><t1>…</t1>` mark the formatted runs of a rich-text block (bold, links), so
 * the formatting survives. Stored translations use the plain form (`unitKey`), where only
 * the run markers remain.
 */

export type Slot = { source: string; apply: (translatedXml: string) => void };

export type Fields = Record<string, unknown>;

type RichNode = { nodeType: string; value?: string; content?: RichNode[] };

const BRAND = /\bBrasika\b/g;

/** Plain text → XML: escapes markup characters and protects the brand name. */
export const toXml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(BRAND, '<keep>Brasika</keep>');

/** XML → plain text. Run markers (`<t0>`) are left in place. */
export const fromXml = (xml: string) =>
  xml
    .replace(/<\/?keep>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');

const RUN_MARKER = /(<\/?t\d+>)/;

/** Key of a unit in `content-translations.json`: its plain Latvian text. */
export const unitKey = (xml: string) => fromXml(xml);

/** A stored (plain) translation → XML unit, keeping its run markers. */
export const unitXml = (text: string) =>
  text
    .split(RUN_MARKER)
    .map((part, index) => (index % 2 === 1 ? part : toXml(part)))
    .join('');

/** Run markers of a unit, in order (`<t0>`, `</t0>`…), to check a translation kept them. */
export const runMarkers = (text: string) => text.match(/<\/?t\d+>/g) ?? [];

/** Rich-text blocks that hold inline text: each becomes one unit. */
const INLINE_CONTAINER = /^(paragraph|heading-\d)$/;

/** `<t3>…</t3>`: one formatted run inside a block. */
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

  const [run] = runs;
  if (run && runs.length === 1) {
    slots.push({ source: toXml(run.value ?? ''), apply: (xml) => (run.value = fromXml(xml)) });
    return;
  }

  slots.push({
    source: runs.map((run, index) => `<t${index}>${toXml(run.value ?? '')}</t${index}>`).join(''),
    apply: (xml) => {
      const translated = new Map<number, string>();
      for (const match of xml.matchAll(RUN)) translated.set(Number(match[1]), fromXml(match[2] ?? ''));

      if (translated.size === 0) {
        // The translation lost the run markers: keep the text, lose the formatting.
        runs.forEach(
          (run, index) => (run.value = index === 0 ? fromXml(xml.replace(/<\/?t\d+>/g, '')) : '')
        );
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

/** Fields of a resolved link (linked entry or asset); undefined for unresolved links. */
const resolvedFields = (value: unknown): Fields | undefined =>
  value && typeof value === 'object' && 'fields' in value
    ? (value as { fields: Fields }).fields
    : undefined;

export const projectSlots = (fields: Fields, slots: Slot[]) => {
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
};

export const serviceSlots = (fields: Fields, slots: Slot[]) => {
  textSlot(slots, fields, 'title');
  textSlot(slots, fields, 'excerpt');
  richTextSlots(slots, fields, 'description');
};

export const testimonialSlots = (fields: Fields, slots: Slot[]) => {
  textSlot(slots, fields, 'quote');
  // Names stay as they are, but "Ilze un Mārtiņš" needs its "and" (and Cyrillic in Russian).
  textSlot(slots, fields, 'author');
  textSlot(slots, fields, 'context');
};

/** Contact details: only the descriptive lines, not the address, phone or links. */
export const siteSettingsSlots = (fields: Fields, slots: Slot[]) => {
  textSlot(slots, fields, 'serviceArea');
  textSlot(slots, fields, 'hours');
};
