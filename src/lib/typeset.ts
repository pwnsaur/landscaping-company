const NBSP = '\u00a0';

/**
 * Small typographic fixes for running text in every language: a dash never starts a line, and
 * Russian one-letter words (в, и, с…) stay with the word they belong to.
 */
export const typeset = (text: string) =>
  text
    .replace(/ — /g, `${NBSP}— `)
    .replace(/(?<=^|[\s(«„])([вкосуиая]) (?=\S)/gi, `$1${NBSP}`);

type Messages = { [key: string]: string | Messages };

/** The same for a whole message catalogue. */
export const typesetMessages = <T extends Messages>(messages: T): T =>
  Object.fromEntries(
    Object.entries(messages).map(([key, value]) => [
      key,
      typeof value === 'string' ? typeset(value) : typesetMessages(value),
    ])
  ) as T;
