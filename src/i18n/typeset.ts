const NBSP = '\u00a0';

/**
 * Small typographic fixes for running text in every language: a dash between words is a short one
 * and never starts a line, and Russian one-letter words (в, и, с…) stay with the word they belong
 * to. Ranges (8:00–17:00) have no spaces around their dash and stay as they are.
 */
export const typeset = (text: string) =>
  text
    .replace(/ [—–-] /g, `${NBSP}- `)
    .replace(/(?<=^|[\s(«„])([вкосуиая]) (?=\S)/gi, `$1${NBSP}`);

/** Text stays text; one with placeholders is compiled to nested arrays during the build. */
type Message = unknown;

/** The same for a whole message catalogue. */
export const typesetMessages = <T extends Message>(messages: T): T => {
  if (typeof messages === 'string') return typeset(messages) as T;
  if (Array.isArray(messages)) return messages.map(typesetMessages) as T;
  if (!messages || typeof messages !== 'object') return messages;
  return Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [key, typesetMessages(value)])
  ) as T;
};
