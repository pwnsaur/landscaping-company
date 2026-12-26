/** @jest-environment node */
import fs from 'node:fs';
import path from 'node:path';

import { FRAME_TEXTS } from '@/i18n/Texts';

/** The shape of the code, held by tests: what may use what, and what each page sends to the browser. */

jest.mock('next-intl/server', () => ({ getMessages: jest.fn() }));

const ROOT = path.join(process.cwd(), 'src');

const files = (fs.readdirSync(ROOT, { recursive: true }) as string[])
  .filter((file) => /\.tsx?$/.test(file) && !/__(tests|mocks)__|\.d\.ts$|test-utils/.test(file))
  .map((file) => file.split(path.sep).join('/'));

const known = new Set(files);
/** Without the comments, which show examples of imports. */
const code = new Map(
  files.map((file) => [file, fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')])
);

const IMPORT = /(?:import|export)\s+(type\s+)?[^;'"]*?\s*from\s*['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]/g;

/** What a file needs when it runs (types don't count). */
const importsOf = (file: string): string[] =>
  [...code.get(file)!.matchAll(IMPORT)].flatMap(([, isType, from, lazy]) => {
    const target = (from ?? lazy)!;
    if (isType || !/^[@.]\/|^\.\./.test(target)) return [];
    const base = target.startsWith('@/') ? target.slice(2) : path.posix.join(path.posix.dirname(file), target);
    return [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`].find((name) => known.has(name)) ?? [];
  });

const uses = new Map(files.map((file) => [file, importsOf(file)]));

test('nothing goes round in circles', () => {
  const done = new Set<string>();
  const circles: string[] = [];

  const follow = (file: string, trail: string[]) => {
    if (trail.includes(file)) circles.push([...trail.slice(trail.indexOf(file)), file].join(' > '));
    if (done.has(file) || trail.includes(file)) return;
    for (const next of uses.get(file)!) follow(next, [...trail, file]);
    done.add(file);
  };

  for (const file of files) follow(file, []);
  expect(circles).toEqual([]);
});

test('each layer stands only on the ones below it', () => {
  /** From the top down. Each may use what comes after it, but for what is named here. Pages (`app`) may use everything. */
  const layers = ['components', 'drawing', 'utils', 'design-system', 'lib', 'i18n', 'types'];
  const notFor: Record<string, string[]> = {
    // Drawings know nothing of the content, and the design system nothing of the site but its language.
    drawing: ['lib', 'i18n'],
    'design-system': ['lib'],
  };
  const mayUse = (layer: string, other: string) =>
    layers.indexOf(other) >= layers.indexOf(layer) && !notFor[layer]?.includes(other);

  const reachingUp = files.flatMap((file) => {
    const layer = file.split('/')[0]!;
    if (!layers.includes(layer)) return [];
    return uses
      .get(file)!
      .filter((target) => !mayUse(layer, target.split('/')[0]!))
      .map((target) => `${file} uses ${target}`);
  });

  expect(reachingUp).toEqual([]);
});

test('every canvas runs on the shared stage', () => {
  const ownClock = files.filter(
    (file) =>
      file.startsWith('components/') &&
      code.get(file)!.includes("getContext('2d')") &&
      /requestAnimationFrame|new ResizeObserver/.test(code.get(file)!)
  );
  expect(ownClock).toEqual([]);
});

/**
 * The strip behind the address bar of an iPhone shows the page, as long as nothing on it is cut off there
 * or gives the strip a colour. Each of these three did (design-system/wholeScreen.ts tells how).
 */
describe('the page goes on behind the address bar of an iPhone', () => {
  const using = (what: RegExp) => files.filter((file) => what.test(code.get(file)!));

  test('past what is held on the screen while the page scrolls', () => {
    // The header only ever touches the top.
    const held = using(/position: sticky/).filter((file) => !/\/(Navigation|wholeScreen)\.tsx?$/.test(file));
    expect(held).toEqual(expect.arrayContaining(['components/home/Process.tsx', 'components/seasons/Seasons.tsx']));
    expect(held.filter((file) => !code.get(file)!.includes('${heldInPlace}'))).toEqual([]);
    expect(held.filter((file) => !code.get(file)!.includes('${aroundHeld}'))).toEqual([]);
  });

  test('past what covers the whole screen', () => {
    // A round button, and the colour under the clock. Anything as wide as the screen is a `WholeScreen` or a sheet.
    expect(using(/position: fixed/)).toEqual(['components/BackToTop.tsx', 'design-system/components/ScreenTop.tsx']);
  });

  test('while the page changes', () => {
    // Pictures of a page end at the bar. Whoever uses them has another way on iPhones.
    expect(using(/startViewTransition\(|<ViewTransition/)).toEqual([
      'components/page/PhotoMorph.tsx',
      'components/projects/ProjectFilter.tsx',
    ]);
    expect(code.get('components/page/PhotoMorph.tsx')).toContain('movesPages()');
    expect(code.get('components/projects/ProjectFilter.tsx')).toContain('glidesByItself()');
  });
});

describe('texts sent to the browser', () => {
  /** Namespaces read by client components, starting from a page or the layout. */
  const readInBrowser = (entry: string) => {
    const names = new Set<string>();
    const seen = new Set<string>();

    const follow = (file: string, isAbove: boolean) => {
      const isClient = isAbove || /^\s*'use client'/.test(code.get(file)!);
      const key = `${file}${isClient}`;
      if (seen.has(key)) return;
      seen.add(key);
      if (isClient) {
        for (const [, name] of code.get(file)!.matchAll(/useTranslations\('(\w+)/g)) names.add(name!);
      }
      for (const next of uses.get(file)!) follow(next, isClient);
    };

    follow(entry, false);
    return names;
  };

  const entries = files.filter((file) => /^app\/\[locale\]\/.*(page|layout|not-found)\.tsx$/.test(file));

  test.each(entries)('%s names what it uses, and nothing else', (entry) => {
    const named = [...(code.get(entry)!.match(/<Texts of=\{\[([^\]]*)\]/)?.[1] ?? '').matchAll(/'(\w+)'/g)].map(([, name]) => name!);
    const needed = [...readInBrowser(entry)].filter((name) => !(FRAME_TEXTS as readonly string[]).includes(name));
    expect(named.sort()).toEqual(needed.sort());
  });
});
