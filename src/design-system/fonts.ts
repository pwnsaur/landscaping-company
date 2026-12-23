/**
 * The two typefaces: Nunito for text ("Brasika Sans"), Source Serif 4 for headings
 * ("Brasika Serif"). Both under the SIL Open Font License 1.1.
 *
 * Every script comes in two files. The small one holds the letters this site is written in
 * (35 KB for a Latvian page, a third of the full files) and loads with the page. The `-full` one,
 * as served by Google Fonts, is fetched only by a page with a character the small one lacks.
 *
 * The small files were cut from the full ones like this:
 *   pyftsubset sans-latin-full.woff2 --unicodes=<LETTERS.latin> --flavor=woff2 --name-IDs=0,13,14
 * (Nunito also limited to the weights in use: `fonttools varLib.instancer … wght=400:700`).
 * Browsers keep them for a year, so changed files go in a new folder (`v2`).
 *
 * Whatever replaces a typeface must draw Latvian and Cyrillic correctly: many serifs on Google
 * Fonts don't (Newsreader and EB Garamond misplace the macrons of Ā, Ē, Ī, Ū). The "Typography"
 * section of /design-system shows the letters to check.
 */
const FOLDER = '/fonts/v1';

const LETTERS = {
  // U+131 is the "ı" of the logo.
  latin:
    'U+20-7E,U+A0,U+A9,U+AB,U+B0,U+B2-B3,U+B7,U+BB,U+D7,U+E9,U+131,U+2013-2014,U+2018-201E,U+2022,U+2026,U+2030,U+2032-2033,U+20AC,U+2212',
  /** Ā Č Ē Ģ Ī Ķ Ļ Ņ Š Ū Ž */
  ext: 'U+100-101,U+10C-10D,U+112-113,U+122-123,U+12A-12B,U+136-137,U+13B-13C,U+145-146,U+160-161,U+16A-16B,U+17D-17E',
  cyr: 'U+401,U+410-44F,U+451,U+2116',
} as const;

const ALL = {
  latin: 'U+0-FF,U+131,U+152-153,U+2BB-2BC,U+2C6,U+2DA,U+2DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215',
  ext: 'U+100-2BA,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113',
  cyr: 'U+301,U+400-45F,U+490-491,U+4B0-4B1,U+2116',
} as const;

type Script = keyof typeof LETTERS;
const SCRIPTS = Object.keys(LETTERS) as Script[];

const face = (family: string, weight: string, file: string, range: string) =>
  `@font-face{font-family:'${family}';font-weight:${weight};font-display:swap;src:url(${FOLDER}/${file}.woff2) format('woff2');unicode-range:${range}}`;

/** For a character in both files the browser takes the face that comes last. */
const typeface = (family: string, file: string, weight: string, fullWeight = weight) =>
  [
    ...SCRIPTS.map((script) => face(family, fullWeight, `${file}-${script}-full`, ALL[script])),
    ...SCRIPTS.map((script) => face(family, weight, `${file}-${script}`, LETTERS[script])),
  ].join('');

type Metrics = { ascent: number; descent: number; scale: number };

/** A font of the device stretched to the size of ours, so next to nothing moves when ours arrives. */
const standIn = (family: string, weight: string, fonts: string[], { ascent, descent, scale }: Metrics) =>
  `@font-face{font-family:'${family}';font-weight:${weight};src:${fonts.map((name) => `local('${name}')`).join(',')};` +
  `ascent-override:${((ascent / scale) * 100).toFixed(2)}%;descent-override:${((descent / scale) * 100).toFixed(2)}%;` +
  `line-gap-override:0%;size-adjust:${(scale * 100).toFixed(2)}%}`;

const SANS = { ascent: 1.011, descent: 0.353 };
const SERIF = { ascent: 1.036, descent: 0.335 };

/** Goes into `GlobalStyles`. Second name of each stand-in: Android, which has neither Arial nor Times. */
export const fontFaces = [
  typeface('Brasika Sans', 'sans', '400 700', '200 1000'),
  typeface('Brasika Serif', 'serif', '400'),
  standIn('Brasika Sans Stand-in', '400', ['Arial', 'Roboto'], { ...SANS, scale: 1.0139 }),
  standIn('Brasika Sans Stand-in', '700', ['Arial Bold', 'Arial-BoldMT', 'Roboto Bold'], {
    ...SANS,
    scale: 0.98,
  }),
  standIn('Brasika Serif Stand-in', '400', ['Times New Roman'], { ...SERIF, scale: 1.1791 }),
  standIn('Brasika Serif Stand-in Android', '400', ['Noto Serif'], { ...SERIF, scale: 0.996 }),
].join('');

/** Has the letters of all languages ready before the page changes to another one. */
export const loadAllLetters = () => {
  // One letter from each file.
  for (const family of ['Brasika Sans', 'Brasika Serif']) void document.fonts?.load(`1rem '${family}'`, 'aāя');
};

/** The files every page in a language needs: worth fetching before the browser finds out. */
export const fontFilesFor = (locale: string) =>
  ['sans', 'serif'].flatMap((file) =>
    ['latin', locale === 'ru' ? 'cyr' : 'ext'].map((script) => `${FOLDER}/${file}-${script}.woff2`)
  );
