/**
 * How wide letters are in the serif of the titles, in hundredths of the type size and rounded up.
 * Letters that aren't listed are as wide as most: `OTHER`.
 */
const WIDTHS: [letters: string, width: number][] = [
  ['’', 25],
  ['fiījlļ-', 35],
  ['tI', 40],
  ['rsšzгз', 50],
  ['aācčeēž–авеёсьэS', 55],
  ['bdhnpuqръBELPБВЕРЭ', 65],
  ['ийнпцCRTŠКСТХЯ', 70],
  ['ADGKOUVĒŽАДЛОУЧ', 75],
  ['мNČПФЦ', 80],
  ['wжфыюHИН', 85],
  ['Ā', 90],
  ['шщMМ', 95],
  ['mЖ', 100],
  ['ЮШЩW', 110],
];
const OTHER = 60;

const widthOf = new Map(WIDTHS.flatMap(([letters, width]) => [...letters].map((letter) => [letter, width])));

/**
 * The width of the widest word in these titles, in `em`. It tells `fitWords` how large the type may
 * be for that word to stay whole in its column, however long the titles get.
 */
export const widestWord = (titles: string[]) => {
  const words = titles.flatMap((title) => title.split(/\s+|(?<=[-–])/));
  const widths = words.map((word) =>
    [...word].reduce((sum, letter) => sum + (widthOf.get(letter) ?? OTHER), 0)
  );
  return Math.max(100, ...widths) / 100;
};
