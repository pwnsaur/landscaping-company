/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';

import { cssVariables } from '@/design-system/vars';

/**
 * Script and styles agree on some names only by spelling: a custom property, a `data-` attribute, the
 * name of a view transition. When one side is renamed nothing else complains, so this does.
 */

const ROOT = path.join(process.cwd(), 'src');

const code = (fs.readdirSync(ROOT, { recursive: true }) as string[])
  .filter((file) => /\.tsx?$/.test(file) && !/__(tests|mocks)__|\.d\.ts$|test-utils/.test(file))
  .map((file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''))
  .join('\n');

const found = (...patterns: RegExp[]) =>
  [...new Set(patterns.flatMap((pattern) => [...code.matchAll(pattern)].map(([, name]) => name!)))].sort();

const without = (names: string[], others: string[]) => names.filter((name) => !others.includes(name));

/** `dataset.besideBar` is `data-beside-bar`. */
const asAttribute = (name: string) => `data-${name.replace(/^data-/, '').replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}`;

test('every custom property that is written is read, and the other way round', () => {
  const written = found(/(--[a-z][\w-]*)['"`]?\s*:/g, /setProperty\(\s*'(--[\w-]+)'/g);
  const read = found(/var\((--[a-z][\w-]*)/g, /getPropertyValue\('(--[\w-]+)'/g);

  /** Those of the design system, some of them spelt out where a part of a page gives them another value. */
  const tokens = [...cssVariables.matchAll(/(--[\w-]+):/g)].map(([, name]) => name!);

  expect(written).toContain('--garden-held');
  expect(without(read, [...written, ...tokens])).toEqual([]);
  expect(without(written, [...read, ...tokens])).toEqual([]);
});

test('every timeline that something follows belongs to somebody', () => {
  const named = found(/view-timeline:\s*(--[\w-]+)/g);
  const followed = found(/followScroll\(\s*\w+,\s*'(--[\w-]+)'/g);

  expect(named).toContain('--dusk');
  expect(followed).toEqual(named);
});

test('every data attribute that styles or scripts look for is set somewhere', () => {
  const set = found(/dataset\.(\w+)\s*=/g, /(data-[\w-]+)=/g, /'(data-[\w-]+)':/g, /toggleAttribute\('(data-[\w-]+)'/g, /\s(data-[\w-]+)[\s>]/g).map(asAttribute);
  const lookedFor = found(/\[(data-[\w-]+)/g).map(asAttribute);

  expect(lookedFor).toEqual(expect.arrayContaining(['data-portal', 'data-held', 'data-restoring', 'data-ground']));
  expect(without(lookedFor, set)).toEqual([]);
  // What a script sets only for itself or for the styles has to be looked for.
  const setByScript = found(/dataset\.(\w+)\s*=/g).map(asAttribute);
  expect(without(setByScript, lookedFor)).toEqual([]);
});

test('every view transition that is timed belongs to something on the page', () => {
  const named = found(/view-transition-name:\s*([a-z][\w-]*)/g, /viewTransitionName = '([a-z][\w-]*)'/g);
  const timed = found(/::view-transition-[a-z-]+\(([a-z][\w-]*)\)/g);

  expect(timed).toEqual(expect.arrayContaining(['header', 'menu', 'filter']));
  expect(without(timed, named)).toEqual([]);
});
